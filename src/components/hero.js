import { MONTHS, daysInYear, monthSlug } from '../lib/data.js';
import { asterisk, arrowDown, arrowRight, star } from '../lib/icons.js';

export function renderHero(container, year) {
  container.innerHTML = `
  <section class="hero" id="top">
    <div class="wrap hero__grid">
      <div class="hero__copy">
        <p class="eyebrow reveal"><span class="eyebrow__dot"></span>A PERSONAL YEARBOOK</p>
        <h1 class="hero__title reveal" style="--d:60ms">
          <span class="hero__line">MY YEAR,</span>
          <span class="hero__line">DAY <span class="hero__outline">BY</span> DAY.</span>
        </h1>
        <p class="hero__tagline reveal" style="--d:120ms">“Little things, ordinary days, <span class="hero__mark">unforgettable memories.</span>”</p>
        <div class="hero__actions reveal" style="--d:180ms">
          <a class="btn btn--ink" href="#year-at-a-glance">Start exploring ${arrowDown}</a>
          <a class="btn btn--text" href="#daily-stories">Read the stories ${arrowRight}</a>
        </div>
        <p class="hero__meta mono reveal" style="--d:240ms">${daysInYear(year)} DAYS · ONE PAGE AT A TIME</p>
      </div>

      <div class="hero__art reveal" style="--d:120ms" aria-hidden="true">
        <div class="art-arch"></div>
        <div class="art-stripes"></div>
        <div class="art-card">
          <div class="art-card__top mono"><span>THE YEAR</span><span>★</span></div>
          <strong class="art-card__year">${year}</strong>
          <div class="art-card__bottom mono"><span>DAY BY DAY</span><span>ONE DAY AT A TIME</span></div>
        </div>
        <div class="art-circle">${asterisk}</div>
        <div class="art-pill">little things</div>
        <div class="art-tag">${star}<span class="mono">ONE DAY AT A TIME</span></div>
      </div>
    </div>

    <nav class="month-ribbon" aria-label="Jump to a month">
      ${MONTHS.map(
        (month, index) => `
        <a href="#${monthSlug(index + 1)}" style="--ribbon-bg:${month.bg};--ribbon-text:${month.text}" aria-label="Jump to ${month.name}">
          <span class="mono">${month.short}</span>
        </a>`
      ).join('')}
    </nav>
  </section>`;
}
