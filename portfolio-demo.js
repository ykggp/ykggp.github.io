(() => {
  'use strict';
  const gallery = document.querySelector('.game-gallery');
  if (!gallery) return;
  gallery.innerHTML = `
    <div class="game-stage">
      <button class="game-open" type="button" aria-label="放大游戏画面"></button>
      <button class="game-arrow game-prev" type="button" aria-label="上一张">‹</button>
      <button class="game-arrow game-next" type="button" aria-label="下一张">›</button>
    </div>
    <div class="game-tools">

      <div class="game-pages" aria-label="选择图片"></div>


    </div>
    <div class="game-status" role="status"></div>`;
  const get = selector => gallery.querySelector(selector);
  const open = get('.game-open'), pages = get('.game-pages');

  const origin = gallery.parentNode;
  const dialog = document.createElement('dialog');
  dialog.className = 'game-preview';
  dialog.setAttribute('aria-label', '游戏大图预览');
  dialog.innerHTML = '<button class="game-close" type="button" aria-label="关闭预览">×</button>';
  document.body.append(dialog);

  const names = ['arachne-reference', 'gameplay-1', 'gameplay-2', 'gameplay-3'];
  const images = names.map(name => './assets/' + name + '-preview.webp');
  let warmed = false;
  function warmGallery() {
    if (warmed || document.body.dataset.page !== 'portfolio') return;
    warmed = true;
    for (const src of images.slice(1)) {
      const preview = new Image();
      preview.fetchPriority = 'low';
      preview.src = src;
    }
  }
  window.addEventListener('sitepagechange', warmGallery);
  const bundledCount = images.length;

  const keys = Array(bundledCount).fill(null);
  let current = 0;
  let request = 0;
  async function show(index, direction = Math.sign(index - current)) {
    const ticket = ++request;
    current = (index + images.length) % images.length;

    const slide = document.createElement('span');
    slide.className = 'game-slide';
    const img = new Image();
    img.alt = '视觉小说节奏小游戏 ' + (current + 1) + ' / ' + images.length;
    img.src = images[current];
    try {
      await img.decode();
    } catch {
      if (ticket !== request || current >= bundledCount) return;
      img.src = './assets/' + names[current] + '.png';
      try { await img.decode(); } catch { return; }
    }
    if (ticket !== request) return;
    warmGallery();
    if (current === 0) {
      // Frame only the artwork within the supplied 748 × 498 screenshot.
      const art = document.createElement('span');
      art.className = 'game-art';
      art.append(img);
      slide.append(art);
    } else slide.append(img);
    const old = open.lastElementChild;
    open.replaceChildren(slide);
    if (dialog.open) loadDetail();
    if (old && direction && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      open.prepend(old);
      const timing = {duration: 600, easing: 'cubic-bezier(.22,.65,.32,1)'};
      const offset = n => 'translateX(' + n * direction * 15 + '%)';
      old.animate([{opacity: 1}, {opacity: 0, transform: offset(-1)}], timing).onfinish = () => old.remove();
      slide.animate([{opacity: 0, transform: offset(1)}, {opacity: 1, transform: offset(0)}], timing);
    }
    [...pages.children].forEach((button, i) => {
      if (i === current) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }
  function update() {
    while (pages.childElementCount > images.length) pages.lastElementChild.remove();
    for (const button of gallery.querySelectorAll('.game-arrow')) button.hidden = images.length < 2;
    while (pages.childElementCount < images.length) {
      const i = pages.childElementCount;
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', '第 ' + (i + 1) + ' 张');
      button.onclick = () => show(i);
      pages.append(button);
    }
    show(current, 0);
  }
  function step(delta) {
    if (images.length > 1) show(current + delta, delta);
  }
  get('.game-prev').onclick = () => step(-1);
  get('.game-next').onclick = () => step(1);
  gallery.addEventListener('keydown', event => {
    if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let start, swiped = false;
  open.onpointerdown = event => {
    swiped = false;
    start = event.clientX;
    open.setPointerCapture(event.pointerId);
  };
  open.onpointerup = event => {
    const distance = event.clientX - start;
    swiped = Math.abs(distance) > 40;
    if (swiped) step(distance < 0 ? 1 : -1);
  };
  async function loadDetail() {
    if (!current || current >= bundledCount) return;
    const ticket = request;
    const preview = open.lastElementChild?.querySelector('img');
    if (!preview) return;
    const detail = new Image();
    detail.alt = preview.alt;
    detail.src = './assets/' + names[current] + '-full.webp';
    try { await detail.decode(); } catch { return; }
    if (dialog.open && ticket === request) preview.replaceWith(detail);
  }
  open.onclick = event => {
    if (event.detail && swiped) return;
    if (dialog.open) return dialog.close();
    dialog.prepend(gallery);
    open.setAttribute('aria-label', '退出大图预览');
    dialog.showModal();
    loadDetail();
    open.focus({preventScroll:true});
  };
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclose = () => {
    origin.prepend(gallery);
    open.setAttribute('aria-label', '放大游戏画面');
    open.focus({preventScroll:true});
  };
  window.addEventListener('sitepagechange', () => dialog.close());

  update();
})();