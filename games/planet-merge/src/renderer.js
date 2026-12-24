import { drawBlackHole, holeOpenness } from './blackHoleArt.js';
import {
  COMBO_WINDOW_STEPS,
  CONTAINER,
  DANGER_LIMIT_STEPS,
  DANGER_Y,
  DROP_Y,
  PLANETS,
  VIEW,
} from './config.js';
import { pathIntoHole } from './game.js';
import { createPlanetSprites } from './planetArt.js';

const MAX_PIXEL_RATIO = 2;
const WALL_WIDTH = 8;
const FONT = 'ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';

const NEXT_PANEL = { x: 224, y: 10, width: 84, height: 74 };
const NEXT_SCALE = 0.62;
const NEXT_MAX_RADIUS = 23; // so an Earth does not cover the label

// The combo label stays a little longer than the combo itself, so there is time to read it.
const COMBO_LABEL_STEPS = COMBO_WINDOW_STEPS * 2;

// Planets only passing the danger line are gone well before this, so they cause no warning.
const DANGER_WARNING_STEPS = 45;

// Steps the next planet takes to grow into view above the container.
const HELD_GROW_STEPS = 12;

const STAR_COUNT = 90;
// Screen widths per millisecond for the nearest stars: about two minutes to cross.
const STAR_SPEED = 1 / 120000;

const TITLE_PLANETS = [
  { level: 8, x: 230, y: 400, radius: 80 },
  { level: 5, x: 84, y: 330, radius: 46 },
  { level: 3, x: 366, y: 306, radius: 32 },
  { level: 6, x: 378, y: 478, radius: 44 },
  { level: 1, x: 108, y: 484, radius: 20 },
  { level: 4, x: 210, y: 524, radius: 26 },
];

/** 0 while a planet is safe, rising to 1 when its time above the danger line runs out. */
function warningLevel({ stepsInDanger }) {
  const progress =
    (stepsInDanger - DANGER_WARNING_STEPS) / (DANGER_LIMIT_STEPS - DANGER_WARNING_STEPS);
  return Math.min(1, Math.max(0, progress));
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    // Positions are fractions of the screen, so the stars fit any size.
    this.stars = Array.from({ length: STAR_COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      depth: 0.25 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
    }));
    this.resize();
  }

  /** Fits the whole world on screen, centred, at the screen's own sharpness. */
  resize() {
    // The canvas fills the page. window.innerWidth is not reliable on phones, where it
    // grows if anything on the page is wider than the screen.
    const { clientWidth, clientHeight } = this.canvas;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    this.canvas.width = Math.round(clientWidth * pixelRatio);
    this.canvas.height = Math.round(clientHeight * pixelRatio);
    this.pixelRatio = pixelRatio;
    this.scale = Math.min(clientWidth / VIEW.width, clientHeight / VIEW.height);
    this.offsetX = (clientWidth - VIEW.width * this.scale) / 2;
    this.offsetY = (clientHeight - VIEW.height * this.scale) / 2;
    // Sprites are made for one exact size, so a new size needs new ones.
    this.sprites = [];
  }

  screenToWorldX(screenX) {
    return (screenX - this.offsetX) / this.scale;
  }

  /** Clears the screen, draws the stars and switches to world units. */
  beginFrame(time) {
    this.prepareOneSprite();
    const { ctx, pixelRatio, scale } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1026';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawStars(time);
    ctx.setTransform(
      scale * pixelRatio,
      0,
      0,
      scale * pixelRatio,
      this.offsetX * pixelRatio,
      this.offsetY * pixelRatio,
    );
  }

  drawTitle(time) {
    this.beginFrame(time);
    TITLE_PLANETS.forEach(({ level, x, y, radius }, i) => {
      const phase = time / 1100 + i * 1.7;
      this.drawPlanet(level, x, y + Math.sin(phase) * 7, radius, Math.sin(phase * 0.7) * 0.12);
    });
  }

  /** `alpha` (0 to 1) is how far we are between the last two physics steps. */
  drawGame({ game, effects, bestScore, alpha, time, paused }) {
    const { ctx } = this;
    this.beginFrame(time);
    const shake = paused ? { x: 0, y: 0 } : effects.shakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);
    this.drawContainer();
    this.drawDangerLine(game);
    if (game.heldLevel !== null) {
      this.drawAimLine(game.heldX);
      const size = Math.min(1, 0.4 + (game.stepsHeld + alpha) / HELD_GROW_STEPS);
      this.drawPlanet(game.heldLevel, game.heldX, DROP_Y, PLANETS[game.heldLevel].radius * size);
    }
    // Biggest first, so Saturn's ring and the Sun's glow never cover a smaller planet.
    const backToFront = [...game.planets].sort((a, b) => b.level - a.level);
    for (const planet of backToFront) {
      const { position, angle } = planet.body;
      const x = planet.previousX + (position.x - planet.previousX) * alpha;
      const y = planet.previousY + (position.y - planet.previousY) * alpha;
      const turn = planet.previousAngle + (angle - planet.previousAngle) * alpha;
      this.drawPlanet(planet.level, x, y, planet.radius, turn);
      this.drawWarning(planet, x, y);
    }
    this.drawSafeDrops(game);
    if (game.blackHole) this.drawHole(game.blackHole, alpha);
    effects.draw(ctx, FONT);
    ctx.restore();

    // Drawn last and without the shake, so the score can always be read.
    this.drawScore(game, bestScore);
    this.drawNext(game.nextLevel);
  }

  drawHole(hole, alpha) {
    const { ctx } = this;
    const age = hole.age - 1 + alpha;
    // Dim everything else, so the hole stands out.
    ctx.fillStyle = `rgba(8, 3, 24, ${0.5 * Math.min(1, holeOpenness(age))})`;
    ctx.fillRect(-2000, -2000, 5000, 5000);
    drawBlackHole(ctx, hole.x, hole.y, age);
    for (const captured of hole.captured) {
      const { x, y, radius, angle } = pathIntoHole(hole, captured, captured.age - 1 + alpha);
      this.drawPlanet(captured.level, x, y, radius, angle);
    }
  }

  drawStars(time) {
    const { ctx } = this;
    const { width, height } = this.canvas;
    ctx.fillStyle = '#cfd8ff';
    for (const { x, y, depth, phase } of this.stars) {
      const size = (0.6 + depth * 1.2) * this.pixelRatio;
      const left = ((x + time * STAR_SPEED * depth) % 1) * width;
      ctx.globalAlpha = depth * (0.55 + 0.25 * Math.sin(time / 900 + phase));
      ctx.beginPath();
      ctx.arc(left, y * height, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawContainer() {
    const { ctx } = this;
    const { left, right, top, bottom } = CONTAINER;
    const half = WALL_WIDTH / 2;
    ctx.fillStyle = 'rgba(24, 32, 74, 0.8)';
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.beginPath();
    ctx.moveTo(left - half, top);
    ctx.lineTo(left - half, bottom + half);
    ctx.lineTo(right + half, bottom + half);
    ctx.lineTo(right + half, top);
    ctx.strokeStyle = '#6f7fd8';
    ctx.lineWidth = WALL_WIDTH;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  drawDangerLine(game) {
    const { ctx } = this;
    const { safeDrops } = game;
    const warning = Math.max(0, ...game.planets.map(warningLevel));
    ctx.beginPath();
    ctx.moveTo(CONTAINER.left + 6, DANGER_Y);
    ctx.lineTo(CONTAINER.right - 6, DANGER_Y);
    ctx.strokeStyle =
      safeDrops > 0 ? 'rgba(110, 230, 150, 0.8)' : `rgba(255, 90, 100, ${0.4 + warning * 0.6})`;
    ctx.lineWidth = 2 + warning * 2;
    ctx.setLineDash([12, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /** Outlined and drawn over the planets, because the pile is high when this shows. */
  drawSafeDrops({ safeDrops }) {
    if (safeDrops === 0) return;
    const { ctx } = this;
    const text = safeDrops === 1 ? '1 safe drop' : `${safeDrops} safe drops`;
    const x = (CONTAINER.left + CONTAINER.right) / 2;
    const y = CONTAINER.top - 5;
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0b1026';
    ctx.strokeText(text, x, y);
    this.drawText(text, x, y, 17, '#8ff0ae', 'center');
  }

  /** Red outline that gets stronger as a planet runs out of time above the danger line. */
  drawWarning(planet, x, y) {
    const warning = warningLevel(planet);
    if (warning === 0) return;
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 70, 85, ${0.3 + warning * 0.7})`;
    ctx.lineWidth = 2 + warning * 4;
    ctx.stroke();
  }

  drawText(text, x, y, size, color, align = 'left') {
    const { ctx } = this;
    ctx.font = `bold ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  drawScore(game, bestScore) {
    const left = CONTAINER.left - WALL_WIDTH / 2;
    this.drawText('SCORE', left, 26, 13, '#8f9be0');
    this.drawText(game.score.toLocaleString('en-US'), left, 58, 32, '#ffffff');
    this.drawText(`BEST ${bestScore.toLocaleString('en-US')}`, left, 80, 14, '#8f9be0');
    if (game.comboMultiplier > 1 && game.stepsSinceMerge < COMBO_LABEL_STEPS) {
      this.drawText(`Combo x${game.comboMultiplier}`, left + 62, 26, 16, '#ffd23c');
    }
  }

  drawNext(level) {
    const { ctx } = this;
    const { x, y, width, height } = NEXT_PANEL;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 14);
    ctx.fillStyle = '#141b3d';
    ctx.fill();
    this.drawText('NEXT', x + width / 2, y + 18, 13, '#8f9be0', 'center');
    const radius = Math.min(PLANETS[level].radius * NEXT_SCALE, NEXT_MAX_RADIUS);
    this.drawPlanet(level, x + width / 2, y + 47, radius);
  }

  drawAimLine(x) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(x, DROP_Y);
    ctx.lineTo(x, CONTAINER.bottom);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawPlanet(level, x, y, radius, angle = 0) {
    const { ctx } = this;
    const { surface, shade } = this.spritesFor(level);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    this.stamp(surface, radius);
    if (shade) {
      ctx.rotate(-angle);
      this.stamp(shade, radius);
    }
    ctx.restore();
  }

  spritesFor(level) {
    this.sprites[level] ??= createPlanetSprites(
      level,
      PLANETS[level].radius * this.scale * this.pixelRatio,
    );
    return this.sprites[level];
  }

  /** Paints sprites ahead of time, one per frame, so a new planet never causes a hitch. */
  prepareOneSprite() {
    const missing = PLANETS.findIndex((_, level) => !this.sprites[level]);
    if (missing !== -1) this.spritesFor(missing);
  }

  stamp({ canvas, reach }, radius) {
    const size = reach * radius;
    this.ctx.drawImage(canvas, -size, -size, size * 2, size * 2);
  }
}
