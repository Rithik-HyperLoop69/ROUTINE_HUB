export const DAYS = [
  { key: 'Saturday', short: 'Sat', num: '1' },
  { key: 'Sunday', short: 'Sun', num: '2' },
  { key: 'Monday', short: 'Mon', num: '3' },
  { key: 'Tuesday', short: 'Tue', num: '4' },
  { key: 'Wednesday', short: 'Wed', num: '5' },
  { key: 'Thursday', short: 'Thu', num: '6' },
];

const JS_DAY_TO_ROUTINE_DAY = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Saturday', // Friday -> upcoming Saturday
  6: 'Saturday',
};

export function getTodayRoutineDay(now = new Date()) {
  return JS_DAY_TO_ROUTINE_DAY[now.getDay()] || 'Saturday';
}

export function getCurrentWeekDays(now = new Date()) {
  const jsDay = now.getDay(); // 0=Sun .. 6=Sat
  // Offset from `now` to the Saturday of the active routine week (Fri points to upcoming Sat)
  const offsetToSat = jsDay === 6 ? 0 : jsDay === 5 ? 1 : -(jsDay + 1);
  const satDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetToSat);

  return DAYS.map((d, idx) => {
    const dt = new Date(satDate.getFullYear(), satDate.getMonth(), satDate.getDate() + idx);
    return {
      ...d,
      num: String(dt.getDate()),
    };
  });
}

export const TIME_SLOTS = [
  '08:30-10:00',
  '10:00-11:30',
  '11:30-01:00',
  '01:00-02:30',
  '02:30-04:00',
  '04:00-05:30',
];

const SLOT_START_MINS = {
  '08:30': 8 * 60 + 30,
  '10:00': 10 * 60,
  '11:30': 11 * 60 + 30,
  '01:00': 13 * 60,
  '02:30': 14 * 60 + 30,
  '04:00': 16 * 60,
  '05:30': 17 * 60 + 30,
};

function toMins(timeStr) {
  return SLOT_START_MINS[timeStr] ?? 0;
}

function formatDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

/**
 * Merges consecutive slots of the same lab/class on the same day into one block (e.g., 08:30-10:00 + 10:00-11:30 => 08:30-11:30).
 */
export function mergeConsecutiveClasses(entries) {
  if (!entries || entries.length === 0) return [];
  const sorted = [...entries].sort((a, b) => {
    const dA = DAYS.findIndex((d) => d.key === a.day);
    const dB = DAYS.findIndex((d) => d.key === b.day);
    if (dA !== dB) return dA - dB;
    return TIME_SLOTS.indexOf(a.time_slot) - TIME_SLOTS.indexOf(b.time_slot);
  });

  const merged = [];
  for (const item of sorted) {
    const [start, end] = item.time_slot.split('-');
    const prev = merged.find(
      (m) =>
        m.day === item.day &&
        m.course_code === item.course_code &&
        m.section_raw === item.section_raw &&
        m.room === item.room &&
        m.teacher_initial === item.teacher_initial &&
        m.endTime === start
    );
    if (prev) {
      prev.endTime = end;
      prev.time_slot = `${prev.startTime}-${end}`;
    } else {
      merged.push({
        ...item,
        startTime: start,
        endTime: end,
      });
    }
  }
  return merged;
}

/**
 * Inserts Break Time cards between non-adjacent classes on a single day.
 */
export function buildDayTimeline(dayEntries) {
  const merged = mergeConsecutiveClasses(dayEntries);
  const timeline = [];
  for (let i = 0; i < merged.length; i++) {
    const curr = merged[i];
    if (i > 0) {
      const prev = merged[i - 1];
      const gap = toMins(curr.startTime) - toMins(prev.endTime);
      if (gap > 0) {
        timeline.push({
          type: 'break',
          id: `break-${prev.endTime}-${curr.startTime}`,
          startTime: prev.endTime,
          endTime: curr.startTime,
          duration: formatDuration(gap),
        });
      }
    }
    timeline.push({ type: 'class', ...curr });
  }
  return timeline;
}

export function getInitialsColor(initial) {
  const palette = [
    'from-emerald-500 to-teal-600',
    'from-cyan-500 to-blue-600',
    'from-amber-500 to-orange-600',
    'from-teal-500 to-emerald-600',
    'from-sky-500 to-cyan-600',
    'from-lime-500 to-emerald-600',
  ];
  let sum = 0;
  for (let i = 0; i < initial.length; i++) sum += initial.charCodeAt(i);
  return palette[sum % palette.length];
}
