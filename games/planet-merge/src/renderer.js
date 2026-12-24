import { COMBO_WINDOW_STEPS, CONTAINER, DROP_Y, PLANETS, VIEW } from './config.js';
import { createPlanetSprites } from './planetArt.js';

const MAX_PIXEL_RATIO = 2;
const WALL_WIDTH = 8;
const FONT = 'ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';

const NEXT_PANEL = { x: 350, y: 10, width: 84, height: 74 };
const NEXT_SCALE = 0.5;

// The combo label stays a little longer than the combo itself, so there is time to read it.
const COMBO_LABEL_STEPS = COMBO_WINDOW_STEPS * 2;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
  }

  /** Fits the whole world on screen, centred, at the screen's own sharpness. */
  resize() {
    const { innerWidth, innerHeight } = window;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    this.canvas.width = Math.round(innerWidth * pixelRatio);
    this.canvas.height = Math.round(innerHeight * pixelRatio);
    this.pixelRatio = pixelRatio;
    this.scale = Math.min(innerWidth / VIEW.width, innerHeight / VIEW.height);
    this.offsetX = (innerWidth - VIEW.width * this.scale) / 2;
    this.offsetY = (innerHeight - VIEW.height * this.scale) / 2;
    // Sprites are made for one exact size, so they are repainted when first needed again.
    this.sprites = [];
  }

  screenToWorldX(screenX) {
    return (screenX - this.offsetX) / this.scale;
  }

  /** `alpha` (0 to 1) is how far we are between the last two physics steps. */
  draw(game, alpha) {
    const { ctx, pixelRatio, scale } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1026';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(
      scale * pixelRatio,
      0,
      0,
      scale * pixelRatio,
      this.offsetX * pixelRatio,
      this.offsetY * pixelRatio,
    );

    this.drawContainer();
    this.drawScore(game);
    this.drawNext(game.nextLevel);
    if (game.heldLevel !== null) {
      this.drawAimLine(game.heldX);
      this.drawPlanet(game.heldLevel, game.heldX, DROP_Y, PLANETS[game.heldLevel].radius);
    }
    // Biggest first, so Saturn's ring and the Sun's glow never cover a smaller planet.
    const backToFront = [...game.planets].sort((a, b) => b.level - a.level);
    for (const planet of backToFront) {
      const { position, angle } = planet.body;
      const x = planet.previousX + (position.x - planet.previousX) * alpha;
      const y = planet.previousY + (position.y - planet.previousY) * alpha;
      const turn = planet.previousAngle + (angle - planet.previousAngle) * alpha;
      this.drawPlanet(planet.level, x, y, planet.radius, turn);
    }
  }

  drawContainer() {
    const { ctx } = this;
    const { left, right, top, bottom } = CONTAINER;
    const half = WALL_WIDTH / 2;
    ctx.fillStyle = '#141b3d';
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

  drawText(text, x, y, size, color, align = 'left') {
    const { ctx } = this;
    ctx.font = `bold ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  drawScore(game) {
    const left = CONTAINER.left - WALL_WIDTH / 2;
    this.drawText('SCORE', left, 26, 13, '#8f9be0');
    this.drawText(game.score.toLocaleString('en-US'), left, 58, 32, '#ffffff');
    if (game.comboMultiplier > 1 && game.stepsSinceMerge < COMBO_LABEL_STEPS) {
      this.drawText(`Combo x${game.comboMultiplier}`, left, 80, 16, '#ffd23c');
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
    this.drawPlanet(level, x + width / 2, y + 46, PLANETS[level].radius * NEXT_SCALE);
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
    this.sprites[level] ??= createPlanetSprites(
      level,
      PLANETS[level].radius * this.scale * this.pixelRatio,
    );
    const { surface, shade } = this.sprites[level];
    ctx.save();
    ctx.translate(x, y);
    const size = surface.reach * radius;
    ctx.rotate(angle);
    ctx.drawImage(surface.canvas, -size, -size, size * 2, size * 2);
    if (shade) {
      ctx.rotate(-angle);
      ctx.drawImage(shade.canvas, -size, -size, size * 2, size * 2);
    }
    ctx.restore();
  }
}
