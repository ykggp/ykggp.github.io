// A standalone, fine-grained rain curtain.
(async () => {
  const THREE = await import('./assets/three-169.module.js');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.autoClear = false;
  renderer.domElement.className = 'rain-canvas';
  document.getElementById('content').appendChild(renderer.domElement);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 1;
  const atmosphere = new THREE.Scene();
  const rainScene = new THREE.Scene();
  const time = { value: 0 };
  const fadeStartPosition = { value: .05 };
  const lowerDensity = { value: .05 };
  const upperDensity = { value: .30 };

  const backgroundMaterial = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv;
        vec3 color = mix(vec3(.006, .018, .043), vec3(.018, .047, .094), uv.y);
        color *= 1. - .16 * pow(abs(uv.x - .5) * 2., 2.);
        gl_FragColor = vec4(color, 1.);
      }
    `
  });
  atmosphere.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), backgroundMaterial));

  let seed = 20261009;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Uneven horizontal clusters make the rain denser without a regular grid.
  const clusters = Array.from({ length: 16 }, () => ({
    x: random() * 2 - 1,
    width: .045 + random() * .19,
    strength: .16 + random() * .48
  }));
  const baseCount = 32000;
  const count = baseCount + 20000;
  const positions = new Float32Array(count * 6);
  const parameters = new Float32Array(count * 8);
  const endpoints = new Float32Array(count * 2);
  const fadeRanges = new Float32Array(count * 4);
  const densityRanks = new Float32Array(count * 2);
  const upperRain = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    let x, density;
    do {
      x = random() * 2.08 - 1.04;
      density = .26;
      for (const cluster of clusters) {
        const distance = (x - cluster.x) / cluster.width;
        density += cluster.strength * Math.exp(-.5 * distance * distance);
      }
    } while (random() > Math.min(.96, density));

    const bottomY = -1.15;
    const phase = random();
    const velocity = .13 + random() * .095;
    const length = .008 + random() * .025;
    const brightness = .46 + random() * .54;
    const xShift = (random() - .5) * .004;
    const fadeStart = .54 - random() * .08;
    const fadeEnd = -1.0;
    for (let endpoint = 0; endpoint < 2; endpoint++) {
      const vertex = i * 2 + endpoint;
      positions.set([x + xShift, bottomY, 0], vertex * 3);
      parameters.set([phase, velocity, length, brightness], vertex * 4);
      endpoints[vertex] = endpoint;
      fadeRanges.set([fadeEnd, fadeStart], vertex * 2);
      densityRanks[vertex] = (Math.imul(i + 1, 2654435761) >>> 0) / 4294967296;
      upperRain.set([i < baseCount ? 0 : 1, (Math.imul(i + 1, 1597334677) >>> 0) / 4294967296], vertex * 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('rainData', new THREE.BufferAttribute(parameters, 4));
  geometry.setAttribute('endpoint', new THREE.BufferAttribute(endpoints, 1));
  geometry.setAttribute('fadeRange', new THREE.BufferAttribute(fadeRanges, 2));
  geometry.setAttribute('densityRank', new THREE.BufferAttribute(densityRanks, 1));
  geometry.setAttribute('upperRain', new THREE.BufferAttribute(upperRain, 2));
  const rainMaterial = new THREE.ShaderMaterial({
    uniforms: { time, fadeStartPosition, lowerDensity, upperDensity },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 rainData;
      attribute vec2 fadeRange;
      attribute float densityRank;
      attribute vec2 upperRain;
      attribute float endpoint;
      uniform float time;
      uniform float fadeStartPosition;
      uniform float lowerDensity;
      uniform float upperDensity;
      varying float opacity;
      void main() {
        float progress = fract(time * rainData.y + rainData.x);
        float head = mix(1.12, position.y, progress);
        float tail = min(1.15, head + rainData.z);
        float y = mix(head, tail, endpoint);
        float entrance = 1. - smoothstep(1.03, 1.13, head);
        float landing = smoothstep(position.y, position.y + .055, head);
        float fadeStart = 1. - 2. * fadeStartPosition + (fadeRange.y - .5);
        float remaining = clamp((head - fadeRange.x) / (fadeStart - fadeRange.x), 0., 1.);
        float lowerFade = pow(remaining, .45);
        float thinning = 1. - lowerFade;
        float survival = mix(1., lowerDensity, thinning);
        float visibleDrop = smoothstep(densityRank - .06, densityRank + .02, survival);
        float upperPresence = smoothstep(.5, .9, lowerFade);
        float extraDrop = step(.001, upperDensity) * smoothstep(upperRain.y - .03, upperRain.y, upperDensity);
        float upperFactor = mix(1., upperPresence * extraDrop, upperRain.x);
        opacity = rainData.w * entrance * landing * lowerFade * visibleDrop * upperFactor * mix(1., .10, endpoint);
        gl_Position = vec4(position.x, y, 0., 1.);
      }
    `,
    fragmentShader: `
      varying float opacity;
      void main() {
        gl_FragColor = vec4(.79, .89, 1., opacity * .86);
      }
    `
  });
  const rain = new THREE.LineSegments(geometry, rainMaterial);
  rain.frustumCulled = false;
  rainScene.add(rain);

  const clock = new THREE.Clock();
  const profile = window.particleProfile;
  if (profile) profile.rainReady = true;
  let firstFrameReady = false;
  function render() {
    if (document.body.dataset.page !== 'home' || document.hidden) return;
    if (profile && !profile.rain) { clock.getDelta(); return; }
    const profileStart = profile ? performance.now() : 0;
    time.value += Math.min(clock.getDelta(), .1);
    renderer.clear();
    renderer.render(atmosphere, camera);
    renderer.render(rainScene, camera);
    if (!firstFrameReady) {
      firstFrameReady = true;
      window.homeBackgroundReady = true;
      window.dispatchEvent(new Event('homebackgroundready'));
    }
    if (profile) profile.record('rain', performance.now() - profileStart);
  }
  function syncPlayback() {
    const isHome = document.body.dataset.page === 'home';
    const playing = isHome && !document.hidden;
    clock.stop();
    if (playing) clock.start();
    renderer.setAnimationLoop(playing ? render : null);
  }
  window.addEventListener('sitepagechange', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  syncPlayback();
  window.addEventListener('resize', () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})().catch(error => {
  console.error(error);
  window.homeBackgroundFailed = true;
  window.dispatchEvent(new Event('homebackgrounderror'));
  const notice = document.createElement('p');
  notice.className = 'rain-notice';
  notice.textContent = '画面加载失败，请检查网络后刷新。';
  notice.style.cssText = 'position:fixed;left:24px;top:84px;color:#c5dcf3';
  document.getElementById('content').appendChild(notice);
});
