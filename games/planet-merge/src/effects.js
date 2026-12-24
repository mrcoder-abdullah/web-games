import { PLANETS, STEP_MS } from './config.js';
import { PLANET_COLORS } from './planetArt.js';

const TAU = Math.PI * 2;
const MAX_PARTICLES = 350;
const SHAKE_DISTANCE = 16;

// Merges from this level up are big enough to shake the screen a little.
const SHAKE_FROM_LEVEL = 7;

/** Everything that is only for show: particles, flashes, floating points and screen shake. */
export class Effects {
  constructor({ reducedMotion = false } = {}) {
    this.reducedMotion = reducedMotion;
    this.particles = [];
    this.flashes = [];
    this.popups = [];
    this.shake = 0;
  }

  handle(event) {
    const { type, x, y, level, points, multiplier } = event;
    if (type === 'merge') {
      const { radius } = PLANETS[level];
      this.burst(x, y, radius, 8 + level * 3, PLANET_COLORS[level]);
      this.flashes.push({ x, y, radius: radius * 1.5, age: 0, life: 260 });
      const color = multiplier > 1 ? '#ffd23c' : '#ffffff';
      this.popup(`+${points.toLocaleString('en-US')}`, x, y, 18 + level * 1.6, color, 900);
      if (level >= SHAKE_FROM_LEVEL) this.addShake(0.25 + (level - SHAKE_FROM_LEVEL) * 0.08);
    } else if (type === 'blackHoleStart') {
      this.burst(x, y, PLANETS.at(-1).radius, 60, ['#ffd23c', '#ff8a2a', '#c58bff', '#ffffff']);
      this.flashes.push({ x, y, radius: 420, age: 0, life: 500 });
      this.popup('Black Hole!', 230, y - 170, 46, '#e6c8ff', 2200);
      this.popup(`+${points.toLocaleString('en-US')}`, 230, y - 125, 36, '#ffd23c', 2200);
      this.addShake(1);
    } else if (type === 'blackHoleEnd') {
      this.burst(x, y, 20, 40, ['#c58bff', '#8fb0ff', '#ffffff']);
      this.flashes.push({ x, y, radius: 200, age: 0, life: 350 });
      this.addShake(0.5);
    } else if (type === 'over') {
      this.addShake(0.45);
    }
  }

  burst(x, y, radius, count, colors) {
    const room = MAX_PARTICLES - this.particles.length;
    for (let i = 0; i < Math.min(count, room); i++) {
      const angle = Math.random() * TAU;
      const speed = 0.05 + Math.random() * (0.12 + radius * 0.0016);
      this.particles.push({
        x: x + Math.cos(angle) * radius * 0.7,
        y: y + Math.sin(angle) * radius * 0.7,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed,
        size: 2 + Math.random() * (2 + radius * 0.035),
        color: colors[i % colors.length],
        age: 0,
        life: 380 + Math.random() * 380,
      });
    }
  }

  popup(text, x, y, size, color, life) {
    this.popups.push({ text, x, y, size, color, age: 0, life });
  }

  addShake(amount) {
    if (!this.reducedMotion) this.shake = Math.min(1, this.shake + amount);
  }

  /** Keeps the screen trembling at no less than `amount`, for as long as it is called. */
  holdShake(amount) {
    if (!this.reducedMotion) this.shake = Math.max(this.shake, amount);
  }

  update(elapsedMs) {
    const slowdown = 0.96 ** (elapsedMs / STEP_MS);
    for (const particle of this.particles) {
      particle.x += particle.speedX * elapsedMs;
      particle.y += particle.speedY * elapsedMs;
      particle.speedX *= slowdown;
      particle.speedY = particle.speedY * slowdown + 0.0001 * elapsedMs;
    }
    for (const name of ['particles', 'flashes', 'popups']) {
      for (const item of this[name]) item.age += elapsedMs;
      this[name] = this[name].filter(({ age, life }) => age < life);
    }
    this.shake = Math.max(0, this.shake - elapsedMs / 700);
  }

  /** How far to move the picture right now. Squared, so it fades out softly. */
  shakeOffset() {
    const reach = SHAKE_DISTANCE * this.shake ** 2;
    return { x: (Math.random() * 2 - 1) * reach, y: (Math.random() * 2 - 1) * reach };
  }

  draw(ctx, font) {
    for (const { x, y, radius, age, life } of this.flashes) {
      const progress = age / life;
      const size = radius * (0.6 + 0.4 * Math.sqrt(progress));
      const glow = ctx.createRadialGradient(x, y, 0, x, y, size);
      glow.addColorStop(0, `rgba(255, 255, 255, ${0.75 * (1 - progress)})`);
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, TAU);
      ctx.fill();
    }

    for (const { x, y, size, color, age, life } of this.particles) {
      const left = 1 - age / life;
      ctx.globalAlpha = Math.min(1, left * 2);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, size * (0.4 + 0.6 * left), 0, TAU);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const { text, x, y, size, color, age, life } of this.popups) {
      const progress = age / life;
      const grow = Math.min(1, 0.5 + age / 160);
      ctx.globalAlpha = Math.min(1, (1 - progress) * 2.5);
      ctx.font = `bold ${size * grow}px ${font}`;
      ctx.lineWidth = size * 0.2;
      ctx.strokeStyle = 'rgba(11, 16, 38, 0.85)';
      ctx.strokeText(text, x, y - progress * 34);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y - progress * 34);
    }
    ctx.globalAlpha = 1;
  }
}
