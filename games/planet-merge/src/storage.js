const BEST_SCORE_KEY = 'planet-merge.bestScore';

// Storage can be blocked or full (private windows, portal frames). The game must still
// work then, just without remembering the best score.

export function loadBestScore() {
  try {
    const saved = Number(localStorage.getItem(BEST_SCORE_KEY));
    return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score) {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // Nothing useful to do: the best score still counts until the page is closed.
  }
}
