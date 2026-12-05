import { createClient } from '@libsql/client';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localDbUrl = `file:${path.join(__dirname, 'routine.db').replace(/\\/g, '/')}`;

const client = createClient({
  url: process.env.TURSO_DATABASE_URL || localDbUrl,
  authToken: process.env.TURSO_AUTH_TOKEN || undefined,
});

export async function queryAll(sql, args = []) {
  const res = await client.execute({ sql, args });
  return res.rows;
}

export async function queryOne(sql, args = []) {
  const res = await client.execute({ sql, args });
  return res.rows[0] || null;
}

export async function execute(sql, args = []) {
  return client.execute({ sql, args });
}

export async function batch(statements, mode = 'write') {
  return client.batch(statements, mode);
}

let initPromise = null;

export function initDb() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    await client.batch(
      [
        `CREATE TABLE IF NOT EXISTS routine_meta (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          version TEXT NOT NULL DEFAULT '5.1',
          effective_from TEXT NOT NULL DEFAULT '8 November, 2026',
          department TEXT NOT NULL DEFAULT 'CSE',
          uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
          total_entries INTEGER NOT NULL DEFAULT 0
        )`,
        `CREATE TABLE IF NOT EXISTS routine_entries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          day TEXT NOT NULL,
          time_slot TEXT NOT NULL,
          room TEXT NOT NULL,
          course_code TEXT NOT NULL,
          course_name TEXT NOT NULL,
          section_raw TEXT NOT NULL,
          batch TEXT NOT NULL,
          section TEXT NOT NULL,
          sub_section TEXT,
          teacher_initial TEXT NOT NULL,
          is_lab INTEGER NOT NULL DEFAULT 0
        )`,
        `CREATE INDEX IF NOT EXISTS idx_routine_batch_section ON routine_entries(batch, section)`,
        `CREATE INDEX IF NOT EXISTS idx_routine_teacher ON routine_entries(teacher_initial)`,
        `CREATE INDEX IF NOT EXISTS idx_routine_day ON routine_entries(day)`,
        `CREATE TABLE IF NOT EXISTS teachers (
          initial TEXT PRIMARY KEY,
          full_name TEXT NOT NULL DEFAULT '',
          designation TEXT NOT NULL DEFAULT '',
          email TEXT NOT NULL DEFAULT '',
          phone TEXT NOT NULL DEFAULT '',
          room TEXT NOT NULL DEFAULT '',
          photo_url TEXT NOT NULL DEFAULT '',
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        )`,
        `CREATE TABLE IF NOT EXISTS teacher_requests (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          initial TEXT NOT NULL,
          full_name TEXT NOT NULL,
          designation TEXT NOT NULL DEFAULT '',
          email TEXT NOT NULL DEFAULT '',
          phone TEXT NOT NULL DEFAULT '',
          room TEXT NOT NULL DEFAULT '',
          photo_url TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'pending',
          submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
          reviewed_at TEXT
        )`,
        `CREATE TABLE IF NOT EXISTS crs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          batch_section TEXT NOT NULL,
          name TEXT NOT NULL,
          student_id TEXT NOT NULL,
          email TEXT NOT NULL DEFAULT '',
          phone TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'active',
          start_date TEXT NOT NULL DEFAULT (date('now')),
          end_date TEXT
        )`,
        `CREATE TABLE IF NOT EXISTS cr_requests (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          batch_section TEXT NOT NULL,
          name TEXT NOT NULL,
          student_id TEXT NOT NULL,
          email TEXT NOT NULL DEFAULT '',
          phone TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'pending',
          submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
          reviewed_at TEXT
        )`,
        `CREATE TABLE IF NOT EXISTS admins (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          display_name TEXT NOT NULL DEFAULT 'CSE Routine Admin'
        )`,
      ],
      'write'
    );

    const adminUser = process.env.ADMIN_USER || 'admin';
    const adminPass = process.env.ADMIN_PASS || 'admin123';
    const existingAdmin = await queryOne('SELECT id FROM admins WHERE username = ?', [adminUser]);
    if (!existingAdmin) {
      const hash = bcrypt.hashSync(adminPass, 10);
      await execute(
        'INSERT INTO admins (username, password_hash, display_name) VALUES (?, ?, ?)',
        [adminUser, hash, 'Developer / Routine Admin']
      );
    }

    const meta = await queryOne('SELECT id FROM routine_meta WHERE id = 1');
    if (!meta) {
      await execute(
        'INSERT INTO routine_meta (id, version, effective_from, department, total_entries) VALUES (1, ?, ?, ?, 0)',
        ['5.1', '8 November, 2026', 'CSE']
      );
    }
  })().catch((err) => {
    initPromise = null;
    throw err;
  });

  return initPromise;
}

export default client;
