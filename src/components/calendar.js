import { buildCalendar, calendarCellId, monthSlug } from '../lib/data.js';
import { arrowUpRight } from '../lib/icons.js';
import { renderLoadError } from './states.js';

export function renderCalendarLoading(root) {
  root.innerHTML = `
  <div class="cal-grid" aria-hidden="true">
    ${Array.from({ length: 12 })
      .map(
        () => `
      <div class="cal-card cal-card--skeleton">
        <span class="skeleton skeleton--title"></span>
        <div class="skeleton skeleton--cal"></div>
      </div>`
      )
      .join('')}
  </div>
  <p class="sr-only" role="status">Loading the calendar…</p>`;
}

export function renderCalendarError(root, { title, message, onRetry }) {
  renderLoadError(root, { eyebrow: 'YEAR AT A GLANCE', title, message, onRetry });
}

function monthCard(month) {
  return `
  <article class="cal-card" id="${calendarCellId(month.month)}" style="--m-bg:${month.bg};--m-text:${month.text}">
    <header class="cal-card__head">
      <a class="cal-card__month" href="#${monthSlug(month.month)}" title="Jump to ${month.name} in the stories">
        <span>${month.name}</span>
        ${arrowUpRight}
      </a>
      <span class="cal-card__count mono">${month.noteCount ? `${month.noteCount} ${month.noteCount === 1 ? 'NOTE' : 'NOTES'}` : 'EMPTY'}</span>
    </header>
    <div class="cal-weekdays mono" aria-hidden="true">
      <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
    </div>
    <div class="cal-days">
      ${month.cells
        .map((cell) => {
          if (!cell) return '<span class="cal-day cal-day--pad" aria-hidden="true"></span>';
          if (!cell.hasNote) {
            return `<span class="cal-day cal-day--empty" aria-label="${month.name} ${cell.day} — no note yet">${cell.day}</span>`;
          }
          return `<button class="cal-day cal-day--active" type="button" data-date="${cell.date}" aria-label="${month.name} ${cell.day} — has a note. Open it." title="${month.name} ${cell.day} · read the note">${cell.day}</button>`;
        })
        .join('')}
    </div>
  </article>`;
}

export function renderCalendar(root, year, notes, { onSelectDate } = {}) {
  const months = buildCalendar(year, notes);
  const dayLabel = notes.length === 1 ? '1 DAY WRITTEN' : `${notes.length} DAYS WRITTEN`;

  root.innerHTML = `
  <div class="cal-toolbar reveal">
    <div class="legend mono">
      <span class="legend__item"><i class="legend__swatch"></i>COLORED DAY = HAS A NOTE</span>
      <span class="legend__item"><i class="legend__swatch legend__swatch--empty"></i>NO NOTE YET</span>
    </div>
    <span class="cal-toolbar__hint mono">${notes.length ? dayLabel : 'THE YEAR IS STILL BLANK'}</span>
  </div>
  <div class="cal-grid">
    ${months.map(monthCard).join('')}
  </div>`;

  root.querySelector('.cal-grid')?.addEventListener('click', (event) => {
    const button = event.target.closest('button.cal-day--active');
    if (!button) return;
    onSelectDate?.(button.dataset.date);
  });
}
