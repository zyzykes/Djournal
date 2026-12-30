import { MONTHS, buildYearDays } from '../lib/data.js';
import { arrowUp, asterisk, star } from '../lib/icons.js';

const YEAR_COLORS = ['#F5B4C9', '#DDF27A', '#B6E5D0', '#B9C9F5'];

export function renderClosing(root, year, notes = []) {
  const days = buildYearDays(year, notes);
  const dots = days
    .map((day) => {
      const bg = MONTHS[day.month - 1].bg;
      return `<i class="year-dot${day.hasNote ? ' year-dot--on' : ''}" style="background:${bg}"></i>`;
    })
    .join('');

  const yearMarkup =
    String(year)
      .split('')
      .map(
        (char, index) =>
          `<span style="color:${YEAR_COLORS[index % YEAR_COLORS.length]}">${char}</span>`
      )
      .join('') + '<span style="color:#F5DB80">.</span>';

  root.innerHTML = `
  <section class="closing" id="closing" aria-labelledby="closing-title">
    <span class="closing__mark closing__mark--a" aria-hidden="true">${asterisk}</span>
    <span class="closing__mark closing__mark--b" aria-hidden="true">${star}</span>
    <div class="wrap closing__inner">
      <p class="eyebrow closing__eyebrow reveal"><span class="eyebrow__dot"></span>THE LAST PAGE · 31 DECEMBER ${year}</p>
      <h2 class="closing__title reveal" id="closing-title" style="--d:60ms">THANK YOU,<br><span class="closing__year">${yearMarkup}</span></h2>
      <p class="closing__line reveal" style="--d:120ms">Every day was part of the story.</p>
      <div class="closing__dots-wrap reveal" style="--d:180ms">
        <div class="year-dots" aria-hidden="true">${dots}</div>
        <p class="closing__dots-cap mono">EACH SQUARE IS A DAY · COLORED ONES WERE WRITTEN DOWN</p>
      </div>
      <div class="closing__foot reveal" style="--d:240ms">
        <p class="closing__tagline">“Little things, ordinary days, unforgettable memories.”</p>
        <a class="btn btn--cream btn--small" href="#top">Back to the top ${arrowUp}</a>
      </div>
    </div>
  </section>`;
}
