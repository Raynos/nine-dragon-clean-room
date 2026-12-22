// What a beat may put on the screen besides the game: a number in the corner, and a black picture with a line on it (types.ts, Playing).
import type { Playing } from './types';

const own = (tag: string, id: string): HTMLElement => { const e = Object.assign(document.createElement(tag), { id, hidden: true }); e.setAttribute('role', 'status'); document.body.append(e); return e; };
export class More {
  readonly count = own('p', 'count'); readonly cut = own('div', 'cut');
  /** once a picture. `hidden`: a film or a talk has the screen */
  draw(p: Playing | null, hidden: boolean): void {
    const n = p?.count ?? null, black = p?.black, line = typeof black === 'string' ? black : '';
    this.count.hidden = n === null || hidden || !!black; if (n !== null && this.count.textContent !== n) this.count.textContent = n;
    this.cut.hidden = !black; if (this.cut.textContent !== line) this.cut.textContent = line;
  }
}
