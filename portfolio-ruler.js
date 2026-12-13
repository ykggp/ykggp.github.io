(() => {
  'use strict';
  const portfolio = document.getElementById('portfolio-content');
  const analysis = document.getElementById('portfolio-analysis');
  if (analysis.hasAttribute('data-paused')) {
    document.querySelector('.portfolio-ruler').hidden = true;
    window.addEventListener('sitepagechange', () => window.scrollTo(0, 0));
    return;
  }
  const buttons = [...document.querySelectorAll('.portfolio-ruler .ruler-major')];
  const marker = document.querySelector('.portfolio-ruler .ruler-progress');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let queued = false;

  function updateCurrent() {
    queued = false;
    if (portfolio.hidden) {
      delete document.body.dataset.portfolioHeader;
      delete document.body.dataset.portfolioRuler;
      return;
    }
    const analysisTop = analysis.getBoundingClientRect().top;
    const wave = window.getPortfolioWaveState();
    document.body.dataset.portfolioHeader = wave.leftSnowY <= 56 ? 'analysis' : 'demo';
    document.body.dataset.portfolioRuler = wave.rightSnowY <= innerHeight * .5 ? 'analysis' : 'demo';
    const current = analysisTop <= innerHeight * .45 ? 'portfolio-analysis' : 'portfolio-content';
    const end = Math.max(1, analysisTop + scrollY - 56);
    const progress = Math.max(0, Math.min(1, scrollY / end));
    const from = buttons[0].offsetTop + buttons[0].offsetHeight / 2;
    const to = buttons[1].offsetTop + buttons[1].offsetHeight / 2;
    marker.style.top = `${from + (to - from) * progress}px`;
    buttons.forEach(button => {
      if (button.dataset.scrollTarget === current) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    const target = button.dataset.scrollTarget === 'portfolio-analysis' ? analysis : portfolio;
    const top = target.getBoundingClientRect().top + scrollY - (target === analysis ? 56 : 0);
    window.scrollTo({ top, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }));

  window.addEventListener('scroll', () => {
    if (queued || portfolio.hidden) return;
    queued = true;
    requestAnimationFrame(updateCurrent);
  }, { passive: true });
  window.addEventListener('resize', updateCurrent);
  window.addEventListener('sitepagechange', event => {
    if (event.detail.page !== 'portfolio') window.scrollTo(0, 0);
    updateCurrent();
  });
  updateCurrent();
})();
