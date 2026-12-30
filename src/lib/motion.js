let observer = null;

function showAll(elements) {
  elements.forEach((element) => element.classList.add('is-visible'));
}

export function observeReveals(root = document) {
  const elements = [...root.querySelectorAll('.reveal:not(.is-visible)')];
  if (!elements.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    showAll(elements);
    return;
  }

  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
  }

  elements.forEach((element) => observer.observe(element));
}
