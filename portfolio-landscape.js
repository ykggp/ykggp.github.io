(() => {
  'use strict';
  const page = document.getElementById('portfolio-content');
  const showcase = page.querySelector('.demo-showcase');
  const analysisPaused = document.getElementById('portfolio-analysis').hasAttribute('data-paused');
  const canvas = document.getElementById('portfolio-landscape');
  const ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, horizon = 0, waveDepth = 0, bandStep = 0;
  let queued = false;
  function waveState() {
    const distance = Math.max(1, height * .72);
    const position = Math.max(0, Math.min(1, (scrollY - height * .06) / distance));
    const progress = position * position * (3 - 2 * position);
    const rise = reducedMotion.matches || analysisPaused ? 0 : progress * height * .60;
    const boundaryY = page.getBoundingClientRect().top + horizon - rise;
    return {
      rise,
      rightSnowY: boundaryY + bandStep * 3,
      leftSnowY: boundaryY + waveDepth + bandStep * 3,
    };
  }
  window.getPortfolioWaveState = waveState;
  function snowBand(offset, color, rise) {
    const peak = horizon + offset - rise;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, peak + waveDepth);
    ctx.bezierCurveTo(width * .07, peak + waveDepth * .90,
      width * .11, peak + waveDepth * .80, width * .18, peak + waveDepth * .80);
    ctx.bezierCurveTo(width * .25, peak + waveDepth * .80,
      width * .29, peak + waveDepth * .94, width * .37, peak + waveDepth * .94);
    ctx.bezierCurveTo(width * .50, peak + waveDepth * .94,
      width * .58, peak + waveDepth * .77, width * .65, peak + waveDepth * .55);
    ctx.bezierCurveTo(width * .75, peak + waveDepth * .24,
      width * .89, peak + waveDepth * .10, width, peak);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  }
  function draw() {
    if (!width) return;
    const { rise } = waveState();
    ctx.clearRect(0, 0, width, height);
    // Broad, untextured snow planes replace photographic grain.
    snowBand(0, '#365787', rise);
    snowBand(bandStep, '#6888b5', rise);
    snowBand(bandStep * 2, '#b5c9e3', rise);
    snowBand(bandStep * 3, '#f4f6fa', rise);
  }
  function resize() {
    if (page.hidden) return;
    const bounds = page.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    // Position the contour 20px above the bottom-sixth baseline.
    horizon = height * 5 / 6 - 20;
    if (analysisPaused) horizon = Math.max(horizon, showcase.getBoundingClientRect().bottom - bounds.top + 32);
    waveDepth = height * .09;
    bandStep = Math.min(8, height * .009);
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }
  function sync() {
    if (page.hidden || document.hidden) return;
    resize();
  }
  function requestDraw() {
    if (queued || page.hidden || document.hidden) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!page.hidden && !document.hidden) draw();
    });
  }
  new ResizeObserver(resize).observe(page);
  window.addEventListener('sitepagechange', sync);
  window.addEventListener('scroll', requestDraw, { passive: true });
  document.addEventListener('visibilitychange', sync);
  reducedMotion.addEventListener('change', requestDraw);
  window.addEventListener('resize', resize);
  sync();
})();
