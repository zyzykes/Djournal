import { esc } from '../lib/dom.js';

export function errorStateHTML({
  eyebrow = 'SOMETHING WENT WRONG',
  title,
  message,
  retryLabel = 'Try again',
}) {
  return `
  <div class="load-error reveal" role="alert">
    <span class="load-error__eyebrow mono">${esc(eyebrow)}</span>
    <h3 class="load-error__title">${esc(title)}</h3>
    <p class="load-error__copy">${esc(message)}</p>
    <button class="btn btn--ink btn--small" type="button" data-retry>${esc(retryLabel)}</button>
  </div>`;
}

export function renderLoadError(root, options) {
  root.innerHTML = errorStateHTML(options);
  root.querySelector('[data-retry]')?.addEventListener('click', options.onRetry);
}
