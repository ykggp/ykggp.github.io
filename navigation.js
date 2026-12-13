(() => {
  'use strict';
  const links = [...document.querySelectorAll('.nav-link')];
  const content = document.getElementById('content');
  const portfolioContent = document.getElementById('portfolio-content');
  const portfolioAnalysis = document.getElementById('portfolio-analysis');
  const designContent = document.getElementById('design-content');
  const titles = { home: '首页', portfolio: '游戏专栏', design: '作品集', about: 'About' };
  function selectPage() {
    const hash = location.hash.slice(1);
    const page = Object.hasOwn(titles, hash) ? hash : 'home';
    document.body.dataset.page = page;
    content.hidden = page !== 'home';
    portfolioContent.hidden = page !== 'portfolio';
    portfolioAnalysis.hidden = page !== 'portfolio' || portfolioAnalysis.hasAttribute('data-paused');
    designContent.hidden = page !== 'design';
    document.title = `${titles[page]} · 个人网页`;
    for (const link of links) {
      if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    window.dispatchEvent(new CustomEvent('sitepagechange', { detail: { page } }));
  }
  window.addEventListener('hashchange', selectPage);
  selectPage();
})();
