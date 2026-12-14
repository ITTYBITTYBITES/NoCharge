/** Presentation-only item inspection. Never touches a game's state or card rules. */
export function createItemFlip({ item, front, back, controlsHost, label, onChange }: {
  item: HTMLElement; front: HTMLElement; back: HTMLElement; controlsHost: HTMLElement;
  label: string; onChange?: (back: boolean) => void;
}) {
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const inner = document.createElement('div');
  inner.className = 'item-flip__inner';
  front.classList.add('item-flip__face', 'item-flip__front');
  back.classList.add('item-flip__face', 'item-flip__back');
  item.classList.add('item-flip');
  inner.append(front, back); item.append(inner);
  const controls = document.createElement('div');
  controls.className = 'item-flip-controls';
  controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', `${label} flip controls`);
  const horizontal = document.createElement('button'), vertical = document.createElement('button');
  for (const [button, text] of [[horizontal, 'Flip left/right'], [vertical, 'Flip up/down']] as const) {
    button.type = 'button'; button.textContent = text;
  }
  const swipe = document.createElement('div');
  swipe.className = 'item-flip-swipe'; swipe.textContent = 'Swipe here ↔ or ↕ to flip';
  swipe.setAttribute('aria-hidden', 'true');
  const status = document.createElement('span'); status.className = 'item-flip-status';
  status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  controls.append(horizontal, vertical, swipe, status); controlsHost.append(controls);
  let reversed = false, axis: 'x' | 'y' = 'y';
  const rotation = (angle: number) => `rotate${axis.toUpperCase()}(${angle}deg)`;
  const render = () => {
    inner.style.transform = rotation(reversed ? 180 : 0);
    back.style.transform = `${rotation(180)} translateZ(0.1px)`;
    front.setAttribute('aria-hidden', String(reversed)); back.setAttribute('aria-hidden', String(!reversed));
    front.inert = reversed; back.inert = !reversed;
    horizontal.setAttribute('aria-pressed', String(reversed && axis === 'y'));
    vertical.setAttribute('aria-pressed', String(reversed && axis === 'x'));
    item.dataset.flipFace = reversed ? 'back' : 'front'; item.dataset.flipAxis = axis;
    status.textContent = `${label}: ${reversed ? 'back' : 'front'}`;
  };
  const flip = (next: 'x' | 'y') => {
    // Rebase an already reversed item before changing axes, avoiding mirrored
    // text or a compound X+Y rotation when alternating controls.
    if (reversed && axis !== next) {
      inner.classList.add('item-flip--instant'); axis = next; render();
      void inner.offsetWidth;
      inner.classList.remove('item-flip--instant');
    }
    axis = next; reversed = !reversed; render(); onChange?.(reversed);
  };
  horizontal.addEventListener('click', () => flip('y'), options);
  vertical.addEventListener('click', () => flip('x'), options);
  let start: { x: number; y: number; id: number } | null = null;
  swipe.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    start = { x: event.clientX, y: event.clientY, id: event.pointerId };
    swipe.setPointerCapture(event.pointerId);
  }, options);
  swipe.addEventListener('pointerup', event => {
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y; start = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 30) flip(Math.abs(dx) > Math.abs(dy) ? 'y' : 'x');
  }, options);
  const cancel = () => { start = null; };
  swipe.addEventListener('pointercancel', cancel, options);
  window.addEventListener('blur', cancel, options);
  window.addEventListener('resize', cancel, options);
  document.addEventListener('visibilitychange', cancel, options);
  render();
  return () => {
    abort.abort(); controls.remove();
    inner.replaceWith(front, back);
    front.classList.remove('item-flip__face', 'item-flip__front');
    back.classList.remove('item-flip__face', 'item-flip__back');
    for (const face of [front, back]) { face.inert = false; face.removeAttribute('aria-hidden'); }
    back.style.removeProperty('transform');
    item.classList.remove('item-flip'); delete item.dataset.flipFace; delete item.dataset.flipAxis;
  };
}
