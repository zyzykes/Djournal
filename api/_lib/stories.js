export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const STOPWORDS = new Set([
  // Indonesian
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'dengan', 'sama', 'aja', 'ga', 'gak', 'nggak',
  'udah', 'sudah', 'belum', 'tapi', 'karena', 'juga', 'lagi', 'hari', 'ini', 'itu', 'ada', 'aku',
  'saya', 'gue', 'gw', 'kita', 'kami', 'dia', 'mereka', 'bisa', 'tidak', 'bilang', 'cuma', 'hanya',
  'banget', 'sampai', 'lalu', 'terus', 'masih', 'mau', 'saja', 'pun', 'atau', 'kalau', 'kalo',
  'sudah', 'akan', 'sedang', 'banyak', 'sedikit', 'agak', 'tadi', 'nanti',
  // English
  'the', 'and', 'to', 'of', 'in', 'on', 'for', 'with', 'at', 'was', 'were', 'is', 'are', 'it',
  'that', 'this', 'my', 'me', 'we', 'then', 'but', 'so', 'just', 'some', 'got', 'had', 'have',
  'back', 'from', 'after', 'before', 'up', 'out', 'about', 'very', 'really', 'day', 'days', 'one',
  'two', 'all', 'into', 'over', 'more', 'when', 'while', 'there', 'their', 'them', 'been', 'did',
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october',
  'november', 'december',
]);

function longDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return `${MONTH_NAMES[month - 1]} ${day}, ${year}`;
}

function shortDate(iso) {
  const [, month, day] = iso.split('-').map(Number);
  return `${MONTH_SHORT[month - 1]} ${day}`;
}

function titleCase(word) {
  return word ? word.charAt(0).toUpperCase() + word.slice(1) : '';
}

function cleanString(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

function cleanList(value, maxItems, maxLength) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => cleanString(typeof item === 'string' ? item : item?.text ?? '', maxLength))
    .filter(Boolean)
    .slice(0, maxItems);
}

const THEME_GROUPS = [
  {
    label: 'Running',
    pattern: /\b(run|running|jog|jogging|lari|stride|interval|lsd|recovery|pace|track|5k|7k|10k|miles|marathon)\b/i,
  },
  {
    label: 'Work',
    pattern: /\b(kerja|kerjaan|pekerjaan|lembur|kantor|office|wfc|meeting|rapat|deadline|project|daily)\b/i,
  },
  {
    label: 'Home & downtime',
    pattern: /\b(rumah|kamar|tidur|rebahan|santai|baca|buku|film|nonton|masak|mie|bersih|weekend)\b/i,
  },
  {
    label: 'Food & coffee',
    pattern: /\b(makan|sarapan|soto|bakso|nasi|kopi|mie|masak|food|breakfast|lunch|dinner|coffee)\b/i,
  },
  {
    label: 'Time with friends',
    pattern: /\b(temen|teman|nongkrong|kumpul|friend|friends)\b/i,
  },
  {
    label: 'Gym & strength',
    pattern: /\b(gym|angkat|beban|lift|workout|strength|squat)\b/i,
  },
  {
    label: 'Family',
    pattern: /\b(keluarga|ortu|orang tua|ibu|ayah|bapak|mama|papa|family)\b/i,
  },
  {
    label: 'Outdoors',
    pattern: /\b(pantai|gunung|hiking|taman|park|outdoor|sunset|sunrise)\b/i,
  },
];

function repeatedWordThemes(notes) {
  const counts = new Map();
  for (const entry of notes) {
    const text = `${entry.note} ${entry.title || ''}`.toLowerCase();
    const tokens = text.match(/[\p{L}]+/gu) || [];
    for (const token of tokens) {
      if (token.length < 4 || STOPWORDS.has(token)) continue;
      counts.set(token, (counts.get(token) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([word]) => titleCase(word));
}

/**
 * Themes are only returned when an activity clearly appears in at least two
 * notes. Keyword groups catch common Indonesian/English journal subjects; if
 * none match, repeated meaningful words are used as a conservative fallback.
 */
export function extractThemes(notes) {
  const groupCounts = new Map();

  for (const entry of notes) {
    const text = `${entry.note} ${entry.title || ''}`;
    for (const group of THEME_GROUPS) {
      if (group.pattern.test(text)) {
        groupCounts.set(group.label, (groupCounts.get(group.label) || 0) + 1);
      }
    }
  }

  const groupThemes = [...groupCounts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([label]) => label);

  return groupThemes.length ? groupThemes : repeatedWordThemes(notes);
}

function pickHighlightNote(notes) {
  const titled = notes.find((entry) => entry.title);
  if (titled) return titled;
  return [...notes].sort((a, b) => b.note.length - a.note.length)[0] || null;
}

function buildMoments(notes, limit = 3) {
  const ranked = [...notes].sort(
    (a, b) => Number(Boolean(b.title)) - Number(Boolean(a.title)) || b.note.length - a.note.length
  );
  return ranked
    .slice(0, Math.min(limit, notes.length))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => `${shortDate(entry.date)} — ${entry.note}`);
}

/**
 * Factual fallback used when no OpenAI key is configured (or the call fails).
 * Every sentence is assembled directly from the real notes and dates.
 */
export function buildFallbackStory(month, notes) {
  const monthName = MONTH_NAMES[month - 1];
  const themes = extractThemes(notes);
  const highlightNote = pickHighlightNote(notes);
  const first = notes[0];
  const last = notes[notes.length - 1];
  const count = notes.length;

  let narrative;
  if (count === 1) {
    narrative =
      `${monthName} holds a single written page so far — ${longDate(first.date)}. ` +
      `The note reads: “${first.note}”`;
  } else {
    const themeClause = themes.length
      ? `Threads that show up more than once — ${themes.slice(0, 3).join(', ').toLowerCase()} — ` +
        `run through the entries. `
      : '';
    narrative =
      `${monthName} gathers ${count} written days, from ${longDate(first.date)} to ${longDate(last.date)}. ` +
      themeClause +
      'Every page is kept exactly as it was written.';
  }

  return {
    title: `The ${monthName} Pages`,
    narrative,
    memorableMoments: buildMoments(notes),
    recurringThemes: themes,
    highlight: highlightNote ? { date: highlightNote.date, text: highlightNote.note } : null,
  };
}

/**
 * Applies sheet-driven curation. When daily rows are marked in the Moment or
 * Highlight columns, those explicit choices override the automatic (or AI)
 * selection for those two sections only. Title, narrative and themes stay
 * untouched. Flags use the day's note; a non-empty marker cell is custom text.
 */
export function applySheetCuration(story, notes) {
  if (!story || !Array.isArray(notes)) return story;

  const momentRows = notes
    .filter((entry) => entry && entry.moment)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (momentRows.length) {
    story.memorableMoments = momentRows.map((entry) => {
      const custom = typeof entry.moment === 'string' ? entry.moment.trim() : '';
      return `${shortDate(entry.date)} — ${custom || entry.note}`;
    });
  }

  const highlightRows = notes
    .filter((entry) => entry && entry.highlight)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (highlightRows.length) {
    const chosen = highlightRows[0];
    const custom = typeof chosen.highlight === 'string' ? chosen.highlight.trim() : '';
    story.highlight = { date: chosen.date, text: custom || chosen.note };
  }

  return story;
}

export function normalizeStory(raw, month, notes) {
  const fallback = buildFallbackStory(month, notes);
  const source = raw && typeof raw === 'object' ? raw : {};

  const title = cleanString(source.title, 90) || fallback.title;
  const narrative = cleanString(source.narrative, 1200) || fallback.narrative;

  const moments = cleanList(source.memorableMoments, 4, 240);
  const themes = cleanList(source.recurringThemes, 5, 60);

  let highlight = null;
  const rawHighlight = source.highlight;
  if (rawHighlight && typeof rawHighlight === 'object') {
    const date = typeof rawHighlight.date === 'string' ? rawHighlight.date.trim() : '';
    const text = cleanString(rawHighlight.text, 300);
    const matching = notes.find((entry) => entry.date === date);
    if (matching) highlight = { date, text: text || matching.note };
  } else if (typeof rawHighlight === 'string' && rawHighlight.trim()) {
    const needle = rawHighlight.trim();
    const matching = notes.find(
      (entry) => entry.note.includes(needle) || needle.includes(entry.note)
    );
    if (matching) highlight = { date: matching.date, text: matching.note };
  }
  if (!highlight) highlight = fallback.highlight;

  return {
    title,
    narrative,
    memorableMoments: moments.length ? moments : fallback.memorableMoments,
    recurringThemes: themes.length ? themes : fallback.recurringThemes,
    highlight,
  };
}

const SYSTEM_PROMPT = `You compose monthly recaps for a private personal yearbook from raw daily journal notes.
You must be strictly faithful to the notes.
Rules:
- Use ONLY facts, activities, and details that appear in the notes.
- Synthesize the complete set of notes provided for the month (do not ignore any day or focus on only a few entries).
- Never invent or infer events, people, places, reasons, feelings, outcomes, weather, times, distances, or numbers. Do not exaggerate.
- Write the recap in English, even when the notes are in another language. You may keep original words inside quotes.
- If the month has few notes, keep the recap brief and modest.
- Return a single JSON object with exactly these keys:
  "title" (string, 2-6 words, grounded in the notes, do not include the month name),
  "narrative" (string, 2-4 sentences),
  "memorableMoments" (string array, 1-4 items, each beginning with the real date like "Jan 4 — " and describing or quoting a real note),
  "recurringThemes" (string array, 0-4 short labels, only themes that repeat in at least two notes),
  "highlight" ({ "date": "YYYY-MM-DD", "text": "short verbatim quote from that note" } using one of the provided notes, or null).
Only reference dates present in the notes. Do not add any text outside the JSON object.`;

function buildStoryPrompt(month, year, notes) {
  const monthName = MONTH_NAMES[month - 1];
  const payload = notes.map((entry) => ({
    date: entry.date,
    note: entry.note,
    ...(entry.title ? { title: entry.title } : {}),
  }));

  return (
    `Month: ${monthName} ${year}\n` +
    `Daily notes (JSON):\n${JSON.stringify(payload, null, 2)}\n\n` +
    'Write the monthly recap JSON now.'
  );
}

function parseStoryJson(content, label) {
  if (!content) throw new Error(`${label} returned an empty response.`);
  let raw;
  try {
    raw = JSON.parse(content);
  } catch {
    // Some models wrap JSON in fences; recover the first object.
    const match = String(content).match(/\{[\s\S]*\}/);
    if (!match) throw new Error(`${label} returned invalid JSON.`);
    raw = JSON.parse(match[0]);
  }
  return raw;
}

async function generateWithGemini(month, year, notes) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const configured = (process.env.GEMINI_MODEL || '').trim();
  // Keep this small: Vercel functions have a hard maxDuration (30s in vercel.json),
  // so we must fail fast and let the handler fall back instead of being killed.
  // Lite models are tried as fallbacks because they often have separate quota buckets.
  const candidates = [
    configured,
    'gemini-flash-lite-latest',
    'gemini-3.1-flash-lite',
    'gemini-flash-latest',
    'gemini-3-flash-preview',
  ].filter((m, i, arr) => m && arr.indexOf(m) === i);

  const userPrompt = buildStoryPrompt(month, year, notes);
  let lastError = null;

  for (const model of candidates) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (res.ok) {
      const data = await res.json();
      const content = (data?.candidates?.[0]?.content?.parts || [])
        .map((part) => (typeof part?.text === 'string' ? part.text : ''))
        .join('')
        .trim();
      const raw = parseStoryJson(content, `Gemini (${model})`);
      return normalizeStory(raw, month, notes);
    }

    const detail = await res.text().catch(() => '');
    lastError = new Error(`Gemini request failed (${res.status}, ${model}): ${detail.slice(0, 200)}`);
    // On transient overload/rate-limit, try the next model; other errors also fall through.
  }

  throw lastError || new Error('Gemini request failed.');
}

async function generateWithOpenAI(month, year, notes) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const userPrompt = buildStoryPrompt(month, year, notes);

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`OpenAI request failed (${res.status}): ${detail.slice(0, 200)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  const raw = parseStoryJson(content, 'OpenAI');
  return normalizeStory(raw, month, notes);
}

export async function generateAIStory(month, year, notes) {
  if (process.env.GEMINI_API_KEY) {
    return generateWithGemini(month, year, notes);
  }
  if (process.env.OPENAI_API_KEY) {
    return generateWithOpenAI(month, year, notes);
  }
  return null;
}
