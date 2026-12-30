import { getAccessToken, isDemoMode } from './auth.js';
import { SAMPLE_NOTES, SAMPLE_STORIES } from './sample.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function authedFetch(path, { retry = true, ...init } = {}) {
  const token = await getAccessToken();
  if (!token) {
    const err = new Error('Your session has ended. Please sign in again.');
    err.status = 401;
    throw err;
  }

  const res = await fetch(path, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401 && retry) {
    await getAccessToken(true).catch(() => '');
    return authedFetch(path, { ...init, retry: false });
  }

  let body = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON error page */
  }

  if (!res.ok) {
    const err = new Error(body?.error || `Request failed with status ${res.status}.`);
    err.status = res.status;
    throw err;
  }

  return body;
}

export async function fetchNotes() {
  if (isDemoMode) {
    await wait(450);
    return { notes: SAMPLE_NOTES, meta: { count: SAMPLE_NOTES.length }, sample: true };
  }
  return authedFetch('/api/notes');
}

export async function fetchMonthlyStory(month, year) {
  if (isDemoMode) {
    await wait(550);
    const story = year === 2026 ? SAMPLE_STORIES[month] || null : null;
    return {
      month,
      year,
      story,
      source: story ? 'sample' : null,
    };
  }
  return authedFetch(`/api/monthly-story?month=${month}&year=${year}`);
}
