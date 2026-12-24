/**
 * Mouse: move to aim, click to drop. Touch: drag to aim, lift the finger to drop.
 * Only one pointer counts at a time, so a second finger cannot trigger a drop.
 */
export function attachInput(canvas, { onAim, onDrop }) {
  let activePointer = null;

  canvas.addEventListener('pointerdown', (event) => {
    if (activePointer !== null || event.button !== 0) return;
    activePointer = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    onAim(event.clientX);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (activePointer === null || activePointer === event.pointerId) onAim(event.clientX);
  });

  canvas.addEventListener('pointerup', (event) => {
    if (activePointer !== event.pointerId) return;
    activePointer = null;
    onAim(event.clientX);
    onDrop();
  });

  canvas.addEventListener('pointercancel', (event) => {
    if (activePointer === event.pointerId) activePointer = null;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}
