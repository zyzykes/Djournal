import '@fontsource/archivo-black/latin-400.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/dm-sans/latin-400-italic.css';
import '@fontsource/space-mono/latin-400.css';
import '@fontsource/space-mono/latin-700.css';

import './styles/base.css';
import './styles/gate.css';
import './styles/header-hero.css';
import './styles/calendar.css';
import './styles/stories.css';
import './styles/closing-modal.css';

import { getInitialSession, onAuthChange, signOut } from './lib/auth.js';
import { fetchNotes, fetchMonthlyStory } from './lib/api.js';
import {
  currentYear,
  groupNotesByMonth,
  isValidYear,
  normalizeNotes,
} from './lib/data.js';
import { observeReveals } from './lib/motion.js';
import { renderSplash, renderGate } from './components/gate.js';
import { renderHeader } from './components/header.js';
import { renderHero } from './components/hero.js';
import {
  renderCalendar,
  renderCalendarError,
  renderCalendarLoading,
} from './components/calendar.js';
import {
  renderStories,
  renderStoriesError,
  renderStoriesLoading,
  setMonthStory,
  setMonthStoryLoading,
} from './components/stories.js';
import { renderClosing } from './components/closing.js';
import { openDayModal, closeDayModal } from './components/modal.js';

const app = document.getElementById('app');

let currentSession = null;
let currentView = 'splash';
let headerCleanup = null;
let loadToken = 0;

let allNotes = [];
let availableYears = [];
let selectedYear = currentYear();
let hasExplicitYear = false;
let dataLoaded = false;
let renderedHeroYear = null;
let yearNotes = [];
let yearGroups = [];
const storyCache = new Map();
const knownYears = new Set();

function readYearFromUrl() {
  const raw = new URLSearchParams(window.location.search).get('year');
  if (raw === null || raw === '') return null;
  const year = Number(raw);
  return isValidYear(year) ? year : null;
}

function writeYearToUrl(year) {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('year') === String(year)) return;
    url.searchParams.set('year', String(year));
    window.history.replaceState(null, '', url);
  } catch {
    /* ignore URL/history issues */
  }
}

function updateDocumentTitle(year) {
  document.title = `${year} — My Year, Day by Day`;
}

function computeAvailableYears(notes, activeYear) {
  const years = new Set(knownYears);
  for (const entry of notes) years.add(entry.year);
  years.add(currentYear());
  years.add(activeYear);
  for (const year of years) knownYears.add(year);
  return [...years].sort((a, b) => b - a);
}

function cleanupYearbook() {
  if (headerCleanup) {
    try {
      headerCleanup();
    } catch {
      /* ignore cleanup errors */
    }
    headerCleanup = null;
  }
  loadToken += 1;

  const overlay = document.getElementById('overlay-root');
  if (overlay) closeDayModal(overlay);

  allNotes = [];
  availableYears = [];
  yearNotes = [];
  yearGroups = [];
  dataLoaded = false;
  renderedHeroYear = null;
  storyCache.clear();
  knownYears.clear();
}

function showLogin({ notice = '', force = false } = {}) {
  if (currentView === 'gate' && !force) return;
  cleanupYearbook();
  currentSession = null;
  currentView = 'gate';
  document.title = 'My Year, Day by Day';
  renderGate(app, { notice, onAuthenticated: handleSession });
}

function handleSession(session) {
  const signedIn = Boolean(session?.user || session?.access_token);
  if (signedIn) {
    if (currentView === 'yearbook' && currentSession) return;
    enterYearbook(session);
    return;
  }
  if (currentView === 'gate') return;
  showLogin();
}

async function handleSignOut() {
  try {
    await signOut();
  } catch {
    /* ignore network errors while signing out */
  }
  if (currentView === 'yearbook') showLogin();
}

function renderHeaderForYear() {
  const headerRoot = document.getElementById('header-root');
  if (!headerRoot) return;

  if (headerCleanup) {
    try {
      headerCleanup();
    } catch {
      /* ignore */
    }
    headerCleanup = null;
  }

  headerCleanup = renderHeader(headerRoot, {
    email: currentSession?.user?.email || '',
    isDemo: Boolean(currentSession?.demo),
    year: selectedYear,
    years: availableYears,
    onSignOut: handleSignOut,
    onChangeYear: handleChangeYear,
  });
}

function enterYearbook(session) {
  cleanupYearbook();
  currentView = 'yearbook';
  currentSession = session;

  const urlYear = readYearFromUrl();
  hasExplicitYear = urlYear !== null;
  selectedYear = urlYear ?? currentYear();
  knownYears.add(selectedYear);
  availableYears = [selectedYear];
  renderedHeroYear = selectedYear;

  app.innerHTML = `
    <div id="header-root"></div>
    <main>
      <div id="hero-root"></div>

      <section class="section calendar-section" id="year-at-a-glance" aria-labelledby="calendar-title">
        <div class="wrap">
          <div class="section-head">
            <p class="eyebrow reveal"><span class="eyebrow__dot"></span>02 — THE CALENDAR</p>
            <div class="section-head__row">
              <h2 class="section-head__title reveal" id="calendar-title" style="--d:40ms">YEAR AT A GLANCE</h2>
              <p class="section-head__desc reveal" style="--d:90ms">A whole year on one page. Colored days hold a story — open any of them to read that day’s note, or tap a month to jump straight to its chapter.</p>
            </div>
          </div>
          <div id="calendar-root"></div>
        </div>
      </section>

      <section class="section stories-section" id="daily-stories" aria-labelledby="stories-title">
        <div class="wrap">
          <div class="section-head">
            <p class="eyebrow reveal"><span class="eyebrow__dot"></span>03 — DAILY STORIES</p>
            <div class="section-head__row">
              <h2 class="section-head__title reveal" id="stories-title" style="--d:40ms">THE DAILY STORIES</h2>
              <p class="section-head__desc reveal" style="--d:90ms">A short monthly recap for every chapter of the year — open any colored day in the calendar above to read that day’s note.</p>
            </div>
          </div>
          <div id="stories-root"></div>
        </div>
      </section>

      <div id="closing-root"></div>
    </main>
    <div id="overlay-root"></div>
  `;

  renderHeaderForYear();
  renderHero(document.getElementById('hero-root'), selectedYear);
  renderCalendarLoading(document.getElementById('calendar-root'));
  renderStoriesLoading(document.getElementById('stories-root'));
  renderClosing(document.getElementById('closing-root'), selectedYear, []);
  updateDocumentTitle(selectedYear);
  observeReveals(app);

  loadYearData();
}

async function loadYearData() {
  const token = ++loadToken;
  const calendarRoot = document.getElementById('calendar-root');
  const storiesRoot = document.getElementById('stories-root');
  const closingRoot = document.getElementById('closing-root');
  if (!calendarRoot || !storiesRoot || !closingRoot) return;

  dataLoaded = false;
  storyCache.clear();
  renderCalendarLoading(calendarRoot);
  renderStoriesLoading(storiesRoot);

  try {
    const result = await fetchNotes();
    if (token !== loadToken || currentView !== 'yearbook') return;

    allNotes = normalizeNotes(result?.notes);

    if (!hasExplicitYear) {
      const yearsWithNotes = [...new Set(allNotes.map((entry) => entry.year))];
      if (yearsWithNotes.includes(currentYear())) {
        selectedYear = currentYear();
      } else if (yearsWithNotes.length) {
        selectedYear = Math.max(...yearsWithNotes);
      } else {
        selectedYear = currentYear();
      }
    }

    availableYears = computeAvailableYears(allNotes, selectedYear);
    dataLoaded = true;
    writeYearToUrl(selectedYear);
    applySelectedYear(token);
  } catch (err) {
    if (token !== loadToken || currentView !== 'yearbook') return;
    await handleLoadError(err, calendarRoot, storiesRoot, closingRoot);
  }
}

function applySelectedYear(token) {
  if (token !== loadToken || currentView !== 'yearbook') return;

  const heroRoot = document.getElementById('hero-root');
  const calendarRoot = document.getElementById('calendar-root');
  const storiesRoot = document.getElementById('stories-root');
  const closingRoot = document.getElementById('closing-root');
  if (!calendarRoot || !storiesRoot || !closingRoot) return;

  yearNotes = allNotes.filter((entry) => entry.year === selectedYear);
  yearGroups = groupNotesByMonth(yearNotes);

  renderHeaderForYear();
  updateDocumentTitle(selectedYear);

  if (heroRoot && renderedHeroYear !== selectedYear) {
    renderHero(heroRoot, selectedYear);
    renderedHeroYear = selectedYear;
    observeReveals(heroRoot);
  }

  renderCalendar(calendarRoot, selectedYear, yearNotes, {
    onSelectDate: (date) => {
      const note = yearNotes.find((entry) => entry.date === date);
      if (!note) return;
      openDayModal(document.getElementById('overlay-root'), note);
    },
  });

  renderStories(storiesRoot, yearNotes, {
    onRetryStory: (month) => loadMonthStory(selectedYear, month, token),
  });

  renderClosing(closingRoot, selectedYear, yearNotes);

  observeReveals(calendarRoot);
  observeReveals(storiesRoot);
  observeReveals(closingRoot);

  loadAllStories(token);
}

function handleChangeYear(nextYear) {
  if (!isValidYear(nextYear) || nextYear === selectedYear) return;

  if (!dataLoaded) {
    renderHeaderForYear();
    return;
  }

  const token = ++loadToken;
  hasExplicitYear = true;
  selectedYear = nextYear;
  availableYears = computeAvailableYears(allNotes, selectedYear);
  writeYearToUrl(selectedYear);

  const overlay = document.getElementById('overlay-root');
  if (overlay) closeDayModal(overlay);

  applySelectedYear(token);
}

async function handleLoadError(err, calendarRoot, storiesRoot, closingRoot) {
  const status = err?.status;

  if (status === 401) {
    try {
      await signOut();
    } catch {
      /* ignore */
    }
    showLogin({ notice: 'Your session has expired. Please sign in again.', force: true });
    return;
  }

  if (status === 403) {
    try {
      await signOut();
    } catch {
      /* ignore */
    }
    showLogin({
      notice: 'That account isn’t allowed to open this yearbook. Sign in with its owner account.',
      force: true,
    });
    return;
  }

  const message =
    status === 503
      ? 'The yearbook isn’t connected to its data source yet. Add the Google Sheets and Supabase settings in Vercel, then try again.'
      : err?.message || 'Could not load the yearbook right now.';

  renderCalendarError(calendarRoot, {
    title: 'The calendar couldn’t be loaded.',
    message,
    onRetry: loadYearData,
  });
  renderStoriesError(storiesRoot, {
    title: 'The stories couldn’t be loaded.',
    message,
    onRetry: loadYearData,
  });
  renderClosing(closingRoot, selectedYear, []);
  observeReveals(calendarRoot);
  observeReveals(storiesRoot);
  observeReveals(closingRoot);
}

function loadAllStories(token) {
  const year = selectedYear;
  const monthsWithNotes = yearGroups
    .map((group, index) => (group.length ? index + 1 : 0))
    .filter(Boolean);

  // Load stories one at a time to avoid Gemini free-tier rate/quota bursts.
  // Successful AI results are cached server-side, so later loads are cheap.
  let cursor = 0;
  const workers = Array.from(
    { length: Math.min(1, monthsWithNotes.length) },
    async () => {
      while (cursor < monthsWithNotes.length) {
        const month = monthsWithNotes[cursor];
        cursor += 1;
        if (token !== loadToken || year !== selectedYear) return;
        await loadMonthStory(year, month, token);
      }
    }
  );

  Promise.all(workers).catch(() => {});
}

async function loadMonthStory(year, month, token) {
  const storiesRoot = document.getElementById('stories-root');
  if (!storiesRoot || token !== loadToken || year !== selectedYear) return;

  const cacheKey = `${year}-${month}`;
  const cached = storyCache.get(cacheKey);
  if (cached) {
    setMonthStory(storiesRoot, month, cached);
    return;
  }

  setMonthStoryLoading(storiesRoot, month);

  try {
    const result = await fetchMonthlyStory(month, year);
    if (token !== loadToken || year !== selectedYear) return;

    if (result?.story) {
      storyCache.set(cacheKey, result.story);
      setMonthStory(storiesRoot, month, result.story);
    } else {
      setMonthStory(
        storiesRoot,
        month,
        null,
        new Error('No story was returned for this month.')
      );
    }
  } catch (err) {
    if (token !== loadToken || year !== selectedYear) return;
    setMonthStory(storiesRoot, month, null, err);
  }
}

async function init() {
  currentView = 'splash';
  renderSplash(app);

  let session = null;
  try {
    session = await getInitialSession();
  } catch {
    session = null;
  }

  handleSession(session);
  onAuthChange((nextSession) => handleSession(nextSession));
}

init();
