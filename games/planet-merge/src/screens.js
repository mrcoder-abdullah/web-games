const element = (id) => document.getElementById(id);
const format = (score) => score.toLocaleString('en-US');

/** The title and game over screens: plain HTML laid over the canvas. */
export class Screens {
  constructor({ onPlay }) {
    this.root = element('screens');
    this.title = element('title-screen');
    this.over = element('over-screen');
    element('play-button').addEventListener('click', onPlay);
    element('again-button').addEventListener('click', onPlay);
  }

  /** Lines the screens up with the world drawn on the canvas. */
  place({ offsetX, offsetY, scale }) {
    this.root.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
  }

  hideAll() {
    this.title.hidden = true;
    this.over.hidden = true;
  }

  showTitle(bestScore) {
    this.hideAll();
    element('title-best').textContent = bestScore > 0 ? `Best: ${format(bestScore)}` : '';
    this.title.hidden = false;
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
