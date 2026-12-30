export function currentYear() {
  return new Date().getFullYear();
}

export function isValidYear(value) {
  return Number.isInteger(value) && value >= 1900 && value <= 2200;
}

export function daysInYear(year) {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return leap ? 366 : 365;
}

export const MONTHS = [
  { name: 'January', short: 'JAN', bg: '#DDF27A', text: '#27351A' },
  { name: 'February', short: 'FEB', bg: '#F5B4C9', text: '#51253A' },
  { name: 'March', short: 'MAR', bg: '#B9C9F5', text: '#293A67' },
  { name: 'April', short: 'APR', bg: '#FFC58F', text: '#603817' },
  { name: 'May', short: 'MAY', bg: '#B6E5D0', text: '#24533F' },
  { name: 'June', short: 'JUN', bg: '#E5B9F5', text: '#512A63' },
  { name: 'July', short: 'JUL', bg: '#F5DB80', text: '#554313' },
  { name: 'August', short: 'AUG', bg: '#A9D8E9', text: '#244B5B' },
  { name: 'September', short: 'SEP', bg: '#F4A7A0', text: '#642F2A' },
  { name: 'October', short: 'OCT', bg: '#D0B8F4', text: '#443165' },
  { name: 'November', short: 'NOV', bg: '#B9D0A1', text: '#344A28' },
  { name: 'December', short: 'DEC', bg: '#E9C4A6', text: '#59402D' },
];

const WEEKDAYS_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad2 = (value) => String(value).padStart(2, '0');

export function parseIsoDate(iso) {
  const [year, month, day] = String(iso).split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function isoDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatDateLong(iso) {
  const date = parseIsoDate(iso);
  return `${WEEKDAYS_LONG[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()].name} ${date.getFullYear()}`;
}

export function formatDateShort(iso) {
  const date = parseIsoDate(iso);
  return `${WEEKDAYS_SHORT[date.getDay()].toUpperCase()} · ${pad2(date.getDate())} ${MONTHS[date.getMonth()].short}`;
}

export function formatWeekdayLong(iso) {
  return WEEKDAYS_LONG[parseIsoDate(iso).getDay()].toUpperCase();
}

export function formatMonthDay(iso) {
  const date = parseIsoDate(iso);
  const month = MONTHS[date.getMonth()].name;
  return `${month.slice(0, 3)} ${date.getDate()}`;
}

export function monthSlug(month) {
  return `month-${MONTHS[month - 1].name.toLowerCase()}`;
}

export function calendarCellId(month) {
  return `calendar-${MONTHS[month - 1].short.toLowerCase()}`;
}

/**
 * Normalizes notes coming from the API or sample data. Keeps every note's
 * text untouched, supports every year present in the sheet, and sorts by date.
 */
export function normalizeNotes(rawNotes) {
  if (!Array.isArray(rawNotes)) return [];

  const byDate = new Map();

  for (const raw of rawNotes) {
    if (!raw) continue;
    const date = String(raw.date || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;

    const [year, month, day] = date.split('-').map(Number);
    if (!isValidYear(year) || month < 1 || month > 12 || day < 1 || day > 31) continue;

    const check = new Date(year, month - 1, day);
    if (check.getMonth() !== month - 1 || check.getDate() !== day) continue;

    const note = raw.note == null ? '' : String(raw.note);
    if (!note.trim()) continue;

    const title = raw.title ? String(raw.title).trim() : '';
    byDate.set(date, { date, year, month, day, note, title });
  }

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function buildCalendar(year, notes = []) {
  const yearNotes = notes.filter((entry) => entry.year === year);
  const activeDates = new Set(yearNotes.map((entry) => entry.date));
  const counts = new Array(13).fill(0);
  for (const entry of yearNotes) counts[entry.month] += 1;

  return MONTHS.map((monthInfo, index) => {
    const month = index + 1;
    const firstWeekday = new Date(year, index, 1).getDay();
    const offset = (firstWeekday + 6) % 7; // Monday-first grid
    const daysInMonth = new Date(year, month, 0).getDate();

    const cells = [];
    for (let i = 0; i < offset; i += 1) cells.push(null);

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = `${year}-${pad2(month)}-${pad2(day)}`;
      cells.push({ day, date, hasNote: activeDates.has(date) });
    }

    return { ...monthInfo, month, cells, noteCount: counts[month] };
  });
}

export function groupNotesByMonth(notes) {
  const groups = Array.from({ length: 12 }, () => []);
  for (const entry of notes) groups[entry.month - 1].push(entry);
  return groups;
}

export function pickHighlightDates(notes) {
  if (!notes.length) return new Set();

  const titled = notes.filter((entry) => entry.title);
  if (titled.length) {
    return new Set(titled.slice(0, 3).map((entry) => entry.date));
  }

  const byLength = [...notes].sort((a, b) => b.note.length - a.note.length);
  const picks = byLength.filter((entry) => entry.note.length >= 55).slice(0, 2);
  if (!picks.length) picks.push(byLength[0]);

  return new Set(picks.map((entry) => entry.date));
}

/**
 * Assigns each note a 12-column span so months read like an asymmetric
 * editorial grid: rows always add up to 12, mixing highlight and note cards.
 */
export function layoutMonthCards(notes) {
  const highlightDates = pickHighlightDates(notes);
  let normalIndex = 0;

  const cards = notes.map((note) => {
    const highlight = highlightDates.has(note.date);
    const variant = highlight ? 'highlight' : normalIndex++ % 3 === 2 ? 'tint' : 'paper';
    return { note, highlight, variant, span: highlight ? 7 : 4 };
  });

  const result = [];
  let row = [];
  let used = 0;

  const flush = () => {
    if (!row.length) return;
    const leftover = 12 - used;
    if (leftover > 0) row[row.length - 1].span += leftover;
    result.push(...row);
    row = [];
    used = 0;
  };

  for (const card of cards) {
    if (used + card.span > 12) flush();
    row.push(card);
    used += card.span;
  }
  flush();

  return result;
}

export function buildYearDays(year, notes = []) {
  const activeDates = new Set(
    notes.filter((entry) => entry.year === year).map((entry) => entry.date)
  );
  const days = [];

  for (let month = 1; month <= 12; month += 1) {
    const daysInMonth = new Date(year, month, 0).getDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = `${year}-${pad2(month)}-${pad2(day)}`;
      days.push({ date, month, hasNote: activeDates.has(date) });
    }
  }

  return days;
}

export function isValidIso(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const check = new Date(year, month - 1, day);
  return (
    check.getFullYear() === year &&
    check.getMonth() === month - 1 &&
    check.getDate() === day
  );
}
