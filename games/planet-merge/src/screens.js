import { RESCUE } from './config.js';

const element = (id) => document.getElementById(id);
const format = (score) => score.toLocaleString('en-US');

/** All screens and the buttons shown during play: HTML laid over the canvas. */
export class Screens {
  constructor({ onPlay, onPause, onResume, onToggleSound, onUndo, onRescue, onDeclineRescue }) {
    this.root = element('screens');
    this.title = element('title-screen');
    this.pause = element('pause-screen');
    this.rescue = element('rescue-screen');
    this.over = element('over-screen');
    this.playButtons = element('play-buttons');
    this.undoButton = element('undo-button');
    this.undoBadge = element('undo-badge');
    this.soundButtons = document.querySelectorAll('.sound-button');
    element('play-button').addEventListener('click', onPlay);
    element('again-button').addEventListener('click', onPlay);
    element('resume-button').addEventListener('click', onResume);
    element('pause-button').addEventListener('click', onPause);
    element('rescue-button').addEventListener('click', onRescue);
    element('decline-button').addEventListener('click', onDeclineRescue);
    element('rescue-text').textContent =
      `Clear the ${RESCUE.removedPlanets} highest planets and get ${RESCUE.safeDrops} safe drops`;
    this.undoButton.addEventListener('click', onUndo);
    for (const button of this.soundButtons) button.addEventListener('click', onToggleSound);
  }

  /** Lines the screens up with the world drawn on the canvas. */
  place({ offsetX, offsetY, scale }) {
    this.root.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
  }

  setSound(enabled) {
    for (const button of this.soundButtons) {
      button.textContent = enabled ? 'Sound: on' : 'Sound: off';
    }
  }

  /** Called every frame, so it only touches the page when something changed. */
  setUndo({ undosLeft, canUndo, adAvailable }) {
    const state = `${undosLeft} ${canUndo} ${adAvailable}`;
    if (state === this.undoState) return;
    this.undoState = state;
    const needsAd = undosLeft === 0;
    this.undoButton.hidden = needsAd && !adAvailable;
    this.undoButton.disabled = !canUndo;
    this.undoButton.setAttribute(
      'aria-label',
      needsAd ? 'Watch an ad to undo the last drop' : `Undo the last drop, ${undosLeft} left`,
    );
    this.undoBadge.textContent = needsAd ? 'AD' : undosLeft;
    this.undoBadge.classList.toggle('ad', needsAd);
  }

  hideAll() {
    for (const part of [this.title, this.pause, this.rescue, this.over, this.playButtons]) {
      part.hidden = true;
    }
  }

  showTitle(bestScore) {
    this.hideAll();
    element('title-best').textContent = bestScore > 0 ? `Best: ${format(bestScore)}` : '';
    this.title.hidden = false;
  }

  showPlaying() {
    this.hideAll();
    this.playButtons.hidden = false;
  }

  showPaused() {
    this.hideAll();
    this.pause.hidden = false;
  }

  showRescueOffer() {
    this.hideAll();
    this.rescue.hidden = false;
  }

  showGameOver({ score, bestScore, isNewBest }) {
    this.hideAll();
    element('over-score').textContent = format(score);
    element('over-new-best').hidden = !isNewBest;
    element('over-best').hidden = isNewBest;
    element('over-best').textContent = `Best: ${format(bestScore)}`;
    this.over.hidden = false;
  }
}
