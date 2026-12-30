import crypto from 'node:crypto';
import { requireUser } from './_lib/auth.js';
import { fetchNotesCached } from './_lib/sheets.js';
import { applySheetCuration, buildFallbackStory, generateAIStory } from './_lib/stories.js';
import { getAdminClient } from './_lib/supabaseAdmin.js';

const DEFAULT_YEAR = 2026;
const MIN_YEAR = 1900;
const MAX_YEAR = 2200;
const memoryCache = new Map();

const pad2 = (n) => String(n).padStart(2, '0');

function markerToken(value) {
  if (value === true) return '1';
  return typeof value === 'string' ? value : '';
}

export function hashNotes(notes) {
  return crypto
    .createHash('sha256')
    .update(
      JSON.stringify(
        notes.map((n) => [
          n.date,
          n.note,
          n.title || '',
          markerToken(n.moment),
          markerToken(n.highlight),
        ])
      )
    )
    .digest('hex')
    .slice(0, 32);
}

function aiEnabled() {
  return Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);
}

async function readCache(id, hash) {
  const inMemory = memoryCache.get(id);
  if (inMemory && inMemory.hash === hash) return inMemory;

  const admin = getAdminClient();
  if (!admin) return null;

  try {
    const { data, error } = await admin
      .from('monthly_stories')
      .select('notes_hash, story, source')
      .eq('id', id)
      .maybeSingle();
    if (error || !data || data.notes_hash !== hash) return null;
    const entry = { hash, story: data.story, source: data.source || 'ai' };
    memoryCache.set(id, entry);
    return entry;
  } catch {
    return null;
  }
}

async function writeCache(id, year, month, hash, story, source) {
  memoryCache.set(id, { hash, story, source });

  const admin = getAdminClient();
  if (!admin) return;

  try {
    await admin.from('monthly_stories').upsert({
      id,
      year,
      month,
      notes_hash: hash,
      story,
      source,
      generated_at: new Date().toISOString(),
    });
  } catch (err) {
    console.error('story cache write failed:', err?.message);
  }
}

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

  const month = Number(req.query?.month);
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return res.status(400).json({ error: 'Month must be a number from 1 to 12.' });
  }

  const rawYear = req.query?.year;
  const year =
    rawYear === undefined || rawYear === null || rawYear === ''
      ? DEFAULT_YEAR
      : Number(rawYear);
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    return res.status(400).json({ error: 'Year must be a four-digit year between 1900 and 2200.' });
  }

  try {
    const allNotes = await fetchNotesCached();
    const prefix = `${year}-${pad2(month)}`;
    const notes = allNotes.filter((entry) => entry.date.startsWith(prefix));

    if (!notes.length) {
      return res.status(200).json({ year, month, story: null, source: null, cached: false });
    }

    const id = `${year}-${pad2(month)}`;
    const hash = hashNotes(notes);
    const cached = await readCache(id, hash);

    if (cached && (cached.source === 'ai' || !aiEnabled())) {
      return res
        .status(200)
        .json({ year, month, story: cached.story, source: cached.source, cached: true });
    }

    let story;
    let source;

    if (aiEnabled()) {
      try {
        story = await generateAIStory(month, year, notes);
        source = 'ai';
      } catch (err) {
        console.error('AI story generation failed:', err?.message);
        story = buildFallbackStory(month, notes);
        source = 'fallback';
      }
    } else {
      story = buildFallbackStory(month, notes);
      source = 'fallback';
    }

    applySheetCuration(story, notes);

    await writeCache(id, year, month, hash, story, source);

    return res.status(200).json({ year, month, story, source, cached: false });
  } catch (err) {
    console.error('monthly-story error:', err?.message, err?.detail || '');
    const notConfigured = err?.code === 'NOT_CONFIGURED';
    return res.status(notConfigured ? 503 : 502).json({
      error: notConfigured
        ? 'The data source is not configured yet.'
        : 'Could not compose a story for this month.',
    });
  }
}
