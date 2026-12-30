import { MONTHS, monthSlug } from '../lib/data.js';
import { esc } from '../lib/dom.js';
import { chevronDown } from '../lib/icons.js';

export function renderHeader(
  container,
  { email, isDemo, year, years = [], onSignOut, onChangeYear } = {}
) {
  const initial = (email || '?').trim().charAt(0).toUpperCase() || '?';
  const yearText = String(year ?? '');
  const badge = yearText.slice(-2) || '26';

  const sortedYears = [...new Set(years.filter(Number.isInteger))].sort((a, b) => b - a);
  if (Number.isInteger(year) && !sortedYears.includes(year)) sortedYears.unshift(year);

  const yearOptions = sortedYears
    .map(
      (option) =>
        `<option value="${option}"${option === year ? ' selected' : ''}>${option}</option>`
    )
    .join('');

  container.innerHTML = `
  <header class="site-header" id="site-header">
    <div class="wrap site-header__inner">
      <a class="brand" href="#top" aria-label="Back to top — ${esc(yearText)}, My Year, Day by Day">
        <span class="brand__badge">${esc(badge)}</span>
        <span class="brand__text">
          <strong class="brand__title">MY YEAR, DAY BY DAY</strong>
          <span class="brand__sub mono">${esc(yearText)} · PRIVATE YEARBOOK</span>
        </span>
      </a>

      <nav class="site-nav" aria-label="Primary">
        <a class="site-nav__link" href="#year-at-a-glance">Calendar</a>
        <a class="site-nav__link" href="#daily-stories">Stories</a>
        <div class="months-menu" id="months-menu">
          <button class="months-menu__trigger" type="button" aria-expanded="false" aria-controls="months-panel" aria-label="Jump to a month">
            <span class="months-menu__trigger-text">Months</span>
            ${chevronDown}
          </button>
          <div class="months-menu__panel" id="months-panel" hidden>
            <span class="months-menu__label mono">JUMP TO A MONTH</span>
            <div class="months-menu__grid">
              ${MONTHS.map(
                (month, index) => `
                <a class="months-menu__link" href="#${monthSlug(index + 1)}" style="--chip-bg:${month.bg};--chip-text:${month.text}">
                  <span class="mono">${String(index + 1).padStart(2, '0')}</span>${month.name}
                </a>`
              ).join('')}
            </div>
          </div>
        </div>
      </nav>

      <div class="site-header__actions">
        <label class="year-switcher" title="Switch yearbook year">
          <span class="sr-only">Yearbook year</span>
          <select class="year-switcher__select" id="year-select">${yearOptions}</select>
          ${chevronDown}
        </label>
        ${isDemo ? '<span class="pill pill--demo mono">DEMO</span>' : ''}
        <span class="account" title="${esc(email || '')}" aria-hidden="true">${esc(initial)}</span>
        <button class="logout-btn" id="logout-btn" type="button">Sign out</button>
      </div>
    </div>
  </header>`;

  const menu = container.querySelector('#months-menu');
  const trigger = container.querySelector('.months-menu__trigger');
  const panel = container.querySelector('#months-panel');

  const setOpen = (open) => {
    trigger.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    menu.classList.toggle('is-open', open);
  };

  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(panel.hidden);
  });

  const onDocumentClick = (event) => {
    if (!menu.contains(event.target)) setOpen(false);
  };
  const onKeyDown = (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      trigger.focus();
    }
  };
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onKeyDown);

  panel.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });

  const yearSelect = container.querySelector('#year-select');
  yearSelect?.addEventListener('change', () => {
    const next = Number(yearSelect.value);
    if (Number.isInteger(next)) onChangeYear?.(next);
  });

  const logoutButton = container.querySelector('#logout-btn');
  logoutButton.addEventListener('click', () => onSignOut?.());

  return () => {
    document.removeEventListener('click', onDocumentClick);
    document.removeEventListener('keydown', onKeyDown);
  };
}
