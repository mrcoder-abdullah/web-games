// Every planet is drawn here in code, in units of its own radius: (0, 0) is the centre
// and 1 is the edge. Each one is painted once onto a sprite, which is then stamped each frame.

const TAU = Math.PI * 2;

// How far a sprite reaches, for planets with a ring, a glow or a bumpy edge. All other
// sprites end at the planet's edge, which leaves fewer pixels to draw.
const OVERFLOW_REACH = 1.36;

const RING_TILT = -0.32;
const RING_FLATNESS = 0.27;

function disc(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function oval(ctx, x, y, radiusX, radiusY, color, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, angle, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

/** Smooth closed shape through the midpoints of the given points. */
function tracePatch(ctx, points) {
  const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  ctx.beginPath();
  ctx.moveTo(...middle(points.at(-1), points[0]));
  points.forEach((point, i) => {
    ctx.quadraticCurveTo(...point, ...middle(point, points[(i + 1) % points.length]));
  });
  ctx.closePath();
}

function patch(ctx, points, color) {
  tracePatch(ctx, points);
  ctx.fillStyle = color;
  ctx.fill();
}

/** Horizontal stripe with wavy edges, from height y1 to y2. */
function band(ctx, y1, y2, color, wave = 0.02, phase = 0) {
  const edge = (y, x) => y + Math.sin(x * 5 + phase + y * 9) * wave;
  ctx.beginPath();
  for (let x = -1.1; x <= 1.1; x += 0.1) ctx.lineTo(x, edge(y1, x));
  for (let x = 1.1; x >= -1.1; x -= 0.1) ctx.lineTo(x, edge(y2, x));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function streak(ctx, x, y, length, width, color, bend = 0.06) {
  ctx.beginPath();
  ctx.moveTo(x - length / 2, y);
  ctx.quadraticCurveTo(x, y - bend, x + length / 2, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function craters(ctx, list, dark, light) {
  for (const [x, y, radius] of list) {
    disc(ctx, x + radius * 0.12, y + radius * 0.16, radius, light);
    disc(ctx, x, y, radius, dark);
  }
}

function clipToDisc(ctx) {
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.clip();
}

function face(ctx, { y = 0, color = '#2a2140', cheeks = 'rgba(255, 110, 130, 0.45)' } = {}) {
  for (const side of [-1, 1]) {
    oval(ctx, side * 0.3, y, 0.09, 0.12, color);
    disc(ctx, side * 0.3 + 0.03, y - 0.045, 0.036, '#ffffff');
    oval(ctx, side * 0.5, y + 0.17, 0.1, 0.065, cheeks);
  }
  ctx.beginPath();
  ctx.arc(0, y + 0.08, 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.055;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawAsteroid(ctx) {
  const outline = [];
  for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * TAU;
    const reach = i % 2 ? 1.08 : 0.99;
    outline.push([Math.cos(angle) * reach, Math.sin(angle) * reach]);
  }
  tracePatch(ctx, outline);
  ctx.fillStyle = '#ab988b';
  ctx.fill();
  ctx.clip();
  craters(
    ctx,
    [[-0.5, -0.55, 0.24], [0.55, -0.42, 0.17], [0.66, 0.42, 0.2], [-0.55, 0.62, 0.18]],
    '#7d6b61',
    '#c9b8ab',
  );
  face(ctx);
}

function drawMoon(ctx) {
  disc(ctx, 0, 0, 1, '#dfe3ec');
  patch(ctx, [[-0.9, -0.5], [-0.3, -0.95], [0.1, -0.6], [-0.4, -0.3], [-0.8, 0.1]], '#c3c9d8');
  patch(ctx, [[0.3, 0.5], [0.9, 0.3], [0.8, 0.8], [0.2, 0.95]], '#c3c9d8');
  craters(
    ctx,
    [[0.5, -0.6, 0.17], [-0.6, 0.6, 0.2], [0.1, 0.72, 0.1], [-0.35, -0.65, 0.12], [0.82, -0.1, 0.1]],
    '#b1b8ca',
    '#f4f6fb',
  );
  face(ctx);
}

function drawMercury(ctx) {
  disc(ctx, 0, 0, 1, '#b9835a');
  patch(ctx, [[-1, 0.2], [-0.5, 0.3], [0, 0.65], [-0.2, 1.1], [-1, 0.9]], '#a26f49');
  patch(ctx, [[0.2, -1], [1, -0.7], [1, -0.1], [0.6, -0.3]], '#cb986d');
  craters(
    ctx,
    [[-0.52, -0.56, 0.2], [0.2, -0.72, 0.12], [0.66, 0.5, 0.21], [-0.35, 0.72, 0.13], [0.72, -0.38, 0.11], [0.2, 0.66, 0.08]],
    '#8b5c3b',
    '#dcae84',
  );
  face(ctx);
}

function drawMars(ctx) {
  disc(ctx, 0, 0, 1, '#e4573a');
  patch(ctx, [[-1.1, -0.2], [-0.6, -0.45], [-0.1, -0.35], [-0.4, -0.15], [-0.7, 0.1], [-1.1, 0.2]], '#c43f2a');
  patch(ctx, [[0.1, 0.5], [0.6, 0.35], [1.1, 0.45], [0.9, 0.85], [0.3, 0.75]], '#c43f2a');
  patch(ctx, [[-0.7, 0.6], [-0.2, 0.55], [-0.1, 0.8], [-0.6, 0.95]], '#f27a55');
  craters(ctx, [[0.62, -0.38, 0.13], [-0.72, 0.42, 0.09]], '#b23823', '#f58c68');
  patch(ctx, [[-0.6, -1.1], [0.6, -1.1], [0.45, -0.8], [0.15, -0.72], [-0.1, -0.82], [-0.4, -0.76]], '#fff3ea');
  face(ctx, { cheeks: 'rgba(255, 205, 170, 0.5)' });
}

function drawVenus(ctx) {
  disc(ctx, 0, 0, 1, '#f3c56b');
  band(ctx, -0.82, -0.6, '#fbe0a0', 0.05, 1);
  band(ctx, -0.42, -0.26, '#e3a94c', 0.05, 2);
  band(ctx, 0.3, 0.46, '#fbe0a0', 0.05, 0);
  band(ctx, 0.6, 0.78, '#e3a94c', 0.05, 3);
  streak(ctx, -0.45, -0.1, 0.6, 0.06, '#fbe0a0', 0.12);
  streak(ctx, 0.55, 0.16, 0.5, 0.06, '#e3a94c', -0.1);
  face(ctx);
}

function drawEarth(ctx) {
  disc(ctx, 0, 0, 1, '#2f8fe8');
  const land = '#4cc06a';
  patch(ctx, [[-0.95, -0.55], [-0.6, -0.85], [-0.15, -0.7], [-0.3, -0.42], [-0.55, -0.3], [-0.6, -0.05], [-0.85, -0.2]], land);
  patch(ctx, [[-0.55, 0.3], [-0.25, 0.35], [-0.2, 0.6], [-0.42, 0.95], [-0.58, 0.65]], land);
  patch(ctx, [[0.25, -0.75], [0.7, -0.75], [1.05, -0.3], [0.8, -0.12], [0.5, -0.3], [0.3, -0.45]], land);
  patch(ctx, [[0.45, 0.2], [0.85, 0.05], [0.95, 0.4], [0.7, 0.75], [0.5, 0.5]], land);
  patch(ctx, [[-0.5, -1.1], [0.5, -1.1], [0.35, -0.87], [0, -0.82], [-0.35, -0.88]], '#ffffff');
  patch(ctx, [[-0.45, 1.1], [0.45, 1.1], [0.3, 0.9], [0, 0.86], [-0.3, 0.9]], '#ffffff');
  const cloud = 'rgba(255, 255, 255, 0.8)';
  streak(ctx, -0.6, -0.42, 0.42, 0.09, cloud);
  streak(ctx, -0.48, -0.5, 0.22, 0.09, cloud);
  streak(ctx, 0.62, -0.5, 0.36, 0.08, cloud);
  streak(ctx, 0.2, 0.6, 0.46, 0.09, cloud);
  streak(ctx, 0.32, 0.53, 0.2, 0.08, cloud);
  face(ctx);
}

function drawNeptune(ctx) {
  disc(ctx, 0, 0, 1, '#3a4fd0');
  band(ctx, -1.1, -0.66, '#2f3fb4', 0.03);
  band(ctx, -0.42, -0.24, '#5169e6', 0.03, 1);
  band(ctx, 0.34, 0.54, '#5169e6', 0.03, 2);
  band(ctx, 0.76, 1.1, '#2f3fb4', 0.03);
  oval(ctx, 0.5, 0.5, 0.2, 0.11, '#26338f', -0.1);
  const wisp = 'rgba(214, 226, 255, 0.8)';
  streak(ctx, 0.5, 0.35, 0.26, 0.035, wisp);
  streak(ctx, -0.45, -0.52, 0.5, 0.045, wisp);
  streak(ctx, -0.3, -0.61, 0.24, 0.035, wisp);
  streak(ctx, -0.35, 0.65, 0.36, 0.04, wisp);
  face(ctx, { color: '#151a4a' });
}

function drawUranus(ctx) {
  disc(ctx, 0, 0, 1, '#8fe3e3');
  ctx.save();
  // Uranus lies on its side, so its bands run nearly top to bottom.
  ctx.rotate(1.35);
  band(ctx, -1.1, -0.62, '#b9f2ee', 0.015);
  band(ctx, -0.3, -0.05, '#7dd6da', 0.015);
  band(ctx, 0.3, 0.5, '#a9ecea', 0.015);
  band(ctx, 0.72, 1.1, '#6fc8d0', 0.015);
  ctx.restore();
  face(ctx, { color: '#1f3f55' });
}

function saturnRing(ctx, startAngle, endAngle) {
  ctx.save();
  ctx.rotate(RING_TILT);
  for (const [radius, width, color] of [
    [1.25, 0.15, '#d8b878'],
    [1.27, 0.07, '#f7e3b0'],
    [1.14, 0.035, '#a98750'],
  ]) {
    ctx.beginPath();
    ctx.ellipse(0, 0.1, radius, radius * RING_FLATNESS, 0, startAngle, endAngle);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'butt';
    ctx.stroke();
  }
  ctx.restore();
}

function drawSaturn(ctx) {
  saturnRing(ctx, Math.PI, TAU);
  ctx.save();
  clipToDisc(ctx);
  disc(ctx, 0, 0, 1, '#ecd296');
  ctx.rotate(RING_TILT);
  band(ctx, -1.1, -0.74, '#d3b06c', 0.015);
  band(ctx, -0.56, -0.42, '#f8e8bd', 0.015);
  band(ctx, -0.2, 0, '#debd7c', 0.015);
  band(ctx, 0.56, 0.7, '#f8e8bd', 0.015);
  band(ctx, 0.82, 1.1, '#d3b06c', 0.015);
  ctx.restore();
  face(ctx, { y: -0.24 });
  saturnRing(ctx, 0, Math.PI);
}

function drawJupiter(ctx) {
  disc(ctx, 0, 0, 1, '#f3dcbc');
  band(ctx, -1.1, -0.78, '#b98260', 0.02);
  band(ctx, -0.62, -0.36, '#d08d5f', 0.035, 1);
  band(ctx, -0.5, -0.44, '#b56f48', 0.03, 1);
  band(ctx, 0.24, 0.54, '#d08d5f', 0.035, 2);
  band(ctx, 0.36, 0.42, '#b56f48', 0.03, 2);
  band(ctx, 0.66, 0.72, '#dba67c', 0.02);
  band(ctx, 0.82, 1.1, '#b98260', 0.02);
  oval(ctx, 0.46, 0.5, 0.27, 0.17, '#f9ead3');
  oval(ctx, 0.46, 0.5, 0.21, 0.125, '#cf4b34');
  oval(ctx, 0.44, 0.48, 0.11, 0.055, '#e5745a');
  face(ctx, { y: -0.12 });
}

function drawSun(ctx) {
  const glow = ctx.createRadialGradient(0, 0, 0.95, 0, 0, OVERFLOW_REACH);
  glow.addColorStop(0, 'rgba(255, 190, 60, 0.75)');
  glow.addColorStop(0.45, 'rgba(255, 150, 40, 0.25)');
  glow.addColorStop(1, 'rgba(255, 130, 30, 0)');
  disc(ctx, 0, 0, OVERFLOW_REACH, glow);

  const fire = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
  fire.addColorStop(0, '#fff2a0');
  fire.addColorStop(0.6, '#ffd23c');
  fire.addColorStop(1, '#ff9a1f');
  disc(ctx, 0, 0, 1, fire);

  const flare = 'rgba(255, 140, 30, 0.5)';
  for (const [x, y, length, bend] of [
    [-0.5, -0.55, 0.42, 0.16],
    [0.45, -0.62, 0.36, -0.12],
    [-0.62, 0.45, 0.36, -0.14],
    [0.55, 0.52, 0.42, 0.14],
    [0, 0.76, 0.4, -0.1],
    [0.05, -0.8, 0.24, 0.08],
  ]) {
    streak(ctx, x, y, length, 0.07, flare, bend);
  }
  face(ctx, { color: '#5b2a10', cheeks: 'rgba(255, 90, 60, 0.45)' });
}

// Same order as PLANETS in config.js. `overflow` marks art that goes past the planet's edge.
const ART = [
  { draw: drawAsteroid, overflow: true },
  { draw: drawMoon },
  { draw: drawMercury },
  { draw: drawMars },
  { draw: drawVenus },
  { draw: drawEarth },
  { draw: drawNeptune },
  { draw: drawUranus },
  { draw: drawSaturn, overflow: true },
  { draw: drawJupiter },
  { draw: drawSun, overflow: true, glows: true },
];

// Particle colours for each planet, same order as PLANETS in config.js.
export const PLANET_COLORS = [
  ['#ab988b', '#c9b8ab', '#7d6b61'],
  ['#dfe3ec', '#c3c9d8', '#ffffff'],
  ['#b9835a', '#dcae84', '#8b5c3b'],
  ['#e4573a', '#f58c68', '#fff3ea'],
  ['#f3c56b', '#fbe0a0', '#e3a94c'],
  ['#2f8fe8', '#4cc06a', '#ffffff'],
  ['#3a4fd0', '#5169e6', '#d6e2ff'],
  ['#8fe3e3', '#b9f2ee', '#6fc8d0'],
  ['#ecd296', '#f8e8bd', '#d3b06c'],
  ['#f3dcbc', '#d08d5f', '#cf4b34'],
  ['#ffd23c', '#ff9a1f', '#fff2a0'],
];

/** Light from the top left. Kept apart from the surface so it stays put as planets roll. */
function drawShade(ctx) {
  const shadow = ctx.createRadialGradient(-0.35, -0.4, 0.35, -0.15, -0.18, 1.25);
  shadow.addColorStop(0, 'rgba(20, 10, 50, 0)');
  shadow.addColorStop(0.55, 'rgba(20, 10, 50, 0.06)');
  shadow.addColorStop(1, 'rgba(20, 10, 50, 0.55)');
  disc(ctx, 0, 0, 1, shadow);

  const shine = ctx.createRadialGradient(-0.45, -0.52, 0, -0.45, -0.52, 0.5);
  shine.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
  shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
  disc(ctx, 0, 0, 1, shine);
}

function createSprite(pixelRadius, reach, paint) {
  const half = Math.ceil(pixelRadius * reach) + 1;
  const canvas = document.createElement('canvas');
  canvas.width = half * 2;
  canvas.height = half * 2;
  const ctx = canvas.getContext('2d');
  ctx.translate(half, half);
  ctx.scale(pixelRadius, pixelRadius);
  paint(ctx);
  return { canvas, reach: half / pixelRadius };
}

/**
 * Paints one planet at the given size on screen (in real pixels).
 * `surface` turns with the planet; `shade` is drawn over it without turning.
 */
export function createPlanetSprites(level, pixelRadius) {
  const { draw, overflow, glows } = ART[level];
  const surface = createSprite(pixelRadius, overflow ? OVERFLOW_REACH : 1, (ctx) => {
    if (!overflow) clipToDisc(ctx);
    draw(ctx);
  });
  return { surface, shade: glows ? null : createSprite(pixelRadius, 1, drawShade) };
}
