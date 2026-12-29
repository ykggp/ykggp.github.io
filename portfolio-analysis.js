(() => {
  'use strict';

  const analysis = document.getElementById('portfolio-analysis');
  const link = document.querySelector('.analysis-menu-row');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!analysis || !link || analysis.hasAttribute('data-paused')) return;

  link.addEventListener('click', async (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reducedMotion.matches) return;
    event.preventDefault();
    const destination = link.href;
    const rect = link.getBoundingClientRect();
    const cover = document.createElement('div');
    cover.className = 'analysis-page-cover';
    cover.setAttribute('aria-hidden', 'true');
    Object.assign(cover.style, {
      position: 'fixed', zIndex: '100', pointerEvents: 'none',
      left: `${rect.left}px`, top: `${rect.top}px`,
      width: `${rect.width}px`, height: `${rect.height}px`,
      background: '#d9e1ef', borderRadius: '0'
    });
    document.body.appendChild(cover);
    try {
      await cover.animate([
        { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, opacity: .9 },
        { left: '0px', top: '0px', width: `${innerWidth}px`, height: `${innerHeight}px`, opacity: 1 }
      ], { duration: 950, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' }).finished;
    } finally {
      location.assign(destination);
    }
  });

  if (new URLSearchParams(location.search).has('analysis') && location.hash === '#portfolio') {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      window.scrollTo(0, analysis.getBoundingClientRect().top + scrollY - 56);
      history.replaceState(null, '', `${location.pathname}#portfolio`);
    }));
  }
})();
