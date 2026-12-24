// The only file that talks to the game portal. There is no ad SDK yet: showRewardedAd()
// gives the reward straight away, so the whole flow can be played and tested. The real
// ads will go in here, and nothing else in the game has to change.

// For testing: opening the game with ?ads=off behaves as if there were no ads.
const adsAvailable = new URLSearchParams(window.location.search).get('ads') !== 'off';

/** False means every offer to watch an ad must stay hidden. */
export function isRewardedAdAvailable() {
  return adsAvailable;
}

/** Shows an ad. The result is true only if it was watched and the player earned the reward. */
export async function showRewardedAd() {
  return isRewardedAdAvailable();
}
