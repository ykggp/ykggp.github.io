// Each blue grain has its own home in the letter silhouette.
(() => {
  'use strict';
  const canvas = document.getElementById('welcome-particles');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false,
    premultipliedAlpha: true, depth: false, stencil: false });
  if (!gl) {
    console.error('WELCOME requires WebGL.');
    return;
  }
  const profile = window.particleProfile;
  const mask = document.createElement('canvas');
  const ink = mask.getContext('2d', { willReadFrequently: true });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: -1000, y: -1000, active: false, strength: 0 };
  let width, height, particles = [], previous = 0, elapsed = 0, frame;
  let left = 0, top = 0, dpr = 1;
  let positions = new Float32Array(0), appearance = new Float32Array(0);
  let program, positionBuffer, appearanceBuffer, uniforms, contextLost = false;

  function initGPU() {
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const message = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(message);
      }
      return shader;
    }
    const vertex = compile(gl.VERTEX_SHADER, `
      attribute vec2 position;
      attribute vec3 appearance;
      uniform vec2 resolution;
      uniform float opacity;
      uniform float time;
      uniform float still;
      varying float alpha;
      void main() {
        vec2 clip = position / resolution * 2.0 - 1.0;
        gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
        gl_PointSize = appearance.x;
        float breathing = mix(.9 + .1 * sin(time * .6 + appearance.z), 1.0, still);
        alpha = appearance.y * opacity * breathing;
      }
    `);
    const fragment = compile(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying float alpha;
      void main() {
        float radius = length(gl_PointCoord - vec2(.5)) * 2.0;
        if (radius >= 1.0) discard;
        float glow = radius < .22 ? 1.0 :
          (radius < .42 ? mix(1.0, .55, (radius - .22) / .20) :
          mix(.55, 0.0, (radius - .42) / .58));
        float a = min(1.0, alpha * glow * 1.08);
        // Premultiplied Klein blue, with no white center or additive whitening.
        gl_FragColor = vec4(vec3(0.0, 52.0 / 255.0, 194.0 / 255.0) * a, a);
      }
    `);
    program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    positionBuffer = gl.createBuffer();
    appearanceBuffer = gl.createBuffer();
    for (const [name, buffer, size] of [['position', positionBuffer, 2], ['appearance', appearanceBuffer, 3]]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    }
    uniforms = Object.fromEntries(['resolution', 'opacity', 'time', 'still'].map(name => [name, gl.getUniformLocation(program, name)]));
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    uploadGPU();
  }

  function uploadGPU() {
    if (contextLost) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, appearanceBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, appearance, gl.STATIC_DRAW);
  }

  function resize() {
    width = innerWidth;
    height = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    // Fit by measured text width, including on narrow phones.
    const fontSize = Math.min(172, width * .145);
    ink.font = `600 ${fontSize}px Georgia, 'Times New Roman', serif`;
    const metrics = ink.measureText('WELCOME');
    mask.width = Math.ceil(metrics.width + 24);
    mask.height = Math.ceil(fontSize * 1.5);
    ink.font = `600 ${fontSize}px Georgia, 'Times New Roman', serif`;
    ink.fillStyle = '#fff';
    ink.textBaseline = 'alphabetic';
    ink.fillText('WELCOME', 12, fontSize);
    const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
    let minX = mask.width, maxX = 0, minY = mask.height, maxY = 0;
    for (let y = 0; y < mask.height; y++) {
      for (let x = 0; x < mask.width; x++) {
        if (pixels[(y * mask.width + x) * 4 + 3] > 100) {
          minX = Math.min(minX, x); maxX = Math.max(maxX, x);
          minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        }
      }
    }
    // The force is bounded at 1250 and the restoring stiffness is 12, so
    // 150 CSS px leaves room for displacement, drift and sprite edges.
    const padding = 150;
    const areaWidth = Math.min(width, maxX - minX + 1 + padding * 2);
    const areaHeight = Math.min(height, maxY - minY + 1 + padding * 2);
    left = (width - areaWidth) / 2;
    const titleOffsetY = Math.min(24, height * .03);
    top = (height - areaHeight) / 2 - titleOffsetY;
    canvas.style.left = `${left}px`;
    canvas.style.top = `${top}px`;
    canvas.style.width = `${areaWidth}px`;
    canvas.style.height = `${areaHeight}px`;
    canvas.width = Math.ceil(areaWidth * dpr);
    canvas.height = Math.ceil(areaHeight * dpr);
    const spacing = width < 600 ? 1.65 : 2.25;
    particles = [];
    for (let y = minY; y <= maxY; y += spacing) {
      for (let x = minX; x <= maxX; x += spacing) {
        if (pixels[(Math.floor(y) * mask.width + Math.floor(x)) * 4 + 3] < 100) continue;
        const homeX = width / 2 + x - (minX + maxX) / 2 + (Math.random() - .5) * spacing * .7;
        const homeY = height / 2 - titleOffsetY + y - (minY + maxY) / 2 + (Math.random() - .5) * spacing * .7;
        const phase = Math.random() * Math.PI * 2;
        const size = Math.random(), alpha = Math.random();
        const p = { homeX, homeY, x: homeX, y: homeY, vx: 0, vy: 0,
          sin: Math.sin(phase), cos: Math.cos(phase),
          size: Math.ceil((2.8 + Math.round(size * 3) * 2.2 / 3) * dpr),
          alpha: .65 + Math.round(alpha * 3) * .35 / 3,
          phase: (Math.round(phase / (Math.PI / 8)) % 16) * Math.PI / 8 };
        particles.push(p);
      }
    }
    positions = new Float32Array(particles.length * 2);
    appearance = new Float32Array(particles.length * 3);
    particles.forEach((p, i) => {
      appearance.set([p.size, p.alpha, p.phase], i * 3);
    });
    uploadGPU();
    if (reducedMotion.matches) draw(0);
  }

  function draw(dt) {
    if (contextLost || (profile && !profile.text)) return;
    const profileStart = profile ? performance.now() : 0;
    gl.clear(gl.COLOR_BUFFER_BIT);
    const still = reducedMotion.matches;
    const radius = Math.min(130, width * .23);
    const radiusSquared = radius * radius;
    pointer.strength += ((pointer.active ? 1 : 0) - pointer.strength) * (1 - Math.exp(-dt * 4));
    const entrance = still ? 1 : Math.min(1, elapsed / 2.4);
    const opacity = entrance * entrance * (3 - 2 * entrance);
    const drag = Math.exp(-8.5 * dt);
    const sinX = Math.sin(elapsed * .45), cosX = Math.cos(elapsed * .45);
    const sinY = Math.sin(elapsed * .38), cosY = Math.cos(elapsed * .38);
    const interacting = pointer.strength > .001;
    for (const p of particles) {
      if (!still) {
        const homeX = p.homeX + (sinX * p.cos + cosX * p.sin) * .65;
        const homeY = p.homeY + (cosY * p.cos - sinY * p.sin) * .8;
        let ax = (homeX - p.x) * 12;
        let ay = (homeY - p.y) * 12;
        const dx = p.x - pointer.x, dy = p.y - pointer.y;
        const distanceSquared = dx * dx + dy * dy;
        if (interacting && distanceSquared < radiusSquared) {
          const distance = Math.sqrt(distanceSquared);
          const force = (1 - distance / radius) ** 2 * 1250 * pointer.strength;
          const nx = distance < .1 ? p.cos : dx / distance;
          const ny = distance < .1 ? p.sin : dy / distance;
          ax += (nx - ny * .18) * force;
          ay += (ny + nx * .18) * force;
        }
        // Overdamped return prevents springy overshoot, independent of frame rate.
        p.vx = (p.vx + ax * dt) * drag;
        p.vy = (p.vy + ay * dt) * drag;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }
    if (profile && !profile.paint) {
      profile.record('text', performance.now() - profileStart);
      return;
    }
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      positions[i * 2] = ((still ? p.homeX : p.x) - left) * dpr;
      positions[i * 2 + 1] = ((still ? p.homeY : p.y) - top) * dpr;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, positions);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform1f(uniforms.opacity, opacity);
    gl.uniform1f(uniforms.time, elapsed);
    gl.uniform1f(uniforms.still, still ? 1 : 0);
    gl.drawArrays(gl.POINTS, 0, particles.length);
    if (profile) profile.record('text', performance.now() - profileStart);
  }

  function animate(now) {
    const dt = previous ? Math.min((now - previous) / 1000, .033) : 1 / 60;
    previous = now; elapsed += dt;
    draw(dt);
    frame = requestAnimationFrame(animate);
  }
  function restart() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (contextLost || document.hidden || document.body.dataset.page !== 'home') return;
    if (reducedMotion.matches) draw(0);
    else frame = requestAnimationFrame(animate);
  }
  window.addEventListener('pointermove', event => {
    if (document.body.dataset.page !== 'home' || event.clientY < 68) { pointer.active = false; return; }
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true;
  }, { passive: true });
  const release = () => { pointer.active = false; };
  document.documentElement.addEventListener('pointerleave', release);
  window.addEventListener('blur', release);
  window.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') release(); });
  window.addEventListener('pointercancel', release);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { release(); restart(); });
  window.addEventListener('sitepagechange', () => { release(); restart(); });
  reducedMotion.addEventListener('change', restart);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    cancelAnimationFrame(frame);
    if (profile) profile.textReady = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    initGPU();
    if (profile) profile.textReady = true;
    restart();
  });
  initGPU();
  resize();
  if (profile) profile.textReady = true;
  restart();
})();
