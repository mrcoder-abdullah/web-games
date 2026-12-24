// The space behind the game: nebulas, far galaxies and planets, and stars, all drifting at
// their own slow speed. Everything but the stars is painted once per screen size and then
// only moved around, because painting it every frame is too slow for phones.

const TAU = Math.PI * 2;
const SPACE_COLOR = '#0b1026';

const STAR_COUNT = 90;
// Screen widths per millisecond for the nearest stars: about two minutes to cross.
const STAR_SPEED = 1 / 120000;

// The nebula picture is a little wider than the screen and sways from side to side.
const NEBULA_SPARE_WIDTH = 0.16;
const NEBULA_SWAY_MS = 240000;

// Positions are fractions of the picture, sizes fractions of its longer side.
const NEBULA_CLOUDS = [
  { x: 0.1, y: 0.12, size: 0.42, color: '96, 62, 190', strength: 0.3 },
  { x: 0.34, y: 0.02, size: 0.3, color: '170, 60, 150', strength: 0.17 },
  { x: 0.02, y: 0.36, size: 0.26, color: '40, 90, 200', strength: 0.2 },
  { x: 0.95, y: 0.6, size: 0.4, color: '24, 110, 150', strength: 0.24 },
  { x: 0.8, y: 0.86, size: 0.36, color: '80, 60, 190', strength: 0.26 },
  { x: 0.98, y: 0.95, size: 0.22, color: '180, 70, 130', strength: 0.15 },
  { x: 0.3, y: 0.97, size: 0.28, color: '30, 80, 170', strength: 0.18 },
];

// Sizes are fractions of the screen's shorter side, speeds are screens per millisecond.
// Dull colours, no faces and hardly any contrast, so they are never mistaken for planets
// in the game.
const FAR_OPACITY = 0.75;
const FAR_OBJECTS = [
  { paint: paintGalaxy, x: 0.78, y: 0.045, size: 0.13, speed: 1 / 700000, colors: ['255, 226, 200', '150, 160, 255'], tilt: -0.5 },
  { paint: paintGalaxy, x: 0.16, y: 0.955, size: 0.1, speed: 1 / 800000, colors: ['210, 230, 255', '200, 130, 220'], tilt: 0.7 },
  { paint: paintFarPlanet, x: 0.42, y: 0.16, size: 0.07, speed: 1 / 420000, colors: ['#4b5594', '#1c2350'], ring: true },
  { paint: paintFarPlanet, x: 0.08, y: 0.24, size: 0.045, speed: 1 / 520000, colors: ['#6a4a78', '#241a44'] },
  { paint: paintFarPlanet, x: 0.88, y: 0.94, size: 0.09, speed: 1 / 360000, colors: ['#2f6076', '#121f42'] },
];

function createCanvas(width, height, options) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return { canvas, ctx: canvas.getContext('2d', options) };
}

/** The nebulas are blurry, so sharp screens do not need more detail than others. */
function paintNebulas(width, height, pixelRatio) {
  const { canvas, ctx } = createCanvas(
    (width * (1 + NEBULA_SPARE_WIDTH)) / pixelRatio,
    height / pixelRatio,
    { alpha: false },
  );
  ctx.fillStyle = SPACE_COLOR;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const longest = Math.max(canvas.width, canvas.height);
  for (const { x, y, size, color, strength } of NEBULA_CLOUDS) {
    // Several overlapping puffs look like a cloud, one would look like a lamp.
    for (let i = 0; i < 5; i++) {
      const angle = i * 2.4 + x * 9;
      const distance = i === 0 ? 0 : size * 0.32 * longest;
      const centreX = x * canvas.width + Math.cos(angle) * distance;
      const centreY = y * canvas.height + Math.sin(angle) * distance * 0.7;
      const radius = size * longest * (i === 0 ? 0.62 : 0.3 + (i % 3) * 0.1);
      const glow = ctx.createRadialGradient(centreX, centreY, 0, centreX, centreY, radius);
      glow.addColorStop(0, `rgba(${color}, ${strength * 0.5})`);
      glow.addColorStop(0.5, `rgba(${color}, ${strength * 0.2})`);
      glow.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(centreX - radius, centreY - radius, radius * 2, radius * 2);
    }
  }
  return canvas;
}

/** Paints around the middle of the canvas, within `radius` of it. */
function paintGalaxy(ctx, radius, { colors: [core, arms], tilt }) {
  ctx.rotate(tilt);
  ctx.scale(1, 0.42);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  glow.addColorStop(0, `rgba(${core}, 0.42)`);
  glow.addColorStop(0.2, `rgba(${core}, 0.2)`);
  glow.addColorStop(0.55, `rgba(${arms}, 0.09)`);
  glow.addColorStop(1, `rgba(${arms}, 0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  const dots = 260;
  for (let i = 0; i < dots; i++) {
    const along = i / dots;
    const scatter = Math.sin(i * 12.9898) * 0.35;
    const angle = along * 5.2 + (i % 2) * Math.PI + scatter;
    const distance = radius * (0.16 + along * 0.76);
    ctx.fillStyle = `rgba(${along < 0.3 ? core : arms}, ${0.16 * (1 - along)})`;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, radius * 0.05, 0, TAU);
    ctx.fill();
  }
}

function paintFarPlanet(ctx, radius, { colors: [light, dark], ring }) {
  const body = ring ? radius * 0.55 : radius * 0.95;
  const ringPart = (from, to) => {
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.95, radius * 0.24, -0.35, from, to);
    ctx.strokeStyle = 'rgba(130, 140, 200, 0.45)';
    ctx.lineWidth = radius * 0.09;
    ctx.stroke();
  };
  if (ring) ringPart(Math.PI, TAU);
  const shade = ctx.createRadialGradient(-body * 0.5, -body * 0.5, 0, 0, 0, body * 1.25);
  shade.addColorStop(0, light);
  shade.addColorStop(0.85, dark);
  shade.addColorStop(1, dark);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(0, 0, body, 0, TAU);
  ctx.fill();
  if (ring) ringPart(0, Math.PI);
}

export class Background {
  constructor() {
    // Positions are fractions of the screen, so the stars fit any size.
    this.stars = Array.from({ length: STAR_COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      depth: 0.25 + Math.random() * 0.75,
      phase: Math.random() * TAU,
    }));
  }

  /** All sizes here are in screen pixels, not world units. */
  resize(width, height, pixelRatio) {
    this.width = width;
    this.height = height;
    this.pixelRatio = pixelRatio;
    this.nebulas = paintNebulas(width, height, pixelRatio);
    this.farObjects = FAR_OBJECTS.map((object) => {
      const radius = Math.min(width, height) * object.size;
      const { canvas, ctx } = createCanvas(radius * 2, radius * 2);
      ctx.translate(canvas.width / 2, canvas.height / 2);
      object.paint(ctx, radius, object);
      return { ...object, canvas, radius };
    });
  }

  draw(ctx, time) {
    const { width, height } = this;
    const spare = width * NEBULA_SPARE_WIDTH;
    const sway = (Math.sin((time / NEBULA_SWAY_MS) * TAU) - 1) / 2;
    // Covers the whole screen, so nothing has to be cleared first.
    ctx.drawImage(this.nebulas, sway * spare, 0, width + spare, height);
    this.drawStars(ctx, time);
    ctx.globalAlpha = FAR_OPACITY;
    for (const { canvas, radius, x, y, speed } of this.farObjects) {
      // Leaves completely on one side before coming back on the other.
      const track = width + radius * 2;
      const left = (x * width + radius + time * speed * width) % track;
      ctx.drawImage(canvas, left - radius * 2, y * height - radius);
    }
    ctx.globalAlpha = 1;
  }

  drawStars(ctx, time) {
    const { width, height, pixelRatio } = this;
    ctx.fillStyle = '#cfd8ff';
    for (const { x, y, depth, phase } of this.stars) {
      const size = (0.6 + depth * 1.2) * pixelRatio;
      const left = ((x + time * STAR_SPEED * depth) % 1) * width;
      ctx.globalAlpha = depth * (0.55 + 0.25 * Math.sin(time / 900 + phase));
      ctx.beginPath();
      ctx.arc(left, y * height, size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
