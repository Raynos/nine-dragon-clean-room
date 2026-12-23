// His hands at the sorting (sorting.ts): each box in the picture can be clicked and touched; the arrows or the keys he walks with go from box to box and Enter
// or Space puts the letter in; 1 to 9 are the boxes, row by row; a pad does it with its stick.
import './sorting.css';
import type { PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { MarkName } from './sorting';

const STEPS: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
/** s that a wrong box stays red */ const RED = 0.4;
export class SortingWindow {
  private readonly root = Object.assign(document.createElement('div'), { className: 'sorting', hidden: true, role: 'group', ariaLive: 'polite' }); private readonly boxes: readonly HTMLButtonElement[]; private at = 4; private marked = false; private red = 0; private pushed = '';
  constructor(private readonly did: { puts(box: number): void; leaves(): void }) {
    const button = (name: string, on: () => void): HTMLButtonElement => { const b = Object.assign(document.createElement('button'), { type: 'button' as const, className: name }); b.onclick = on; this.root.append(b); return b; };
    this.boxes = Array.from({ length: 9 }, (_, n) => button('box', () => { this.at = n; did.puts(n); })); const l = button('leave', () => did.leaves()); l.append(Object.assign(document.createElement('kbd'), { textContent: 'E' }), 'Leave'); document.body.append(this.root);
  }
  opens(marks: readonly MarkName[]): void { this.at = 4; this.marked = false; this.boxes.forEach((b, n) => { b.setAttribute('aria-label', `Box with a ${marks[n]!}`); }); this.root.hidden = false; document.body.classList.add('at-sorting'); this.shows(); }
  /** for whoever has the page read to him: which letter is next */
  next(mark: MarkName | null): void { const is = mark ? `Next letter: a ${mark}` : 'No letter left'; if (this.root.getAttribute('aria-label') !== is) this.root.setAttribute('aria-label', is); }
  shuts(): void { this.root.hidden = true; document.body.classList.remove('at-sorting'); }
  stop(): void { this.shuts(); this.root.remove(); }
  no(box: number): void { this.red = RED; this.boxes.forEach((b, n) => b.classList.toggle('no', n === box)); }
  private shows(): void { this.boxes.forEach((b, n) => b.classList.toggle('on', this.marked && n === this.at)); }
  private steps(x: number, y: number): void { if (this.marked) this.at = Math.max(0, Math.min(2, this.at % 3 + x)) + 3 * Math.max(0, Math.min(2, Math.floor(this.at / 3) + y)); this.marked = true; this.shows(); }
  /** a key, by its place on the board. True: it was for the boxes */
  key(code: string): boolean {
    const s = STEPS[code], n = /^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1]; if (s) this.steps(...s); else if (n) { this.at = Number(n) - 1; this.did.puts(this.at); } else if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') { if (this.marked) this.did.puts(this.at); else this.steps(0, 0); } else if (code === 'KeyE') this.did.leaves(); else return false;
    return true;
  }
  /** once a tick: a pad's stick, its cross and its buttons, each push once */
  pad(): void {
    const p = navigator.getGamepads?.().find((q) => q?.connected), x = p?.axes[0] ?? 0, y = p?.axes[1] ?? 0, down = (i: number): boolean => !!p?.buttons[i]?.pressed;
    const now = down(0) ? 'puts' : down(1) ? 'leaves' : down(14) || x < -0.55 ? 'ArrowLeft' : down(15) || x > 0.55 ? 'ArrowRight' : down(12) || y < -0.55 ? 'ArrowUp' : down(13) || y > 0.55 ? 'ArrowDown' : ''; if (now === this.pushed) return; this.pushed = now;
    if (now === 'puts') this.key('Enter'); else if (now === 'leaves') this.did.leaves(); else if (now) this.key(now);
  }
  /** laid over the boxes as they are in this picture */
  draw(dt: number, corners: (n: number) => Vector3[], camera: PerspectiveCamera): void {
    if (this.red > 0 && (this.red -= dt) <= 0) for (const b of this.boxes) b.classList.remove('no');
    this.boxes.forEach((b, n) => { const p = corners(n).map((c) => { c.project(camera); return [(c.x + 1) / 2 * innerWidth, (1 - c.y) / 2 * innerHeight] as const; }), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), l = Math.min(...xs), t = Math.min(...ys); b.style.transform = `translate(${l.toFixed(1)}px, ${t.toFixed(1)}px)`; b.style.width = `${(Math.max(...xs) - l).toFixed(1)}px`; b.style.height = `${(Math.max(...ys) - t).toFixed(1)}px`; });
  }
}
