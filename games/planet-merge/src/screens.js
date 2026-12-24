const element = (id) => document.getElementById(id);
const format = (score) => score.toLocaleString('en-US');

/** Title, pause and game over screens, and the pause button: HTML laid over the canvas. */
export class Screens {
  constructor({ onPlay, onPause, onResume, onToggleSound }) {
    this.root = element('screens');
    this.title = element('title-screen');
    this.pause = element('pause-screen');
    this.over = element('over-screen');
    this.pauseButton = element('pause-button');
    this.soundButtons = document.querySelectorAll('.sound-button');
    element('play-button').addEventListener('click', onPlay);
    element('again-button').addEventListener('click', onPlay);
    element('resume-button').addEventListener('click', onResume);
    this.pauseButton.addEventListener('click', onPause);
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

  hideAll() {
    this.title.hidden = true;
    this.pause.hidden = true;
    this.over.hidden = true;
    this.pauseButton.hidden = true;
  }

  showTitle(bestScore) {
    this.hideAll();
    element('title-best').textContent = bestScore > 0 ? `Best: ${format(bestScore)}` : '';
    this.title.hidden = false;
  }

  showPlaying() {
    this.hideAll();
    this.pauseButton.hidden = false;
  }

  showPaused() {
    this.hideAll();
    this.pause.hidden = false;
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
