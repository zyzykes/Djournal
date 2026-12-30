import {
  MONTHS,
  formatDateShort,
  groupNotesByMonth,
  isValidIso,
  monthSlug,
} from '../lib/data.js';
import { esc, pad2 } from '../lib/dom.js';
import { asterisk, chevronDown } from '../lib/icons.js';
import { renderLoadError } from './states.js';

export function renderStoriesLoading(root) {
  root.innerHTML = `
  <div class="story-skeleton" aria-hidden="true">
    <div class="month-divider month-divider--skeleton"></div>
    <div class="month-body">
      <div class="monthly-story monthly-story--loading">
        <div class="skeleton skeleton--title-lg"></div>
        <div class="skeleton skeleton--text"></div>
        <div class="skeleton skeleton--text skeleton--mid"></div>
      </div>
    </div>
  </div>
  <p class="sr-only" role="status">Loading the daily stories…</p>`;
}

export function renderStoriesError(root, { title, message, onRetry }) {
  renderLoadError(root, { eyebrow: 'DAILY STORIES', title, message, onRetry });
}

function monthStorySkeleton(monthInfo) {
  return `
  <article class="monthly-story monthly-story--loading" aria-busy="true" aria-label="Composing the ${monthInfo.name} monthly story">
    <div class="monthly-story__head">
      <span class="tag mono">${monthInfo.name.toUpperCase()} · MONTHLY STORY</span>
      <span class="skeleton skeleton--short"></span>
    </div>
    <div class="skeleton skeleton--title-lg"></div>
    <div class="skeleton skeleton--text"></div>
    <div class="skeleton skeleton--text"></div>
    <div class="skeleton skeleton--text skeleton--mid"></div>
  </article>`;
}

function monthStoryHTML(month, monthInfo, story, noteCount) {
  const moments = Array.isArray(story.memorableMoments)
    ? story.memorableMoments.filter((item) => typeof item === 'string' && item.trim())
    : [];
  const themes = Array.isArray(story.recurringThemes)
    ? story.recurringThemes.filter((item) => typeof item === 'string' && item.trim())
    : [];

  const rawHighlight =
    story.highlight && typeof story.highlight === 'object' ? story.highlight : null;
  const highlightText = rawHighlight?.text ? String(rawHighlight.text) : '';
  const highlightDate = rawHighlight && isValidIso(rawHighlight.date) ? rawHighlight.date : '';
  const highlightLabel = highlightDate
    ? `HIGHLIGHT · ${formatDateShort(highlightDate)}`
    : 'HIGHLIGHT';

  const hasDetails = moments.length > 0 || themes.length > 0 || Boolean(highlightText);
  const toggleId = `story-toggle-${month}`;
  const panelId = `story-panel-${month}`;

  const details = `
    ${
      moments.length || themes.length
        ? `
    <div class="monthly-story__cols">
      ${
        moments.length
          ? `
      <div class="monthly-story__col">
        <h4 class="monthly-story__label mono">MEMORABLE MOMENTS</h4>
        <ul class="moment-list">${moments.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
      </div>`
          : ''
      }
      ${
        themes.length
          ? `
      <div class="monthly-story__col">
        <h4 class="monthly-story__label mono">RECURRING THEMES</h4>
        <div class="theme-pills">${themes.map((theme) => `<span class="theme-pill">${esc(theme)}</span>`).join('')}</div>
      </div>`
          : ''
      }
    </div>`
        : ''
    }
    ${
      highlightText
        ? `
    <blockquote class="monthly-story__highlight">
      <span class="monthly-story__highlight-label mono">${highlightLabel}</span>
      <p>“${esc(highlightText)}”</p>
    </blockquote>`
        : ''
    }`;

  return `
  <article class="monthly-story">
    <span class="monthly-story__deco" aria-hidden="true">${asterisk}</span>
    <div class="monthly-story__head">
      <span class="tag mono">${monthInfo.name.toUpperCase()} · MONTHLY STORY</span>
      <span class="monthly-story__count mono">BUILT FROM ${noteCount} ${noteCount === 1 ? 'NOTE' : 'NOTES'}</span>
    </div>
    <h3 class="monthly-story__title">${esc(story.title || monthInfo.name)}</h3>
    <p class="monthly-story__narrative">${esc(story.narrative || '')}</p>
    ${
      hasDetails
        ? `
    <div class="story-accordion">
      <button class="story-toggle" type="button" id="${toggleId}"
        aria-expanded="false" aria-controls="${panelId}" data-story-toggle>
        <span class="story-toggle__label">
          <span class="story-toggle__show">Memorable moments &amp; highlight</span>
          <span class="story-toggle__hide">Hide details</span>
        </span>
        <span class="story-toggle__chevron" aria-hidden="true">${chevronDown}</span>
      </button>
      <div class="story-panel" id="${panelId}" role="region" aria-labelledby="${toggleId}">
        <div class="story-panel__clip" inert>
          <div class="story-panel__inner">${details}
          </div>
        </div>
      </div>
    </div>`
        : ''
    }
  </article>`;
}

function monthSection(monthInfo, month, notes) {
  const countLabel = notes.length
    ? `${notes.length} ${notes.length === 1 ? 'ENTRY' : 'ENTRIES'}`
    : 'EMPTY PAGE';

  return `
  <section class="month-section${notes.length ? '' : ' month-section--empty'}" id="${monthSlug(month)}" data-month="${month}" style="--m-bg:${monthInfo.bg};--m-text:${monthInfo.text}">
    <div class="month-divider reveal">
      <span class="month-divider__ghost" aria-hidden="true">${pad2(month)}</span>
      <div class="month-divider__top mono">
        <span>MONTH ${pad2(month)} / 12</span>
        <span>${countLabel}</span>
      </div>
      <div class="month-divider__main">
        <span class="month-divider__num mono" aria-hidden="true">${pad2(month)}</span>
        <h2 class="month-divider__name">${monthInfo.name}</h2>
        <span class="month-divider__shape" aria-hidden="true">${asterisk}</span>
      </div>
    </div>
    ${
      notes.length
        ? `
    <div class="month-body">
      <div class="monthly-story-slot" data-story-slot="${month}" data-note-count="${notes.length}">
        ${monthStorySkeleton(monthInfo)}
      </div>
    </div>`
        : `
    <div class="month-empty reveal">
      <span class="mono">NO ENTRIES YET</span>
      <p>${monthInfo.name} hasn’t been written yet. Add a row to the Google Sheet and this month’s recap will appear here — individual notes open from the calendar.</p>
    </div>`
    }
  </section>`;
}

export function renderStories(root, notes, { onRetryStory } = {}) {
  if (!notes.length) {
    root.innerHTML = `
    <div class="stories-empty reveal">
      <span class="mono stories-empty__eyebrow">NO PAGES YET</span>
      <h3 class="stories-empty__title">The year is still blank.</h3>
      <p class="stories-empty__copy">Add your first row to the private Google Sheet — a date and a short note. A monthly recap will appear here, and the note itself opens when you click its colored day in the calendar.</p>
    </div>`;
    root.onclick = null;
    return;
  }

  const groups = groupNotesByMonth(notes);
  root.innerHTML = MONTHS.map((monthInfo, index) =>
    monthSection(monthInfo, index + 1, groups[index])
  ).join('');

  root.onclick = (event) => {
    const toggle = event.target.closest('[data-story-toggle]');
    if (toggle) {
      const next = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(next));
      const card = toggle.closest('.monthly-story');
      card?.classList.toggle('is-open', next);
      const clip = card?.querySelector('.story-panel__clip');
      if (clip) {
        if (next) clip.removeAttribute('inert');
        else clip.setAttribute('inert', '');
      }
      return;
    }

    const retry = event.target.closest('[data-story-retry]');
    if (!retry) return;
    onRetryStory?.(Number(retry.dataset.storyRetry));
  };
}

export function setMonthStoryLoading(root, month) {
  const slot = root.querySelector(`[data-story-slot="${month}"]`);
  if (!slot) return;
  slot.innerHTML = monthStorySkeleton(MONTHS[month - 1]);
}

export function setMonthStory(root, month, story, error = null) {
  const slot = root.querySelector(`[data-story-slot="${month}"]`);
  if (!slot) return;

  const monthInfo = MONTHS[month - 1];
  const noteCount = Number(slot.dataset.noteCount || 0);

  if (error || !story) {
    slot.innerHTML = `
    <article class="monthly-story monthly-story--error">
      <div class="monthly-story__head">
        <span class="tag mono">${monthInfo.name.toUpperCase()} · MONTHLY STORY</span>
      </div>
      <p class="monthly-story__error-title">The ${monthInfo.name} story isn’t ready.</p>
      <p class="monthly-story__error-copy">${esc(error?.message || 'No recap was returned for this month.')}</p>
      <button class="btn btn--small btn--month" type="button" data-story-retry="${month}">Try again</button>
    </article>`;
    return;
  }

  slot.innerHTML = monthStoryHTML(month, monthInfo, story, noteCount);
}
