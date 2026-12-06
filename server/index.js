import express from 'express';
import cors from 'cors';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDb, queryAll, queryOne, execute, batch } from './db.js';
import { parseRoutinePdf } from './pdfParser.js';
import { seedMainRoutineIfEmpty } from './seedRoutine.js';
import { findStrictOneToOneMatches, fetchFacultyDirectoryList, fetchFacultyContactDetails } from './facultySync.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'diu-cse-routine-secret-key-2026';

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4.5 * 1024 * 1024 },
});

const DAY_ORDER = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
const SLOT_ORDER = [
  '08:30-10:00',
  '10:00-11:30',
  '11:30-01:00',
  '01:00-02:30',
  '02:30-04:00',
  '04:00-05:30',
];

// Lightweight per-IP rate limiter for public write/auth endpoints
const rateBuckets = new Map();
function rateLimit({ windowMs = 15 * 60 * 1000, max = 10, message = 'Too many requests, please try again later.' } = {}) {
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const entry = rateBuckets.get(key);
    if (!entry || now > entry.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (entry.count >= max) {
      return res.status(429).json({ error: message });
    }
    entry.count += 1;
    return next();
  };
}

// Ensure DB schema & seed data are ready before handling any API request
async function ensureReady(req, res, next) {
  try {
    await initDb();
    await seedMainRoutineIfEmpty();
    next();
  } catch (err) {
    console.error('Database initialization error:', err);
    res.status(500).json({ error: 'Database initialization failed.' });
  }
}

app.use('/api', ensureReady);

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }
  const token = authHeader.slice(7);
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
  }
}

// ─── Public Endpoints ────────────────────────────────────────────────────────

app.get('/api/meta', async (req, res) => {
  try {
    const meta = await queryOne('SELECT * FROM routine_meta WHERE id = 1');
    const sectionsRows = await queryAll(
      `SELECT DISTINCT batch || '_' || section AS batch_section
       FROM routine_entries
       WHERE batch != 'RETAKE'
       ORDER BY CAST(batch AS INTEGER) DESC, section ASC`
    );

    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
    res.json({
      meta,
      availableSections: sectionsRows.map((r) => r.batch_section),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/routine/:batchSection', async (req, res) => {
  try {
    const rawParam = decodeURIComponent(req.params.batchSection).trim().toUpperCase();
    const meta = await queryOne('SELECT * FROM routine_meta WHERE id = 1');

    const match = rawParam.match(/^(\d+)_([A-Z]+)(\d*)$/);
    let entries = [];
    let batch = rawParam;
    let section = '';

    if (match) {
      batch = match[1];
      section = match[2];
      const subDigit = match[3];
      if (subDigit) {
        entries = await queryAll(
          `SELECT * FROM routine_entries
           WHERE batch = ? AND section = ? AND (sub_section IS NULL OR sub_section = ?)`,
          [batch, section, `${batch}_${section}${subDigit}`]
        );
      } else {
        entries = await queryAll(
          `SELECT * FROM routine_entries WHERE batch = ? AND section = ?`,
          [batch, section]
        );
      }
    } else {
      entries = await queryAll(
        `SELECT * FROM routine_entries WHERE UPPER(section_raw) LIKE ?`,
        [`%${rawParam}%`]
      );
    }

    entries = [...entries].sort((a, b) => {
      const dDiff = DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);
      if (dDiff !== 0) return dDiff;
      return SLOT_ORDER.indexOf(a.time_slot) - SLOT_ORDER.indexOf(b.time_slot);
    });

    const teacherInitials = [...new Set(entries.map((e) => e.teacher_initial))];
    let teachers = [];
    if (teacherInitials.length > 0) {
      const placeholders = teacherInitials.map(() => '?').join(', ');
      const teacherRows = await queryAll(
        `SELECT * FROM teachers WHERE initial IN (${placeholders})`,
        teacherInitials
      );
      const teacherMap = new Map(teacherRows.map((r) => [r.initial, r]));
      teachers = teacherInitials.map(
        (init) =>
          teacherMap.get(init) || {
            initial: init,
            full_name: '',
            designation: '',
            email: '',
            phone: '',
            room: '',
            photo_url: '',
          }
      );
    }

    const normalizedKey = match ? `${batch}_${section}` : rawParam;
    const activeCr = await queryOne(
      `SELECT * FROM crs WHERE batch_section = ? AND status = 'active' ORDER BY id DESC LIMIT 1`,
      [normalizedKey]
    );
    const crHistory = await queryAll(
      `SELECT * FROM crs WHERE batch_section = ? AND status = 'historical' ORDER BY id DESC`,
      [normalizedKey]
    );

    const uniqueCourses = new Set(entries.map((e) => e.course_code));
    const activeDays = new Set(entries.map((e) => e.day));

    // Count merged classes (so a 3h 2-slot lab counts as 1 class, matching PDF & Day View)
    const mergedForStats = [];
    for (const item of entries) {
      const [start, end] = item.time_slot.split('-');
      const prev = mergedForStats[mergedForStats.length - 1];
      if (
        prev &&
        prev.day === item.day &&
        prev.course_code === item.course_code &&
        prev.section_raw === item.section_raw &&
        prev.room === item.room &&
        prev.teacher_initial === item.teacher_initial &&
        prev.endTime === start
      ) {
        prev.endTime = end;
      } else {
        mergedForStats.push({ ...item, startTime: start, endTime: end });
      }
    }

    const dayCounts = {};
    for (const d of DAY_ORDER) dayCounts[d] = 0;
    for (const e of mergedForStats) dayCounts[e.day] = (dayCounts[e.day] || 0) + 1;

    const nonZeroDays = Object.entries(dayCounts).filter(([, c]) => c > 0);
    let busiestDay = null;
    let lightestDay = null;
    if (nonZeroDays.length > 0) {
      nonZeroDays.sort((a, b) => b[1] - a[1]);
      busiestDay = { day: nonZeroDays[0][0], count: nonZeroDays[0][1] };
      lightestDay = {
        day: nonZeroDays[nonZeroDays.length - 1][0],
        count: nonZeroDays[nonZeroDays.length - 1][1],
      };
    }

    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
    res.json({
      batchSection: normalizedKey,
      batch,
      section,
      meta,
      entries,
      teachers,
      cr: activeCr || null,
      crHistory,
      stats: {
        totalCourses: uniqueCourses.size,
        classesPerWeek: activeDays.size,
        totalClasses: mergedForStats.length,
        busiestDay,
        lightestDay,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/teachers/:initial', async (req, res) => {
  try {
    const initial = decodeURIComponent(req.params.initial).trim().toUpperCase();
    const teacher = (await queryOne('SELECT * FROM teachers WHERE initial = ?', [initial])) || {
      initial,
      full_name: '',
      designation: '',
      email: '',
      phone: '',
      room: '',
      photo_url: '',
    };

    const rawSchedule = await queryAll(
      'SELECT * FROM routine_entries WHERE teacher_initial = ?',
      [initial]
    );

    const schedule = [...rawSchedule].sort((a, b) => {
      const dDiff = DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);
      if (dDiff !== 0) return dDiff;
      return SLOT_ORDER.indexOf(a.time_slot) - SLOT_ORDER.indexOf(b.time_slot);
    });

    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
    res.json({ teacher, schedule });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post(
  '/api/teachers/request',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many profile submissions. Please wait a few minutes.' }),
  async (req, res) => {
    try {
      const { initial, full_name, designation, email, phone, room, photo_url } = req.body || {};
      if (!initial || !full_name) {
        return res.status(400).json({ error: 'Teacher initial and full name are required.' });
      }
      const result = await execute(
        `INSERT INTO teacher_requests (initial, full_name, designation, email, phone, room, photo_url, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [
          initial.trim().toUpperCase(),
          full_name.trim(),
          (designation || '').trim(),
          (email || '').trim(),
          (phone || '').trim(),
          (room || '').trim(),
          (photo_url || '').trim(),
        ]
      );

      res.status(201).json({
        id: Number(result.lastInsertRowid),
        message: 'Profile submitted for admin approval.',
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

app.post(
  '/api/cr/request',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many CR applications. Please wait a few minutes.' }),
  async (req, res) => {
    try {
      const { batch_section, name, student_id, email, phone } = req.body || {};
      if (!batch_section || !name || !student_id) {
        return res.status(400).json({ error: 'Batch/Section, Name, and Student ID are required.' });
      }
      const cleanSection = batch_section.trim().toUpperCase();
      const result = await execute(
        `INSERT INTO cr_requests (batch_section, name, student_id, email, phone, status)
         VALUES (?, ?, ?, ?, ?, 'pending')`,
        [cleanSection, name.trim(), student_id.trim(), (email || '').trim(), (phone || '').trim()]
      );

      res.status(201).json({
        id: Number(result.lastInsertRowid),
        message: 'CR application submitted! It will appear once approved by the Admin.',
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ─── Admin Endpoints ─────────────────────────────────────────────────────────

app.post(
  '/api/admin/login',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: 'Too many login attempts. Please wait 15 minutes.' }),
  async (req, res) => {
    try {
      const { username, password } = req.body || {};
      if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required.' });
      }
      const admin = await queryOne('SELECT * FROM admins WHERE username = ?', [username.trim()]);
      if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
        return res.status(401).json({ error: 'Invalid username or password.' });
      }
      const token = jwt.sign(
        { id: admin.id, username: admin.username, displayName: admin.display_name },
        JWT_SECRET,
        { expiresIn: '7d' }
      );
      res.json({
        token,
        admin: { id: admin.id, username: admin.username, displayName: admin.display_name },
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

app.get('/api/admin/me', authMiddleware, (req, res) => {
  res.json({ admin: req.admin });
});

app.post('/api/admin/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    const admin = await queryOne('SELECT * FROM admins WHERE id = ?', [req.admin.id]);
    if (!admin || !bcrypt.compareSync(currentPassword, admin.password_hash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    const hash = bcrypt.hashSync(newPassword, 10);
    await execute('UPDATE admins SET password_hash = ? WHERE id = ?', [hash, admin.id]);
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/upload-routine', authMiddleware, upload.single('routinePdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded.' });
    }
    const parsed = await parseRoutinePdf(req.file.buffer);
    if (!parsed.entries || parsed.entries.length === 0) {
      return res.status(400).json({ error: 'Could not extract any routine entries from this PDF.' });
    }

    const version = (req.body.version || parsed.version || '5.1').trim();
    const effectiveFrom = (req.body.effective_from || parsed.effectiveFrom || '8 November, 2026').trim();

    await execute('DELETE FROM routine_entries');

    const teacherSet = new Set();
    const entryStmts = parsed.entries.map((e) => {
      teacherSet.add(e.teacher_initial);
      return {
        sql: `INSERT INTO routine_entries
         (day, time_slot, room, course_code, course_name, section_raw, batch, section, sub_section, teacher_initial, is_lab)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          e.day,
          e.time_slot,
          e.room,
          e.course_code,
          e.course_name,
          e.section_raw,
          e.batch,
          e.section,
          e.sub_section,
          e.teacher_initial,
          e.is_lab,
        ],
      };
    });

    const CHUNK_SIZE = 250;
    for (let i = 0; i < entryStmts.length; i += CHUNK_SIZE) {
      await batch(entryStmts.slice(i, i + CHUNK_SIZE), 'write');
    }

    const teacherStmts = [...teacherSet].map((init) => ({
      sql: 'INSERT OR IGNORE INTO teachers (initial) VALUES (?)',
      args: [init],
    }));
    for (let i = 0; i < teacherStmts.length; i += CHUNK_SIZE) {
      await batch(teacherStmts.slice(i, i + CHUNK_SIZE), 'write');
    }

    await execute(
      `UPDATE routine_meta
       SET version = ?, effective_from = ?, uploaded_at = datetime('now'), total_entries = ?
       WHERE id = 1`,
      [version, effectiveFrom, parsed.entries.length]
    );

    res.json({
      message: 'Master routine uploaded and parsed successfully!',
      version,
      effectiveFrom,
      totalEntries: parsed.entries.length,
    });
  } catch (err) {
    console.error('Upload routine error:', err);
    res.status(500).json({ error: 'Failed to parse routine PDF: ' + err.message });
  }
});

app.get('/api/admin/cr-requests', authMiddleware, async (req, res) => {
  try {
    const requests = await queryAll(
      `SELECT * FROM cr_requests
       ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, id DESC`
    );
    const activeCrs = await queryAll(
      `SELECT * FROM crs WHERE status = 'active' ORDER BY batch_section ASC`
    );
    res.json({ requests, activeCrs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/cr-requests/:id/approve', authMiddleware, async (req, res) => {
  try {
    const reqRow = await queryOne('SELECT * FROM cr_requests WHERE id = ?', [req.params.id]);
    if (!reqRow) return res.status(404).json({ error: 'CR request not found.' });

    await batch(
      [
        {
          sql: `UPDATE crs SET status = 'historical', end_date = date('now')
                WHERE batch_section = ? AND status = 'active'`,
          args: [reqRow.batch_section],
        },
        {
          sql: `INSERT INTO crs (batch_section, name, student_id, email, phone, status, start_date)
                VALUES (?, ?, ?, ?, ?, 'active', date('now'))`,
          args: [reqRow.batch_section, reqRow.name, reqRow.student_id, reqRow.email, reqRow.phone],
        },
        {
          sql: `UPDATE cr_requests SET status = 'approved', reviewed_at = datetime('now') WHERE id = ?`,
          args: [reqRow.id],
        },
      ],
      'write'
    );

    res.json({ message: `${reqRow.name} approved as CR for ${reqRow.batch_section}.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/cr-requests/:id/reject', authMiddleware, async (req, res) => {
  try {
    const reqRow = await queryOne('SELECT * FROM cr_requests WHERE id = ?', [req.params.id]);
    if (!reqRow) return res.status(404).json({ error: 'CR request not found.' });
    await execute(
      `UPDATE cr_requests SET status = 'rejected', reviewed_at = datetime('now') WHERE id = ?`,
      [reqRow.id]
    );
    res.json({ message: 'CR request rejected.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/crs/:id', authMiddleware, async (req, res) => {
  try {
    await execute('DELETE FROM crs WHERE id = ?', [req.params.id]);
    res.json({ message: 'CR record removed.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/teacher-requests', authMiddleware, async (req, res) => {
  try {
    const requests = await queryAll(
      `SELECT * FROM teacher_requests
       ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, id DESC`
    );
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/teacher-requests/:id/approve', authMiddleware, async (req, res) => {
  try {
    const reqRow = await queryOne('SELECT * FROM teacher_requests WHERE id = ?', [req.params.id]);
    if (!reqRow) return res.status(404).json({ error: 'Teacher request not found.' });

    await batch(
      [
        {
          sql: `INSERT INTO teachers (initial, full_name, designation, email, phone, room, photo_url, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
                ON CONFLICT(initial) DO UPDATE SET
                  full_name = excluded.full_name,
                  designation = excluded.designation,
                  email = excluded.email,
                  phone = excluded.phone,
                  room = excluded.room,
                  photo_url = excluded.photo_url,
                  updated_at = datetime('now')`,
          args: [
            reqRow.initial,
            reqRow.full_name,
            reqRow.designation,
            reqRow.email,
            reqRow.phone,
            reqRow.room,
            reqRow.photo_url,
          ],
        },
        {
          sql: `UPDATE teacher_requests SET status = 'approved', reviewed_at = datetime('now') WHERE id = ?`,
          args: [reqRow.id],
        },
      ],
      'write'
    );

    res.json({ message: `Teacher profile for ${reqRow.initial} approved.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/teacher-requests/:id/reject', authMiddleware, async (req, res) => {
  try {
    const reqRow = await queryOne('SELECT * FROM teacher_requests WHERE id = ?', [req.params.id]);
    if (!reqRow) return res.status(404).json({ error: 'Teacher request not found.' });
    await execute(
      `UPDATE teacher_requests SET status = 'rejected', reviewed_at = datetime('now') WHERE id = ?`,
      [reqRow.id]
    );
    res.json({ message: 'Teacher request rejected.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/teachers', authMiddleware, async (req, res) => {
  try {
    const teachers = await queryAll('SELECT * FROM teachers ORDER BY initial ASC');
    res.json({ teachers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/teachers/:initial', authMiddleware, async (req, res) => {
  try {
    const initial = decodeURIComponent(req.params.initial).trim().toUpperCase();
    const { full_name = '', designation = '', email = '', phone = '', room = '', photo_url = '' } = req.body || {};
    await execute(
      `INSERT INTO teachers (initial, full_name, designation, email, phone, room, photo_url, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(initial) DO UPDATE SET
         full_name = excluded.full_name,
         designation = excluded.designation,
         email = excluded.email,
         phone = excluded.phone,
         room = excluded.room,
         photo_url = excluded.photo_url,
         updated_at = datetime('now')`,
      [initial, full_name.trim(), designation.trim(), email.trim(), phone.trim(), room.trim(), photo_url.trim()]
    );
    res.json({ message: `Teacher ${initial} updated.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/faculty-sync/preview', authMiddleware, async (req, res) => {
  try {
    const teachers = await queryAll('SELECT * FROM teachers ORDER BY initial ASC');
    const nonCseRows = await queryAll(
      `SELECT DISTINCT teacher_initial FROM routine_entries
       WHERE course_code NOT LIKE 'CSE%'`
    );
    const nonCseSet = new Set(nonCseRows.map((r) => String(r.teacher_initial || '').toUpperCase()));
    const result = await findStrictOneToOneMatches(teachers, nonCseSet);
    res.json(result);
  } catch (err) {
    console.error('Faculty sync preview error:', err);
    res.status(500).json({ error: 'Failed to scan DIU faculty directory: ' + err.message });
  }
});

app.get('/api/admin/faculty-sync/directory', authMiddleware, async (req, res) => {
  try {
    const directory = await fetchFacultyDirectoryList();
    res.json({ directory });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch DIU faculty directory: ' + err.message });
  }
});

app.post('/api/admin/faculty-sync/resolve', authMiddleware, async (req, res) => {
  try {
    const { initial, profile_url, full_name = '', designation = '', photo_url = '', save = false } = req.body || {};
    if (!profile_url) {
      return res.status(400).json({ error: 'profile_url is required.' });
    }
    const contact = await fetchFacultyContactDetails(profile_url);
    const resolved = {
      initial: String(initial || '').trim().toUpperCase(),
      full_name: String(full_name).trim(),
      designation: String(designation).trim(),
      email: contact.email,
      phone: contact.phone,
      photo_url: String(photo_url).trim(),
    };

    if (save && resolved.initial) {
      await execute(
        `INSERT INTO teachers (initial, full_name, designation, email, phone, room, photo_url, updated_at)
         VALUES (?, ?, ?, ?, ?, COALESCE((SELECT room FROM teachers WHERE initial = ?), ''), ?, datetime('now'))
         ON CONFLICT(initial) DO UPDATE SET
           full_name = excluded.full_name,
           designation = excluded.designation,
           email = excluded.email,
           phone = excluded.phone,
           photo_url = excluded.photo_url,
           updated_at = datetime('now')`,
        [
          resolved.initial,
          resolved.full_name,
          resolved.designation,
          resolved.email,
          resolved.phone,
          resolved.initial,
          resolved.photo_url,
        ]
      );
    }

    res.json({ resolved });
  } catch (err) {
    res.status(500).json({ error: 'Failed to resolve faculty profile: ' + err.message });
  }
});

app.post('/api/admin/faculty-sync/apply', authMiddleware, async (req, res) => {
  try {
    const { items } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'No faculty items provided.' });
    }

    const stmts = items.map((item) => ({
      sql: `INSERT INTO teachers (initial, full_name, designation, email, phone, room, photo_url, updated_at)
            VALUES (?, ?, ?, ?, ?, COALESCE((SELECT room FROM teachers WHERE initial = ?), ''), ?, datetime('now'))
            ON CONFLICT(initial) DO UPDATE SET
              full_name = excluded.full_name,
              designation = excluded.designation,
              email = excluded.email,
              phone = excluded.phone,
              photo_url = excluded.photo_url,
              updated_at = datetime('now')`,
      args: [
        String(item.initial || '').trim().toUpperCase(),
        String(item.full_name || '').trim(),
        String(item.designation || '').trim(),
        String(item.email || '').trim(),
        String(item.phone || '').trim(),
        String(item.initial || '').trim().toUpperCase(),
        String(item.photo_url || '').trim(),
      ],
    }));

    const CHUNK_SIZE = 100;
    for (let i = 0; i < stmts.length; i += CHUNK_SIZE) {
      await batch(stmts.slice(i, i + CHUNK_SIZE), 'write');
    }

    res.json({ message: `Saved ${stmts.length} verified faculty profile(s).` });
  } catch (err) {
    console.error('Faculty sync apply error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Serve built frontend in local production mode (Vercel serves client/dist via CDN)
if (!process.env.VERCEL) {
  const clientDist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'), (err) => {
      if (err) res.status(404).send('Frontend not built yet. Run npm run build.');
    });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Routine HUB API running on http://localhost:${PORT}`);
  });
}

export default app;
