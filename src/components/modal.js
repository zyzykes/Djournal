import { MONTHS, formatDateLong, formatWeekdayLong } from '../lib/data.js';
import { esc, pad2 } from '../lib/dom.js';
import { asterisk, close } from '../lib/icons.js';

let lastFocused = null;
let keyHandler = null;

export function openDayModal(root, note) {
  const monthInfo = MONTHS[note.month - 1];
  const title = note.title || '';
  const titleId = 'day-modal-title';

  root.innerHTML = `
  <div class="modal-backdrop" data-modal-backdrop>
    <div class="day-modal" role="dialog" aria-modal="true" aria-labelledby="${titleId}" style="--m-bg:${monthInfo.bg};--m-text:${monthInfo.text}">
      <div class="day-modal__band">
        <span class="mono day-modal__weekday">${formatWeekdayLong(note.date)}</span>
        <span class="day-modal__day">${pad2(note.day)}</span>
        <div class="day-modal__month">
          <strong>${monthInfo.name}</strong>
          <span class="mono">${note.year}</span>
        </div>
        <button class="icon-btn day-modal__close" type="button" aria-label="Close" data-modal-close>${close}</button>
        <span class="day-modal__deco" aria-hidden="true">${asterisk}</span>
      </div>
      <div class="day-modal__body">
        <span class="mono day-modal__label">${title ? 'DAILY NOTE · TITLE' : 'DAILY NOTE'}</span>
        <h3 id="${titleId}" class="day-modal__title">${title ? esc(title) : esc(formatDateLong(note.date))}</h3>
        <p class="day-modal__text">${esc(note.note)}</p>
        <div class="day-modal__actions">
          <button class="btn btn--ink btn--small" type="button" data-modal-close>Close</button>
        </div>
      </div>
    </div>
  </div>`;

  lastFocused = document.activeElement;
  document.body.classList.add('modal-open');

  const backdrop = root.querySelector('[data-modal-backdrop]');
  const dialog = root.querySelector('.day-modal');

  backdrop.addEventListener('click', (event) => {
    if (
      event.target === backdrop ||
      event.target.closest('[data-modal-close]')
    ) {
      closeDayModal(root);
    }
  });

  keyHandler = (event) => {
    if (event.key === 'Escape') {
      closeDayModal(root);
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = [
      ...dialog.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      ),
    ].filter((element) => !element.disabled && element.offsetParent !== null);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  document.addEventListener('keydown', keyHandler);

  requestAnimationFrame(() => root.querySelector('[data-modal-close]')?.focus());
}

export function closeDayModal(root) {
  if (keyHandler) {
    document.removeEventListener('keydown', keyHandler);
    keyHandler = null;
  }
  document.body.classList.remove('modal-open');
  if (root) root.innerHTML = '';
  if (lastFocused && document.contains(lastFocused)) {
    lastFocused.focus({ preventScroll: true });
  }
  lastFocused = null;
}
