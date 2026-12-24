import { STEP_MS } from './config.js';
import { Effects } from './effects.js';
import { Game } from './game.js';
import { attachInput } from './input.js';
import { Renderer } from './renderer.js';
import { Screens } from './screens.js';
import { SoundPlayer } from './sound.js';
import { loadBestScore, loadSoundEnabled, saveBestScore, saveSoundEnabled } from './storage.js';

// Longest stretch of time one frame may simulate, so a slow moment does not make the
// game rush to catch up.
const MAX_FRAME_MS = 100;

// Pause before the game over screen, to show which planet crossed the line and to keep
// a player who is clicking fast from hitting "Play again" by accident.
const GAME_OVER_DELAY_MS = 900;

const BLACK_HOLE_SHAKE = 0.5;

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const effects = new Effects({
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
});
const sound = new SoundPlayer({ enabled: loadSoundEnabled() });
const screens = new Screens({
  onPlay: startGame,
  onPause: pauseGame,
  onResume: resumeGame,
  onToggleSound: toggleSound,
});

let game = null; // null while the title screen is showing
let paused = false;
let bestScore = loadBestScore();
let bestBeforeGame = bestScore;
let lastTime = performance.now();
let unsimulated = 0;

function startGame() {
  sound.unlock();
  game = new Game();
  bestBeforeGame = bestScore;
  unsimulated = 0;
  screens.showPlaying();
}

function pauseGame() {
  if (!game || game.over || paused) return;
  paused = true;
  sound.suspend();
  screens.showPaused();
}

function resumeGame() {
  paused = false;
  sound.unlock();
  screens.showPlaying();
}

function toggleSound() {
  sound.setEnabled(!sound.enabled);
  saveSoundEnabled(sound.enabled);
  screens.setSound(sound.enabled);
}

function stepGame() {
  game.step();
  for (const event of game.takeEvents()) {
    effects.handle(event);
    sound.play(event);
  }
  if (game.blackHole) effects.holdShake(BLACK_HOLE_SHAKE);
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
    if (!paused) {
      if (!game.over) unsimulated += elapsed;
      while (unsimulated >= STEP_MS && !game.over) {
        stepGame();
        unsimulated -= STEP_MS;
      }
      effects.update(elapsed);
    }
    const alpha = game.over ? 1 : unsimulated / STEP_MS;
    renderer.drawGame({ game, effects, bestScore, alpha, time, paused });
  }
  requestAnimationFrame(frame);
}

attachInput(canvas, {
  onAim: (screenX) => {
    if (!paused) game?.aim(renderer.screenToWorldX(screenX));
  },
  onDrop: () => {
    if (paused || !game) return;
    // Phones can stop the sound on their own, for example after a call. This restarts it.
    sound.unlock();
    game.drop();
  },
});
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseGame();
});

resize();
screens.setSound(sound.enabled);
screens.showTitle(bestScore);
requestAnimationFrame(frame);
