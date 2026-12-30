import { requireUser } from './_lib/auth.js';
import { fetchNotes } from './_lib/sheets.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const auth = await requireUser(req);
  if (auth.error) {
    return res.status(auth.error.status).json({ error: auth.error.message });
  }

  try {
    const notes = await fetchNotes();
    const years = [
      ...new Set(notes.map((entry) => Number(entry.date.slice(0, 4)))),
    ].sort((a, b) => b - a);
    return res.status(200).json({ notes, meta: { count: notes.length, years } });
  } catch (err) {
    console.error('notes error:', err?.message, err?.detail || '');
    const notConfigured = err?.code === 'NOT_CONFIGURED';
    return res.status(notConfigured ? 503 : 502).json({
      error: notConfigured
        ? 'The data source is not configured yet.'
        : 'Could not load daily notes from Google Sheets.',
    });
  }
}
