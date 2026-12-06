import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { getCourseName, isLabCourse } from './courseCatalog.js';

const TIME_SLOTS = [
  '08:30-10:00',
  '10:00-11:30',
  '11:30-01:00',
  '01:00-02:30',
  '02:30-04:00',
  '04:00-05:30',
];

const DAYS_MAP = {
  SATURDAY: 'Saturday',
  SUNDAY: 'Sunday',
  MONDAY: 'Monday',
  TUESDAY: 'Tuesday',
  WEDNESDAY: 'Wednesday',
  THURSDAY: 'Thursday',
};

/**
 * Parse a course string like "CSE214(70_B1)" or "BNS101(70_B)" or "CSE317(RE_A(3C))"
 */
export function parseCourseCell(rawCourse) {
  const cleaned = rawCourse.replace(/\s+/g, '').trim();
  if (!cleaned || cleaned.toLowerCase().includes('tutorial')) return null;

  const parenIdx = cleaned.indexOf('(');
  if (parenIdx === -1) return null;

  const courseCode = cleaned.slice(0, parenIdx).toUpperCase();
  // Strip outer parentheses
  let sectionRaw = cleaned.slice(parenIdx + 1);
  if (sectionRaw.endsWith(')')) {
    sectionRaw = sectionRaw.slice(0, -1);
  }

  let batch = '';
  let section = '';
  let subSection = null;

  // Standard batch_section: e.g. 70_B, 70_B1, 70_B2, 69_A1, 72_S1
  const stdMatch = sectionRaw.match(/^(\d+)_([A-Za-z]+)(\d*)$/);
  if (stdMatch) {
    batch = stdMatch[1];
    section = stdMatch[2].toUpperCase();
    if (stdMatch[3]) {
      subSection = `${batch}_${section}${stdMatch[3]}`;
    }
  } else {
    // Retake or special section like RE_A(3C) or 63_RE_A
    const retakeBatchMatch = sectionRaw.match(/^(\d+)_(.+)$/);
    if (retakeBatchMatch) {
      batch = retakeBatchMatch[1];
      section = retakeBatchMatch[2].toUpperCase();
    } else {
      batch = 'RETAKE';
      section = sectionRaw.toUpperCase();
    }
  }

  return {
    courseCode,
    sectionRaw,
    batch,
    section,
    subSection,
  };
}

/**
 * Extract structured routine entries from a DIU CSE Master Routine PDF buffer.
 */
export async function parseRoutinePdf(buffer) {
  const uint8 = new Uint8Array(buffer);
  const loadingTask = pdfjsLib.getDocument({ data: uint8, verbosity: 0 });
  const pdf = await loadingTask.promise;

  let version = '5.1';
  let effectiveFrom = '';
  let currentDay = 'Saturday';
  let colBounds = null; // Array of 18 { xMin, xMax, slotIdx, type }

  const entries = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const textContent = await page.getTextContent();

    // Collect items with top-down Y (0 at top)
    const items = textContent.items
      .map((it) => ({
        str: it.str.trim(),
        x: it.transform[4],
        y: viewport.height - it.transform[5],
        w: it.width,
      }))
      .filter((it) => it.str.length > 0);

    if (pageNum === 1) {
      const fullTopText = items
        .filter((i) => i.y < 140)
        .map((i) => i.str)
        .join(' ');
      const verMatch = fullTopText.match(/Version\s*V?([\d.]+)/i);
      if (verMatch) version = verMatch[1];
      const effMatch = fullTopText.match(/Effective\s*From:\s*([A-Za-z0-9,\s]+?)(?=Prepared|$)/i);
      if (effMatch) effectiveFrom = effMatch[1].trim();
    }

    // Group items into lines by Y (within 3.5 pts)
    items.sort((a, b) => a.y - b.y || a.x - b.x);
    const lines = [];
    for (const it of items) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.y - it.y) <= 3.5) {
        last.items.push(it);
      } else {
        lines.push({ y: it.y, items: [it] });
      }
    }

    // Calibrate 18 columns if header row ("Room Course Teacher ...") is present on this page
    for (const line of lines) {
      const joined = line.items.map((i) => i.str).join(' ');
      if (joined.includes('Room') && joined.includes('Course') && joined.includes('Teacher')) {
        const headers = line.items
          .filter((i) => ['Room', 'Course', 'Teacher'].includes(i.str))
          .sort((a, b) => a.x - b.x);
        if (headers.length >= 18) {
          colBounds = headers.slice(0, 18).map((h, idx) => {
            const prevX = idx === 0 ? 0 : (headers[idx - 1].x + h.x) / 2;
            const nextX = idx === 17 ? viewport.width + 50 : (h.x + headers[idx + 1].x) / 2;
            const slotIdx = Math.floor(idx / 3);
            const types = ['room', 'course', 'teacher'];
            return { xMin: prevX, xMax: nextX, slotIdx, type: types[idx % 3] };
          });
        }
      }
    }

    if (!colBounds) {
      // Fallback uniform 18-column grid if first page didn't have header calibrated yet
      const margin = 30;
      const colW = (viewport.width - margin * 2) / 18;
      colBounds = Array.from({ length: 18 }, (_, idx) => ({
        xMin: margin + idx * colW - 5,
        xMax: margin + (idx + 1) * colW - 5,
        slotIdx: Math.floor(idx / 3),
        type: ['room', 'course', 'teacher'][idx % 3],
      }));
    }

    // Split page lines into sections separated by Day banners, ignoring header/footer lines
    const sections = [];
    let curItems = [];

    for (const line of lines) {
      const lineText = line.items.map((i) => i.str).join(' ').trim();
      const upperLine = lineText.toUpperCase();

      if (DAYS_MAP[upperLine]) {
        if (curItems.length > 0) sections.push({ day: currentDay, items: curItems });
        currentDay = DAYS_MAP[upperLine];
        curItems = [];
        continue;
      }

      if (
        upperLine.includes('CLASS ROUTINE') ||
        upperLine.includes('VERSION') ||
        upperLine.includes('EFFECTIVE FROM') ||
        upperLine.includes('08:30-10:00') ||
        (upperLine.includes('ROOM') && upperLine.includes('COURSE') && upperLine.includes('TEACHER')) ||
        upperLine.includes('IN CASE OF ANY ROUTINE')
      ) {
        continue;
      }

      curItems.push(...line.items);
    }
    if (curItems.length > 0) sections.push({ day: currentDay, items: curItems });

    // Process each time slot (0..5) independently by clustering room blocks and matching nearest course/teacher
    for (const sec of sections) {
      for (let s = 0; s < 6; s++) {
        const slotItems = [];
        for (const it of sec.items) {
          const col = colBounds.find((c) => it.x >= c.xMin && it.x < c.xMax);
          if (col && col.slotIdx === s) slotItems.push({ ...it, type: col.type });
        }

        const roomItems = slotItems.filter((i) => i.type === 'room').sort((a, b) => a.y - b.y || a.x - b.x);
        const roomBlocks = [];
        for (const ri of roomItems) {
          const isRoomStart = /^(KT|ANX|G1|CTBA|SH|EMBED|IOT)/i.test(ri.str);
          const last = roomBlocks[roomBlocks.length - 1];
          if (!isRoomStart && last && ri.y - last.yMax <= 14) {
            last.parts.push(ri.str);
            last.yMax = Math.max(last.yMax, ri.y);
            last.yCenter = (last.yMin + last.yMax) / 2;
          } else {
            roomBlocks.push({ yMin: ri.y, yMax: ri.y, yCenter: ri.y, parts: [ri.str], courses: [], teachers: [] });
          }
        }
        if (roomBlocks.length === 0) continue;

        for (const it of slotItems) {
          if (it.type === 'room') continue;
          let best = roomBlocks[0];
          let bestDist = Math.abs(it.y - best.yCenter);
          for (let i = 1; i < roomBlocks.length; i++) {
            const d = Math.abs(it.y - roomBlocks[i].yCenter);
            if (d < bestDist) {
              bestDist = d;
              best = roomBlocks[i];
            }
          }
          if (bestDist <= 18) {
            if (it.type === 'course') best.courses.push(it);
            else best.teachers.push(it);
          }
        }

        for (const rb of roomBlocks) {
          const room = rb.parts.join(' ').replace(/\s+/g, ' ').trim();
          rb.courses.sort((a, b) => a.y - b.y || a.x - b.x);
          rb.teachers.sort((a, b) => a.y - b.y || a.x - b.x);
          const courseRaw = rb.courses.map((c) => c.str).join('').trim();
          const teacher = rb.teachers.map((t) => t.str).join('').replace(/\s+/g, '').trim();

          if (!courseRaw || !teacher) continue;
          const parsed = parseCourseCell(courseRaw);
          if (!parsed) continue;

          entries.push({
            day: sec.day,
            time_slot: TIME_SLOTS[s],
            room: room || 'TBA',
            course_code: parsed.courseCode,
            course_name: getCourseName(parsed.courseCode),
            section_raw: parsed.sectionRaw,
            batch: parsed.batch,
            section: parsed.section,
            sub_section: parsed.subSection,
            teacher_initial: teacher.toUpperCase(),
            is_lab: isLabCourse(parsed.courseCode, room) ? 1 : 0,
          });
        }
      }
    }
  }

  return {
    version,
    effectiveFrom: effectiveFrom || '8 November, 2026',
    entries,
  };
}
