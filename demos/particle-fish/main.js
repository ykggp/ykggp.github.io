(() => {
  const canvas = document.querySelector('#scene');
  const ctx = canvas.getContext('2d', { alpha: false });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  let width, height;
  let elapsed = 0;
  let previousTime = performance.now();
  let seed = 73021;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const between = (min, max) => min + random() * (max - min);

  // Four loose schools share the same silhouette but occupy the full screen.
  const schools = Array.from({ length: 4 }, () => []);
  const rowSizes = [0.82, 1.12, 0.94, 1.2];
  const clusters = [
    [0.03, 5], [0.17, 6], [0.30, 6], [0.43, 6],
    [0.56, 6], [0.69, 5], [0.82, 5], [0.96, 4],
  ];
  for (let row = 0; row < schools.length; row++) {
    for (let group = 0; group < clusters.length; group++) {
      const [center, baseCount] = clusters[group];
      const count = Math.max(3, baseCount + Math.round(between(-1, 1)));
      const groupLift = between(-0.16, 0.16);
      for (let i = 0; i < count; i++) {
        schools[row].push({
          lag: clamp(center + (i - (count - 1) / 2) * 0.02 + between(-0.014, 0.014), 0, 1),
          lane: between(-0.9, 0.9) + groupLift,
          size: between(0.68, 1.32) * rowSizes[row],
          length: between(29, 43),
          radius: between(2.7, 3.7),
          phase: random() * TAU,
          frequency: between(5.2, 7.6),
          sway: between(1.4, 2.8),
        });
      }
    }
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // The whole school follows one gently waving path from left to right.
  function pointOnRoute(distance, route) {
    const phase = distance * TAU / route.waveLength + route.wavePhase;
    return {
      x: distance,
      y: route.y + route.waveHeight * Math.sin(phase),
      angle: Math.atan(route.waveHeight * TAU / route.waveLength * Math.cos(phase)),
    };
  }

  function drawFish(item, leadDistance, route, scale, time) {
    const drift = time * 1.35 + item.phase;
    const wave = time * item.frequency * 1.25 + item.phase;
    const rawDistance = leadDistance - item.lag * route.schoolLength + Math.sin(drift * 0.7) * 3 * scale;
    const distance = ((rawDistance + route.margin) % route.schoolLength + route.schoolLength)
      % route.schoolLength - route.margin;
    const point = pointOnRoute(distance, route);
    const lateral = item.lane * route.halfWidth + Math.sin(drift) * 1.5 * scale;
    const x = point.x - Math.sin(point.angle) * lateral;
    const y = point.y + Math.cos(point.angle) * lateral;
    const heading = point.angle + Math.cos(drift) * 0.035 + Math.sin(wave) * 0.025;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.scale(scale * item.size * 0.95, scale * item.size * 0.95);
    // One solid outline: rounded teardrop body, narrow joint, short triangle tail.
    const r = item.radius;
    const neckX = -item.length * 0.72;
    const neckY = Math.sin(wave - 0.8) * item.sway * 0.3;
    const tailY = neckY + Math.sin(wave - 1.4) * item.sway;
    const tailHalfWidth = r * (1.02 + Math.cos(wave) * 0.1);
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.bezierCurveTo(r, -r * 1.45, -r * 2.3, -r * 1.65, neckX * 0.67, neckY - r * 0.65);
    ctx.quadraticCurveTo(neckX + 2, neckY - 0.6, neckX, neckY - 0.55);
    ctx.lineTo(-item.length, tailY - tailHalfWidth);
    ctx.lineTo(-item.length, tailY + tailHalfWidth);
    ctx.lineTo(neckX, neckY + 0.55);
    ctx.quadraticCurveTo(neckX + 2, neckY + 0.6, neckX * 0.67, neckY + r * 0.65);
    ctx.bezierCurveTo(-r * 2.3, r * 1.65, r, r * 1.45, r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function render(now) {
    const dt = Math.min((now - previousTime) / 1000, 0.05);
    previousTime = now;
    if (!reduceMotion.matches && !document.hidden) elapsed += dt;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    const scale = clamp(Math.min(width / 1050, height / 650), 0.6, 1.25);
    const margin = 70 * scale;
    const cycleLength = width + margin * 2;
    const speed = cycleLength / 9.2;
    const rowPositions = [0.14, 0.38, 0.62, 0.86];
    const rowOffsets = [0, 0.2, -0.16, 0.1];
    const rowSpeeds = [1, 1.08, 0.95, 1.04];

    ctx.fillStyle = '#ffffff';
    for (let row = 0; row < schools.length; row++) {
      const route = {
        y: height * rowPositions[row],
        schoolLength: cycleLength,
        margin,
        halfWidth: Math.min(height * 0.032, 25),
        waveHeight: Math.min(8, height * 0.014),
        waveLength: Math.max(190, Math.min(320, width * 0.32)),
        wavePhase: row * 0.7,
      };
      const leadDistance = elapsed * speed * rowSpeeds[row] + width * (0.88 + rowOffsets[row]);
      for (const item of schools[row]) drawFish(item, leadDistance, route, scale, elapsed);
    }
    requestAnimationFrame(render);
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();
  requestAnimationFrame(render);
})();
