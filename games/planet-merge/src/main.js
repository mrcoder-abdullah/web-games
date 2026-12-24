import { STEP_MS } from './config.js';
import { Game } from './game.js';
import { attachInput } from './input.js';
import { Renderer } from './renderer.js';

// Longest stretch of time one frame may simulate. Browsers stop sending frames to a
// hidden tab, so this keeps the game paused there instead of rushing to catch up.
const MAX_FRAME_MS = 100;

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const game = new Game();

attachInput(canvas, {
  onAim: (screenX) => game.aim(renderer.screenToWorldX(screenX)),
  onDrop: () => game.drop(),
});
window.addEventListener('resize', () => renderer.resize());

let lastTime = performance.now();
let unsimulated = 0;

function frame(time) {
  unsimulated += Math.min(MAX_FRAME_MS, Math.max(0, time - lastTime));
  lastTime = time;
  while (unsimulated >= STEP_MS) {
    game.step();
    unsimulated -= STEP_MS;
  }
  renderer.draw(game, unsimulated / STEP_MS);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
