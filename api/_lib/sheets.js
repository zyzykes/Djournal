import { JWT } from 'google-auth-library';

const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';
const SCOPES = ['https://www.googleapis.com/auth/spreadsheets.readonly'];

let notesCache = { at: 0, notes: null };

const pad2 = (n) => String(n).padStart(2, '0');

function validIso(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Accepts ISO text, Sheets date serial numbers, and common regional formats.
 * Always returns YYYY-MM-DD or null.
 */
export function normalizeDateValue(value) {
  if (value == null || value === '') return null;

  if (typeof value === 'number' && Number.isFinite(value)) {
    const ms = Date.UTC(1899, 11, 30) + Math.floor(value) * 86400000;
    const date = new Date(ms);
    return validIso(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  }

  const text = String(value).trim();

  let match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
  if (match) return validIso(Number(match[1]), Number(match[2]), Number(match[3]));

  match = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (match) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    let day = a;
    let month = b;
    if (b > 12 && a <= 12) {
      day = b;
      month = a;
    }
    return validIso(Number(match[3]), month, day);
  }

  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) {
    return validIso(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate());
  }
  return null;
}

const DATE_HEADER = /^(date|tanggal|day)$/i;
const NOTE_HEADER = /^(note|notes|catatan|story|cerita)$/i;
const TITLE_HEADER = /^(title|judul)$/i;
const MOMENT_HEADER = /^(moment|moments|memorable( moment| moments)?|momen|kenangan)$/i;
const HIGHLIGHT_HEADER = /^(highlight|highlights|highlight( moment| moments)?|sorotan|unggulan)$/i;

function detectHeader(rows) {
  const first = (rows[0] || []).map((cell) => String(cell ?? '').trim());
  const dateIdx = first.findIndex((cell) => DATE_HEADER.test(cell));
  const noteIdx = first.findIndex((cell) => NOTE_HEADER.test(cell));
  if (dateIdx === -1 || noteIdx === -1) return null;
  const titleIdx = first.findIndex((cell) => TITLE_HEADER.test(cell));
  const momentIdx = first.findIndex((cell) => MOMENT_HEADER.test(cell));
  const highlightIdx = first.findIndex((cell) => HIGHLIGHT_HEADER.test(cell));
  return { dateIdx, noteIdx, titleIdx, momentIdx, highlightIdx, start: 1 };
}

const TRUTHY_MARKERS = new Set([
  '1', 'y', 'yes', 'true', 'x', 'v', 'ya',
  '✓', '✔', '☑', '★', '☆',
  'moment', 'memorable', 'momen', 'kenangan',
]);

const FALSEY_MARKERS = new Set([
  '0', 'n', 'no', 'false', 'tidak', 'ga', 'gak', '-', '—', '–', 'none', 'null',
]);

/**
 * Reads an optional Moment / Highlight cell. A checkbox/1/✓ becomes `true`
 * (use the day's note); any other non-empty text is custom wording. Empty or
 * explicitly negative cells return null.
 */
function parseMarkerCell(raw) {
  if (raw == null) return null;
  if (typeof raw === 'boolean') return raw ? true : null;
  if (typeof raw === 'number') {
    if (raw === 1) return true;
    if (raw === 0) return null;
    return String(raw);
  }
  const text = String(raw).trim();
  if (!text) return null;
  const key = text.toLowerCase();
  if (FALSEY_MARKERS.has(key)) return null;
  if (TRUTHY_MARKERS.has(key)) return true;
  return text;
}

/**
 * Turns raw Google Sheets rows into { date, note, title?, moment?, highlight? }.
 * The note text is kept verbatim. Duplicate dates keep the last row.
 */
export function parseSheetValues(values) {
  const rows = Array.isArray(values) ? values : [];
  const header = detectHeader(rows);

  const dateIdx = header ? header.dateIdx : 0;
  const noteIdx = header ? header.noteIdx : 1;
  // With a header, an absent Title column means title is disabled (-1); only the
  // header-less positional layout assumes Title is column C (index 2).
  const titleIdx = header ? header.titleIdx : 2;
  // Moment = column D (index 3), Highlight = column E (index 4), unless headers reorder them.
  const momentIdx = header && header.momentIdx >= 0 ? header.momentIdx : 3;
  const highlightIdx = header && header.highlightIdx >= 0 ? header.highlightIdx : 4;
  const start = header ? header.start : 0;

  const byDate = new Map();

  for (let i = start; i < rows.length; i += 1) {
    const row = rows[i] || [];
    const date = normalizeDateValue(row[dateIdx]);
    const note = row[noteIdx] == null ? '' : String(row[noteIdx]);
    if (!date || !note.trim()) continue;

    const titleRaw = titleIdx >= 0 ? row[titleIdx] : '';
    const title = titleRaw == null ? '' : String(titleRaw).trim();
    const moment = momentIdx >= 0 ? parseMarkerCell(row[momentIdx]) : null;
    const highlight = highlightIdx >= 0 ? parseMarkerCell(row[highlightIdx]) : null;

    const entry = { date, note };
    if (title) entry.title = title;
    if (moment) entry.moment = moment;
    if (highlight) entry.highlight = highlight;
    byDate.set(date, entry);
  }

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Parses several tabs of values (each tab may have its own header row) and
 * merges them into one date-sorted list. If the same date appears in multiple
 * tabs, the row from the later tab wins.
 */
export function parseSheetTabs(valueRanges) {
  const byDate = new Map();

  for (const values of Array.isArray(valueRanges) ? valueRanges : []) {
    for (const entry of parseSheetValues(values || [])) {
      byDate.set(entry.date, entry);
    }
  }

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

async function getAccessToken() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  if (!clientEmail || !privateKey) {
    const err = new Error('Google service account is not configured.');
    err.code = 'NOT_CONFIGURED';
    throw err;
  }

  const client = new JWT({ email: clientEmail, key: privateKey, scopes: SCOPES });
  const { token } = await client.getAccessToken();
  if (!token) throw new Error('Could not authenticate with Google.');
  return token;
}

async function readSheetsJson(res, label) {
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    const err = new Error(`Google Sheets ${label} failed (${res.status}).`);
    err.status = res.status;
    err.detail = detail.slice(0, 300);
    throw err;
  }
  return res.json();
}

function quoteSheetTitle(title) {
  return `'${String(title).replace(/'/g, "''")}'`;
}

async function getSheetTitles(spreadsheetId, token) {
  const url = `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties.title`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(12000),
  });
  const payload = await readSheetsJson(res, 'metadata request');
  return (payload.sheets || [])
    .map((sheet) => sheet?.properties?.title)
    .filter((title) => typeof title === 'string' && title.length > 0);
}

async function getSingleRangeValues(spreadsheetId, token, range) {
  const url =
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}` +
    '?majorDimension=ROWS&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER';
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(12000),
  });
  const payload = await readSheetsJson(res, 'request');
  return payload.values || [];
}

async function getAllTabValues(spreadsheetId, token, titles) {
  const ranges = titles.map((title) => `${quoteSheetTitle(title)}!A:E`);
  const rangeQuery = ranges.map((range) => `ranges=${encodeURIComponent(range)}`).join('&');
  const url =
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values:batchGet` +
    `?${rangeQuery}&majorDimension=ROWS&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15000),
  });
  const payload = await readSheetsJson(res, 'request');
  return (payload.valueRanges || []).map((valueRange) => valueRange.values || []);
}

export async function fetchNotes() {
  const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
  if (!spreadsheetId) {
    const err = new Error('Google Sheets is not configured.');
    err.code = 'NOT_CONFIGURED';
    throw err;
  }

  const token = await getAccessToken();
  const explicitRange = (process.env.GOOGLE_SHEETS_RANGE || '').trim();

  let tabs;
  if (explicitRange) {
    tabs = [await getSingleRangeValues(spreadsheetId, token, explicitRange)];
  } else {
    const titles = await getSheetTitles(spreadsheetId, token);
    if (!titles.length) return [];
    tabs = await getAllTabValues(spreadsheetId, token, titles);
  }

  return parseSheetTabs(tabs);
}

/**
 * Short-lived per-instance cache so the twelve monthly story requests made by
 * one page load don't each re-read the whole spreadsheet.
 */
export async function fetchNotesCached(ttlMs = 30000) {
  if (notesCache.notes && Date.now() - notesCache.at < ttlMs) {
    return notesCache.notes;
  }
  const notes = await fetchNotes();
  notesCache = { at: Date.now(), notes };
  return notes;
}
