import { STEP_MS } from './config.js';
import { Effects } from './effects.js';
import { Game } from './game.js';
import { attachInput } from './input.js';
import { Music } from './music.js';
import { isRewardedAdAvailable, showRewardedAd } from './portal.js';
import { Renderer } from './renderer.js';
import { Screens } from './screens.js';
import { SoundPlayer } from './sound.js';
import {
  loadBestScore,
  loadMusicEnabled,
  loadSoundEnabled,
  saveBestScore,
  saveMusicEnabled,
  saveSoundEnabled,
} from './storage.js';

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
const music = new Music({ enabled: loadMusicEnabled() });
const screens = new Screens({
  onPlay: startGame,
  onPause: pauseGame,
  onResume: resumeGame,
  onToggleSound: toggleSound,
  onToggleMusic: toggleMusic,
  onUndo: undoDrop,
  onClearSmall: clearSmallPlanets,
  onRescue: rescueGame,
  onDeclineRescue: endGame,
});

let game = null; // null while the title screen is showing
let paused = false;
let adRunning = false;
let bestScore = loadBestScore();
let bestBeforeGame = bestScore;
let lastTime = performance.now();
let unsimulated = 0;

function startGame() {
  sound.unlock();
  music.start(sound.ctx);
  game = new Game();
  effects.clear();
  bestBeforeGame = bestScore;
  unsimulated = 0;
  screens.showPlaying();
}

function pauseGame() {
  if (!game || game.over || paused || adRunning) return;
  paused = true;
  sound.suspend();
  screens.showPaused();
}

function pauseIfHidden() {
  if (document.hidden) pauseGame();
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

function toggleMusic() {
  music.setEnabled(!music.enabled);
  saveMusicEnabled(music.enabled);
  screens.setMusic(music.enabled);
}

/** Stops the game for an ad. The result is whether the player earned the reward. */
async function watchAd() {
  adRunning = true;
  sound.suspend();
  let rewarded = false;
  try {
    rewarded = await showRewardedAd();
  } catch {
    // An ad that fails to play gives no reward, and the game goes on without it.
  }
  adRunning = false;
  sound.unlock();
  return rewarded;
}

async function undoDrop() {
  if (adRunning || !game.canUndo) return;
  if (game.undosLeft === 0) {
    if (!isRewardedAdAvailable() || !(await watchAd())) return;
    game.undosLeft++;
  }
  game.undo();
  unsimulated = 0;
  playEvents();
  updateBestScore();
  pauseIfHidden();
}

async function clearSmallPlanets() {
  if (adRunning || !game.canClearSmall || !isRewardedAdAvailable()) return;
  if (!(await watchAd())) return;
  game.clearSmall();
  unsimulated = 0;
  playEvents();
  pauseIfHidden();
}

const canOfferRescue = () => !game.rescueUsed && isRewardedAdAvailable();

async function rescueGame() {
  if (adRunning) return;
  if (!(await watchAd())) {
    endGame();
    return;
  }
  game.rescue();
  unsimulated = 0;
  screens.showPlaying();
  playEvents();
  pauseIfHidden();
}

function playEvents() {
  for (const event of game.takeEvents()) {
    effects.handle(event);
    // The sad tune waits until the game is really over.
    if (event.type !== 'over' || !canOfferRescue()) sound.play(event);
  }
}

/** Saved as it happens, so closing the page in the middle of a game does not lose it. */
function updateBestScore() {
  // Not simply the highest seen: an undo also takes back a best score it had made.
  const best = Math.max(bestBeforeGame, game.score);
  if (best === bestScore) return;
  bestScore = best;
  saveBestScore(bestScore);
}

function stepGame() {
  game.step();
  playEvents();
  if (game.blackHole) effects.holdShake(BLACK_HOLE_SHAKE);
  updateBestScore();
  if (game.over) setTimeout(offerRescueOrEnd, GAME_OVER_DELAY_MS);
}

function offerRescueOrEnd() {
  if (canOfferRescue()) screens.showRescueOffer();
  else showGameOver();
}

/** The player turned the second chance down, or its ad did not play. */
function endGame() {
  if (adRunning) return;
  sound.play({ type: 'over' });
  showGameOver();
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
    if (!paused && !adRunning) {
      if (!game.over) unsimulated += elapsed;
      while (unsimulated >= STEP_MS && !game.over) {
        stepGame();
        unsimulated -= STEP_MS;
      }
      effects.update(elapsed);
    }
    const alpha = game.over ? 1 : unsimulated / STEP_MS;
    const { undosLeft, canUndo, clearsLeft, canClearSmall } = game;
    const adAvailable = isRewardedAdAvailable();
    screens.setUndo({ undosLeft, canUndo, adAvailable });
    screens.setClearSmall({ clearsLeft, canClearSmall, adAvailable });
    renderer.drawGame({ game, effects, bestScore, alpha, time, paused });
  }
  requestAnimationFrame(frame);
}

attachInput(canvas, {
  onAim: (screenX) => {
    if (!paused) game?.aim(renderer.screenToWorldX(screenX));
  },
  onDrop: () => {
    if (paused || adRunning || !game) return;
    // Phones can stop the sound on their own, for example after a call. This restarts it.
    sound.unlock();
    game.drop();
  },
});
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  pauseIfHidden();
  // After a game there is nothing to pause, but the music must not play on in the background.
  if (document.hidden) sound.suspend();
  else if (game?.over && !adRunning) sound.unlock();
});

resize();
screens.setSound(sound.enabled);
screens.setMusic(music.enabled);
screens.showTitle(bestScore);
requestAnimationFrame(frame);
