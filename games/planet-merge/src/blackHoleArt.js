import { BLACK_HOLE } from './config.js';

const TAU = Math.PI * 2;
const CORE_RADIUS = 46;
const OPEN_STEPS = 24;
const CLOSE_STEPS = 18;
const DISK_TILT = -0.3;

/** 0 when closed, 1 when fully open, with a small overshoot as it opens. */
export function holeOpenness(age) {
  const opening = Math.min(1, age / OPEN_STEPS);
  const closing = Math.min(1, Math.max(0, (BLACK_HOLE.totalSteps - age) / CLOSE_STEPS));
  return (opening + Math.sin(opening * Math.PI) * 0.35) * closing;
}

function glow(ctx) {
  const light = ctx.createRadialGradient(0, 0, 0.8, 0, 0, 4.6);
  light.addColorStop(0, 'rgba(190, 110, 255, 0.75)');
  light.addColorStop(0.35, 'rgba(110, 60, 220, 0.32)');
  light.addColorStop(1, 'rgba(60, 30, 160, 0)');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(0, 0, 4.6, 0, TAU);
  ctx.fill();
}

/** Curved streaks of light turning around the hole. */
function swirls(ctx, turn) {
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const radius = 1.45 + (i % 3) * 0.75;
    const start = (i / 9) * TAU + turn * (2.6 - radius * 0.45);
    ctx.beginPath();
    for (let j = 0; j <= 10; j++) {
      const angle = start + j * 0.1;
      const distance = radius * (1 - j * 0.022);
      ctx.lineTo(Math.cos(angle) * distance, Math.sin(angle) * distance);
    }
    ctx.strokeStyle = ['#ffb35c', '#d59bff', '#8fb0ff'][i % 3];
    ctx.globalAlpha = 0.75 - (i % 3) * 0.2;
    ctx.lineWidth = 0.13 - (i % 3) * 0.03;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function disk(ctx, startAngle, endAngle) {
  ctx.lineCap = 'butt';
  for (const [radius, width, color] of [
    [1.75, 0.5, 'rgba(255, 120, 50, 0.55)'],
    [1.6, 0.3, '#ffa647'],
    [1.45, 0.12, '#fff0c4'],
  ]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.27, DISK_TILT, startAngle, endAngle);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

export function drawBlackHole(ctx, x, y, age) {
  const size = CORE_RADIUS * holeOpenness(age);
  if (size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  glow(ctx);
  swirls(ctx, age * 0.09);
  disk(ctx, Math.PI, TAU);
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.fillStyle = '#05030f';
  ctx.fill();
  ctx.strokeStyle = '#ffe2a8';
  ctx.lineWidth = 0.09;
  ctx.stroke();
  disk(ctx, 0, Math.PI);
  ctx.restore();
}
