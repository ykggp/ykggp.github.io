(() => {
  const button = document.getElementById('entry-button');
  const status = document.getElementById('entry-status');
  const screen = document.getElementById('entry-screen');
  const waveLayers = [
    { path: document.getElementById('entry-wave-black'), delay: 132, centerDelay: 50, phase: 1.8 },
    { path: document.getElementById('entry-wave-blue'), delay: 66, centerDelay: 25, phase: 0.9 },
    { path: document.getElementById('entry-wave-white'), delay: 0, centerDelay: 0, phase: 0 },
  ];
  const gatedContent = document.querySelectorAll('.site-header, #content, #design-content, #portfolio-content, #portfolio-analysis');
  let ready = window.homeBackgroundReady === true;
  let failed = window.homeBackgroundFailed === true;
  let requested = false;
  let entered = false;
  let revealing = false;

  function finishEnter() {
    if (entered) return;
    entered = true;
    document.body.classList.remove('entry-open');
    document.body.classList.add('entered');
    for (const element of gatedContent) element.inert = false;
    status.textContent = '';
    screen.hidden = true;
  }

  function drawWave(layer, elapsed, duration) {
    const points = [];
    for (let x = 100; x >= 0; x -= 1.25) {
      // Nearby points advance at slightly different times, stretching the edge
      // into rounded lobes before they catch up with the rest of the sheet.
      const pointDelay = 39 * (0.5 + 0.5 * Math.sin(x * 0.075 + layer.phase))
        + 18 * (0.5 + 0.5 * Math.sin(x * 0.19 - layer.phase));
      const centerSpread = Math.sin(Math.PI * x / 100) ** 2;
      const t = Math.max(0, Math.min(1,
        (elapsed - layer.delay - layer.centerDelay * centerSpread - pointDelay) / duration));
      const eased = (1 - Math.cos(Math.PI * t)) / 2;
      const wobble = 4.8 * Math.sin(Math.PI * t) * Math.sin(x * 0.105 + t * 2.2 + layer.phase);
      const y = 100 * (1 - eased) + wobble;
      points.push(`L${x.toFixed(1)} ${y.toFixed(2)}`);
    }
    layer.path.setAttribute('d', `M0 0 H100 ${points.join(' ')} Z`);
  }

  function enter() {
    if (entered || revealing) return;
    if (document.body.dataset.page !== 'home' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishEnter();
      return;
    }
    revealing = true;
    screen.classList.add('is-revealing');
    button.disabled = true;
    const duration = 600;
    const start = performance.now();
    function animate(now) {
      const elapsed = now - start;
      for (const layer of waveLayers) drawWave(layer, elapsed, duration);
      if (elapsed < duration + 245) requestAnimationFrame(animate);
      else finishEnter();
    }
    requestAnimationFrame(animate);
  }

  button.addEventListener('click', () => {
    if (failed || ready || document.body.dataset.page !== 'home') {
      enter();
      return;
    }
    requested = true;
    status.textContent = '正在准备雪景…';
  });

  window.addEventListener('homebackgroundready', () => {
    ready = true;
    if (requested) enter();
  });
  window.addEventListener('homebackgrounderror', () => {
    failed = true;
    status.textContent = '背景加载失败，点击 Enter 继续';
    requested = false;
  });
  window.addEventListener('sitepagechange', event => {
    if (event.detail.page !== 'home') enter();
  });
  if (document.body.dataset.page !== 'home') enter();
})();
