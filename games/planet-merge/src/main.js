import { STEP_MS } from './config.js';
import { Game } from './game.js';
import { attachInput } from './input.js';
import { Renderer } from './renderer.js';
import { Screens } from './screens.js';
import { loadBestScore, saveBestScore } from './storage.js';

// Longest stretch of time one frame may simulate. Browsers stop sending frames to a
// hidden tab, so this keeps the game paused there instead of rushing to catch up.
const MAX_FRAME_MS = 100;

// Pause before the game over screen, to show which planet crossed the line and to keep
// a player who is clicking fast from hitting "Play again" by accident.
const GAME_OVER_DELAY_MS = 900;

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const screens = new Screens({ onPlay: startGame });

let game = null; // null while the title screen is showing
let bestScore = loadBestScore();
let bestBeforeGame = bestScore;
let lastTime = performance.now();
let unsimulated = 0;

function startGame() {
  game = new Game();
  bestBeforeGame = bestScore;
  unsimulated = 0;
  screens.hideAll();
}

function stepGame() {
  game.step();
  // Saved as it happens, so closing the page in the middle of a game does not lose it.
  if (game.score > bestScore) {
    bestScore = game.score;
    saveBestScore(bestScore);
  }
  if (game.over) setTimeout(showGameOver, GAME_OVER_DELAY_MS);
}

function showGameOver() {
  const isNewBest = game.score > bestBeforeGame;
  screens.showGameOver({ score: game.score, bestScore, isNewBest });
}

function resize() {
  renderer.resize();
  screens.place(renderer);
}

function frame(time) {
  const elapsed = Math.min(MAX_FRAME_MS, Math.max(0, time - lastTime));
  lastTime = time;
  if (game === null) {
    renderer.drawTitle(time);
  } else {
    if (!game.over) unsimulated += elapsed;
    while (unsimulated >= STEP_MS && !game.over) {
      stepGame();
      unsimulated -= STEP_MS;
    }
    renderer.drawGame(game, bestScore, game.over ? 1 : unsimulated / STEP_MS);
  }
  requestAnimationFrame(frame);
}

attachInput(canvas, {
  onAim: (screenX) => game?.aim(renderer.screenToWorldX(screenX)),
  onDrop: () => game?.drop(),
});
window.addEventListener('resize', resize);

resize();
screens.showTitle(bestScore);
requestAnimationFrame(frame);
