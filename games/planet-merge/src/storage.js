const BEST_SCORE_KEY = 'planet-merge.bestScore';
const SOUND_KEY = 'planet-merge.sound';
const MUSIC_KEY = 'planet-merge.music';

// Storage can be blocked or full (private windows, portal frames). The game must still
// work then, just without remembering anything after the page is closed.

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing useful to do.
  }
}

export function loadBestScore() {
  const saved = Number(read(BEST_SCORE_KEY));
  return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
}

export function saveBestScore(score) {
  write(BEST_SCORE_KEY, String(score));
}

export function loadSoundEnabled() {
  return read(SOUND_KEY) !== 'off';
}

export function saveSoundEnabled(enabled) {
  write(SOUND_KEY, enabled ? 'on' : 'off');
}

export function loadMusicEnabled() {
  return read(MUSIC_KEY) !== 'off';
}

export function saveMusicEnabled(enabled) {
  write(MUSIC_KEY, enabled ? 'on' : 'off');
}
