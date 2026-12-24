import { CONTAINER, DROP_Y, PLANETS, VIEW } from './config.js';

const MAX_PIXEL_RATIO = 2;
const WALL_WIDTH = 8;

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
    if (game.heldLevel !== null) {
      this.drawAimLine(game.heldX);
      this.drawPlanet(game.heldLevel, game.heldX, DROP_Y, PLANETS[game.heldLevel].radius);
    }
    for (const { level, body, radius, previousX, previousY } of game.planets) {
      const x = previousX + (body.position.x - previousX) * alpha;
      const y = previousY + (body.position.y - previousY) * alpha;
      this.drawPlanet(level, x, y, radius);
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

  drawPlanet(level, x, y, radius) {
    const { ctx } = this;
    const { color } = PLANETS[level];
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}
