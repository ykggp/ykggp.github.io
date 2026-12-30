(() => {
  'use strict';

  const page = document.getElementById('design-content');
  const grid = page?.querySelector('.design-grid');
  const detail = page?.querySelector('.design-detail:not(.social-detail):not(.ai-detail)');
  const back = detail?.querySelector('.design-back');
  const socialDetail = page?.querySelector('.social-detail');
  const socialBack = socialDetail?.querySelector('.social-back');
  const aiDetail = page?.querySelector('.ai-detail');
  const aiBack = aiDetail?.querySelector('.ai-back');
  let activeDetail = detail;
  const number = page?.querySelector('.design-detail-number');
  const title = page?.querySelector('#design-detail-title');
  const detailMoon = page?.querySelector('#moon-phases-detail');
  const detailResearch = page?.querySelector('#research-desk-detail');
  const researchLink = page?.querySelector('#research-desk-link');
  const fish = page?.querySelector('[data-fish-src]');
  const triggers = [...(page?.querySelectorAll('.design-trigger') || [])];
  if (!page || !grid || !detail || !back || !number || !title || !triggers.length) return;

  const items = {
    '01': 'vibe coding工具',
    '02': '视觉设计——海报、前端设计',
    '03': '自媒体运营拆解',
    '04': 'AI小红书图文'
  };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  let state = 'idle';
  let activeTrigger = null;
  let sequence = 0;

  function reset() {
    fish?.removeAttribute('src');
    sequence++;
    state = 'idle';
    page.classList.remove('is-opening', 'is-open', 'is-closing');
    for (const panel of [detail, socialDetail, aiDetail]) {
      panel.classList.remove('is-visible');
      panel.hidden = true;
      panel.inert = true;
    }
    grid.inert = false;
    document.body.classList.remove('design-detail-active');
  }

  async function open(trigger) {
    if (state !== 'idle' || document.body.dataset.page !== 'design') return;
    const item = trigger.dataset.designItem;
    if (!Object.hasOwn(items, item)) return;

    activeDetail = item === '03' ? socialDetail : item === '04' ? aiDetail : detail;
    window.dispatchEvent(new CustomEvent('siteprojectopen', {detail: {item}}));
    detail.dataset.item = item;
    detail.querySelector('.visual-collections').hidden = item !== '02';
    const run = ++sequence;
    state = 'opening';
    activeTrigger = trigger;
    number.textContent = item;
    title.textContent = items[item];
    if (detailMoon) detailMoon.hidden = item !== '02';
    if (detailResearch) detailResearch.hidden = item !== '01';
    if (researchLink) researchLink.hidden = item !== '01';
    grid.inert = true;
    document.body.classList.add('design-detail-active');

    if (!reducedMotion.matches) {
      page.classList.add('is-opening');
      await wait(2050);
      if (run !== sequence) return;
    }

    activeDetail.hidden = false;
    activeDetail.inert = false;
    if (item === '02' && fish) fish.src = fish.dataset.fishSrc;
    requestAnimationFrame(() => {
      if (run === sequence) activeDetail.classList.add('is-visible');
    });

    if (!reducedMotion.matches) {
      await wait(900);
      if (run !== sequence) return;
    } else {
      activeDetail.classList.add('is-visible');
    }

    page.classList.remove('is-opening');
    page.classList.add('is-open');
    state = 'open';
    activeDetail.querySelector('.design-back').focus({ preventScroll: true });
    activeDetail.scrollTop = 0;
  }

  async function close() {
    if (state !== 'open') return;
    fish?.removeAttribute('src');
    const run = ++sequence;
    state = 'closing';
    activeDetail.classList.remove('is-visible');
    page.classList.remove('is-open');

    if (!reducedMotion.matches) {
      page.classList.add('is-closing');
      await wait(700);
      if (run !== sequence) return;
    }

    activeDetail.hidden = true;
    activeDetail.inert = true;

    if (!reducedMotion.matches) {
      await wait(1650);
      if (run !== sequence) return;
    }

    page.classList.remove('is-closing');
    grid.inert = false;
    document.body.classList.remove('design-detail-active');
    state = 'idle';
    activeTrigger?.focus({ preventScroll: true });
  }

  triggers.forEach(trigger => trigger.addEventListener('click', () => open(trigger)));
  back.addEventListener('click', close);
  socialBack.addEventListener('click', close);
  aiBack.addEventListener('click', close);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && state === 'open') close();
  });
  window.addEventListener('sitepagechange', event => {
    if (event.detail.page !== 'design') reset();
  });
})();
