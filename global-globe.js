(() => {
  const stage = document.querySelector('.market-visual');
  if (!stage) return;

  stage.removeAttribute('aria-hidden');
  stage.classList.add('globe-stage');
  stage.innerHTML = '<canvas class="globe-canvas" role="img" aria-label="Continuously rotating blue Earth with visible continents and country borders"></canvas>';

  const canvas = stage.querySelector('.globe-canvas');
  const context = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mapImage = new Image();
  const mapCanvas = document.createElement('canvas');
  const mapContext = mapCanvas.getContext('2d', { willReadFrequently: true });
  const sphereCanvas = document.createElement('canvas');
  const sphereContext = sphereCanvas.getContext('2d', { willReadFrequently: true });
  const twoPi = Math.PI * 2;
  const hubs = [[2, 48], [-74, 40], [-46, -23], [31, -29], [55, 25], [77, 28], [121, 31], [139, 35]];
  const routes = [
    [[2, 48], [77, 28]], [[2, 48], [55, 25]], [[-74, 40], [2, 48]],
    [[55, 25], [31, -29]], [[77, 28], [121, 31]], [[31, -29], [-46, -23]],
  ];

  let width = 0, height = 0, radius = 0, rotation = -.45, visible = true, frameId = 0, last = 0;
  let texturePixels = null, textureWidth = 0, textureHeight = 0, surface = null, surfaceSize = 0;

  function resize() {
    const bounds = stage.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    width = Math.max(1, Math.round(bounds.width));
    height = Math.max(1, Math.round(bounds.height));
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    radius = Math.min(width, height) * .335;
    buildSurface();
  }

  // Equirectangular UV mapping: coastlines and country borders rotate with the sphere, never as a flat overlay.
  function buildSurface() {
    const size = Math.round(Math.min(520, Math.max(260, radius * 2)));
    if (!texturePixels || !size || (size === surfaceSize && surface)) return;
    surfaceSize = size; sphereCanvas.width = size; sphereCanvas.height = size;
    const length = size * size, sourceU = new Int32Array(length), sourceV = new Int32Array(length), light = new Float32Array(length);
    sourceU.fill(-1);
    for (let y = 0; y < size; y++) {
      const ny = 1 - (y / (size - 1)) * 2;
      for (let x = 0; x < size; x++) {
        const nx = (x / (size - 1)) * 2 - 1, distance = nx * nx + ny * ny;
        if (distance > 1) continue;
        const z = Math.sqrt(1 - distance), index = y * size + x;
        sourceU[index] = Math.floor((Math.atan2(nx, z) / twoPi + .5) * textureWidth);
        sourceV[index] = Math.min(textureHeight - 1, Math.max(0, Math.floor((.5 - Math.asin(ny) / Math.PI) * textureHeight)));
        light[index] = .42 + .58 * Math.max(0, z * .82 + ny * .23 - nx * .12);
      }
    }
    surface = { sourceU, sourceV, light, pixels: sphereContext.createImageData(size, size) };
  }

  function paintTexturedEarth() {
    if (!surface || !texturePixels) return false;
    const shift = ((Math.floor(rotation / twoPi * textureWidth) % textureWidth) + textureWidth) % textureWidth;
    const { sourceU, sourceV, light, pixels } = surface, destination = pixels.data;
    for (let index = 0, offset = 0; index < sourceU.length; index++, offset += 4) {
      if (sourceU[index] < 0) { destination[offset + 3] = 0; continue; }
      const texX = (sourceU[index] - shift + textureWidth) % textureWidth;
      const source = (sourceV[index] * textureWidth + texX) * 4, shade = light[index];
      destination[offset] = texturePixels[source] * shade;
      destination[offset + 1] = texturePixels[source + 1] * shade;
      destination[offset + 2] = texturePixels[source + 2] * shade;
      destination[offset + 3] = 255;
    }
    sphereContext.putImageData(pixels, 0, 0);
    context.drawImage(sphereCanvas, width / 2 - radius, height / 2 - radius, radius * 2, radius * 2);
    return true;
  }

  function paintFallbackOcean() {
    const ocean = context.createRadialGradient(width / 2 - radius * .24, height / 2 - radius * .3, radius * .06, width / 2, height / 2, radius);
    ocean.addColorStop(0, '#194e93'); ocean.addColorStop(.52, '#0a2857'); ocean.addColorStop(1, '#041126');
    context.fillStyle = ocean; context.beginPath(); context.arc(width / 2, height / 2, radius, 0, twoPi); context.fill();
  }

  function paintAtmosphere() {
    const glow = context.createRadialGradient(width / 2 - radius * .18, height / 2 - radius * .22, radius * .58, width / 2, height / 2, radius * 1.28);
    glow.addColorStop(0, 'rgba(14,125,255,.12)');
    glow.addColorStop(.62, 'rgba(20,129,255,.07)');
    glow.addColorStop(1, 'rgba(20,129,255,0)');
    context.fillStyle = glow;
    context.beginPath(); context.arc(width / 2, height / 2, radius * 1.3, 0, twoPi); context.fill();
  }

  // Locations share the same longitude rotation as the UV texture, keeping the network fixed to the Earth.
  function projectLocation(longitude, latitude) {
    const lon = longitude * Math.PI / 180 + rotation;
    const lat = latitude * Math.PI / 180;
    const latitudeScale = Math.cos(lat);
    return {
      x: width / 2 + radius * latitudeScale * Math.sin(lon),
      y: height / 2 - radius * Math.sin(lat),
      z: latitudeScale * Math.cos(lon),
    };
  }

  function paintConnectivity(time) {
    const pulse = .75 + Math.sin(time * .0022) * .25;
    context.save();
    context.globalCompositeOperation = 'screen';
    routes.forEach(([start, end]) => {
      const from = projectLocation(...start), to = projectLocation(...end);
      if (from.z < -.04 || to.z < -.04) return;
      const midpointX = (from.x + to.x) / 2;
      const midpointY = (from.y + to.y) / 2 - radius * (.17 + .11 * Math.min(from.z, to.z));
      const gradient = context.createLinearGradient(from.x, from.y, to.x, to.y);
      gradient.addColorStop(0, 'rgba(43,174,255,0)');
      gradient.addColorStop(.45, 'rgba(119,221,255,.78)');
      gradient.addColorStop(1, 'rgba(43,174,255,0)');
      context.strokeStyle = gradient; context.lineWidth = 1.15;
      context.beginPath(); context.moveTo(from.x, from.y); context.quadraticCurveTo(midpointX, midpointY, to.x, to.y); context.stroke();
    });
    hubs.forEach(([longitude, latitude]) => {
      const point = projectLocation(longitude, latitude);
      if (point.z < .03) return;
      const halo = 3 + point.z * 4.2 * pulse;
      const glow = context.createRadialGradient(point.x, point.y, 0, point.x, point.y, halo * 2.5);
      glow.addColorStop(0, 'rgba(220,249,255,.98)');
      glow.addColorStop(.2, 'rgba(63,192,255,.76)');
      glow.addColorStop(1, 'rgba(0,151,255,0)');
      context.fillStyle = glow; context.beginPath(); context.arc(point.x, point.y, halo * 2.5, 0, twoPi); context.fill();
      context.fillStyle = '#e4faff'; context.beginPath(); context.arc(point.x, point.y, 1.2 + point.z, 0, twoPi); context.fill();
    });
    context.restore();
  }

  function render(time) {
    frameId = 0; if (!visible) return;
    const delta = last ? Math.min(42, time - last) : 16; last = time;
    if (!reducedMotion.matches) rotation += delta * .000075;
    context.clearRect(0, 0, width, height); paintAtmosphere();
    if (!paintTexturedEarth()) paintFallbackOcean();
    context.strokeStyle = 'rgba(181,232,255,.55)'; context.lineWidth = 1;
    context.beginPath(); context.arc(width / 2, height / 2, radius, 0, twoPi); context.stroke();
    paintConnectivity(time);
    if (!reducedMotion.matches) frameId = requestAnimationFrame(render);
  }

  mapImage.onload = () => {
    textureWidth = 1024; textureHeight = 512; mapCanvas.width = textureWidth; mapCanvas.height = textureHeight;
    mapContext.drawImage(mapImage, 0, 0, textureWidth, textureHeight);
    texturePixels = mapContext.getImageData(0, 0, textureWidth, textureHeight).data;
    surface = null; buildSurface(); last = 0; if (!frameId) render(performance.now());
  };
  // Graceful fallback retains the premium ocean globe if the local texture ever cannot load.
  mapImage.onerror = () => { texturePixels = null; surface = null; };
  mapImage.decoding = 'async'; mapImage.src = 'assets/globe/earth-equirectangular-cyan-v1.svg';

  new ResizeObserver(() => { resize(); if (!frameId) render(performance.now()); }).observe(stage);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !frameId) render(performance.now()); }, { threshold: .08 }).observe(stage);
  reducedMotion.addEventListener?.('change', () => { last = 0; if (!frameId) render(performance.now()); });
  resize(); render(performance.now());
})();
