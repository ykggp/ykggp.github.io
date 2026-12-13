// Smooth moon silhouettes circulating along a continuous infinity path.
(() => {
  const hosts = ['moon-phases', 'moon-phases-detail']
    .map(id => document.getElementById(id)).filter(Boolean);
  if (!hosts.length) return;
  const fullTurn = Math.PI * 2;
  const tilt = -fullTurn * .03;
  // Separate the nearly straight bright branch from the curved return.
  // Vertical tangents at the far ends make round caps rather than points.
  const segments = [
    [[0, 0], [375, 0], [456, 26], [456, -30]],
    [[456, -30], [456, -102], [350, -100], [0, 0]],
    [[0, 0], [-350, 100], [-456, 102], [-456, 30]],
    [[-456, 30], [-456, -26], [-375, 0], [0, 0]]
  ];
  const pathPoint = t => {
    const progress = Math.max(0, Math.min(4, t / fullTurn * 4));
    const index = Math.min(3, Math.floor(progress));
    const u = progress - index, v = 1 - u;
    const [a, b, c, d] = segments[index];
    const x = v ** 3 * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u ** 3 * d[0];
    const y = v ** 3 * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u ** 3 * d[1];
    return { x: x * Math.cos(tilt) - y * Math.sin(tilt),
      y: x * Math.sin(tilt) + y * Math.cos(tilt) };
  };

  // Modestly denser spacing at the rounded tips, airier along the center.
  const samples = [{ ...pathPoint(0), t: 0, distance: 0 }];
  for (let i = 1; i <= 2400; i++) {
    const t = i / 2400 * fullTurn;
    const point = pathPoint(t);
    const previous = samples[i - 1];
    const alongAxis = point.x * Math.cos(tilt) + point.y * Math.sin(tilt);
    const density = 1 + .55 * Math.pow(Math.abs(alongAxis) / 456, 3);
    samples.push({ ...point, t, distance: previous.distance + Math.hypot(point.x - previous.x, point.y - previous.y) * density });
  }
  const total = samples[samples.length - 1].distance;
  // Preserve 29 moons without a missing slot travelling around the loop.
  const moons = Array.from({ length: 29 }, (_, i) => ({ orbitOffset: i / 29 }));

  function orbitPose(progress) {
    const distance = ((progress % 1) + 1) % 1 * total;
    let low = 1, high = samples.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (samples[middle].distance < distance) low = middle + 1;
      else high = middle;
    }
    const a = samples[low - 1], b = samples[low];
    const blend = (distance - a.distance) / (b.distance - a.distance);
    const t = a.t + (b.t - a.t) * blend;
    const point = pathPoint(t);
    const alongAxis = point.x * Math.cos(tilt) + point.y * Math.sin(tilt);
    const depth = Math.cos(t);
    const crossing = Math.exp(-(point.x ** 2 + point.y ** 2) / (95 ** 2));
    const behind = crossing * (1 - depth) / 2;
    return { ...point,
      radius: (13 - 2 * Math.pow(Math.abs(alongAxis) / 456, 2)) * (1 - .10 * behind),
      // Wax and wane with position, keeping the luminous central branch stable.
      phase: Math.PI + t,
      depth,
      opacity: 1 - .25 * behind,
      angle: -.25 + .45 * Math.sin(t) };
  }

  function drawMoon(ctx, moon) {
    const phase = (moon.phase % fullTurn + fullTurn) % fullTurn;
    const side = phase <= Math.PI ? 1 : -1;
    const terminator = Math.cos(phase);
    const r = moon.radius;
    ctx.save();
    ctx.translate(moon.x, moon.y);
    ctx.rotate(moon.angle);
    // The unlit hemisphere also occludes moons on the rear branch.
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, fullTurn);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.globalAlpha = moon.opacity;
    ctx.beginPath();
    // Outer limb, from north to south, then the elliptical terminator back.
    for (let i = 0; i <= 80; i++) {
      const angle = -Math.PI / 2 + Math.PI * i / 80;
      const x = side * r * Math.cos(angle), y = r * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let i = 80; i >= 0; i--) {
      const angle = -Math.PI / 2 + Math.PI * i / 80;
      ctx.lineTo(side * terminator * r * Math.cos(angle), r * Math.sin(angle));
    }
    ctx.closePath();
    const charcoal = ctx.createRadialGradient(-r * .24, -r * .32, r * .05, 0, 0, r * 1.65);
    charcoal.addColorStop(0, '#050505');
    charcoal.addColorStop(.55, '#171717');
    charcoal.addColorStop(1, '#303030');
    ctx.fillStyle = charcoal;
    ctx.shadowColor = 'rgba(0, 0, 0, .08)';
    ctx.shadowBlur = 2.5;
    ctx.fill();
    ctx.restore();
  }

  const page = document.getElementById('design-content');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const surfaces = hosts.map(canvas => ({ canvas, ctx: canvas.getContext('2d'), width: 0, height: 0 }));
  let travel = 0;
  let lastTime = null;
  let frame = 0;

  function resize(surface) {
    const bounds = surface.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    surface.width = bounds.width;
    surface.height = bounds.height;
    surface.canvas.width = Math.max(1, Math.round(surface.width * ratio));
    surface.canvas.height = Math.max(1, Math.round(surface.height * ratio));
    surface.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(surface);
  }

  function draw(surface) {
    if (!surface.width || !surface.height || surface.canvas.hidden) return;
    const { ctx, width, height } = surface;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    const scale = Math.min(width / 1070, height / 640);
    ctx.scale(scale, scale);
    const poses = moons.map(moon => orbitPose(moon.orbitOffset + travel));
    poses.sort((a, b) => a.depth - b.depth);
    for (const pose of poses) drawMoon(ctx, pose);
    ctx.restore();
  }

  const drawAll = () => surfaces.forEach(draw);

  const isMoving = () => document.body.dataset.page === 'design'
    && !document.body.classList.contains('entry-open')
    && !document.hidden
    && !motionPreference.matches;

  function tick(now) {
    if (!isMoving()) { frame = 0; lastTime = null; return; }
    if (lastTime === null || now - lastTime >= 33) {
      if (lastTime !== null) travel = (travel + Math.min((now - lastTime) / 1000, .1) / 110) % 1;
      lastTime = now;
      drawAll();
    }
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    if (isMoving()) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastTime = null;
      drawAll();
    }
  }

  for (const surface of surfaces) {
    new ResizeObserver(() => resize(surface)).observe(surface.canvas.parentElement);
    resize(surface);
  }
  window.addEventListener('sitepagechange', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  motionPreference.addEventListener('change', syncMotion);
  new MutationObserver(syncMotion).observe(page, { attributes: true, attributeFilter: ['class', 'hidden'] });
  new MutationObserver(syncMotion).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  syncMotion();
})();
