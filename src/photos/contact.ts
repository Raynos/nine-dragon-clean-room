import { PadReader, type Word } from '../menu/pad';

/** Fill the available shelf with prints of equal height in shutter order.
 * Use the same wrapping rule as flexbox. Once the labels would become
 * illegible, let the sheet scroll instead of shrinking the pictures again. */
export function contactSize(width: number, height: number, shots: readonly { width:number; height:number }[]) {
  const gap = width < 550 ? 9 : 16;
  const room = Math.max(1, Math.floor(width));
  const layout = (h: number) => {
    const widths = shots.map(p => Math.min(room, Math.max(96, Math.ceil(h * p.width / p.height) + 2)));
    let rows = 1, used = 0;
    for (const w of widths) {
      if (used + w > room) { rows++; used = 0; }
      used += w + gap;
    }
    return { height:h, gap, widths, rows, total:rows * (h + 30) + (rows - 1) * gap };
  };
  const tallest = Math.min(...shots.map(p => (room - 2) * p.height / p.width));
  const vertical = shots.length > 0 && shots.every(p => p.height > p.width * 1.4);
  let lo = vertical ? 182 : 98, hi = Math.floor(Math.min(height - 30, tallest));
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (layout(mid).total <= height) lo = mid;
    else hi = mid - 1;
  }
  return layout(lo);
}

export interface FrameBox { x: number; y: number; width: number; height: number }
type Step = Exclude<Word,'ok' | 'back'>;
const arrows: Readonly<Record<string, Step>> = {
  ArrowDown:'down', ArrowUp:'up', ArrowLeft:'left', ArrowRight:'right',
  KeyW:'up', KeyA:'left', KeyS:'down', KeyD:'right',
};

// Use the actual positions. A phone rotation can turn four strips of
// three into three strips of four while a thumb is held over the pad.
export function nextFrame(boxes: readonly FrameBox[], from: number, way: Step): number {
  const origin = boxes[from], horizontal = way === 'left' || way === 'right';
  const dir = way === 'left' || way === 'up' ? -1 : 1;
  let best = from, cost = Infinity;
  for (let i = 0; i < boxes.length; i++) {
    const at = boxes[i];
    const dx = at.x - origin.x + (at.width - origin.width) / 2;
    const dy = at.y - origin.y + (at.height - origin.height) / 2;
    const ahead = dir * (horizontal ? dx : dy), across = Math.abs(horizontal ? dy : dx);
    if (ahead < 1 || (horizontal && across > Math.max(origin.height,at.height) * .5)) continue;
    const distance = ahead + across * 2;
    if (distance < cost) { cost = distance; best = i; }
  }
  return best;
}

export function contactKeys(root: HTMLElement, back: () => void, browse: (by: number) => boolean): () => void {
  const pad = new PadReader();
  const word = (step: Word | 'tab' | 'previous') => {
    if (step === 'back') return back();
    if ((step === 'left' || step === 'right') && browse(step === 'left' ? -1 : 1)) return;
    const buttons = [...root.querySelectorAll<HTMLElement>('button:enabled,a[download]')];
    if (!buttons.length) return;
    const here = buttons.indexOf(document.activeElement as HTMLElement);
    if (step === 'ok') { if (here >= 0) buttons[here].click(); return; }
    const n = buttons.length;
    const to = here < 0 ? 0 : step === 'tab' ? (here + 1) % n :
      step === 'previous' ? (here + n - 1) % n : nextFrame(buttons.map(b => b.getBoundingClientRect()),here,step);
    buttons[to].focus({ preventScroll:true });
    buttons[to].scrollIntoView({ block:'nearest' });
  };
  const key = (e: KeyboardEvent) => {
    e.stopImmediatePropagation();
    if (e.type === 'keyup' || e.altKey || e.ctrlKey || e.metaKey) return;
    const step = e.code === 'Tab' ? e.shiftKey ? 'previous' : 'tab' :
      e.code === 'Escape' || e.code === 'Backspace' ? 'back' :
      e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter' ? 'ok' : arrows[e.code];
    if (!step) return;
    e.preventDefault();
    if (!e.repeat || (step !== 'ok' && step !== 'back')) word(step);
  };
  let frame = 0;
  function loop() {
    if (!root.isConnected) return;
    for (const step of pad.read(navigator.getGamepads?.() ?? [],performance.now()/1000)) {
      if (root.isConnected) word(step);
    }
    if (root.isConnected) frame = requestAnimationFrame(loop);
  }
  addEventListener('keydown',key,true);
  addEventListener('keyup',key,true);
  loop();
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener('keydown',key,true);
    removeEventListener('keyup',key,true);
  };
}
