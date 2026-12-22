// What a beat may put on the screen besides the game: a number in the corner, and the line on a black picture (types.ts, Playing).
import type { Playing } from './types';
import digits from './counter/digits.webp';
import face from './counter/face.webp';

const own = (tag: string, id: string): HTMLElement => { const e = Object.assign(document.createElement(tag), { id, hidden: true }); e.setAttribute('role', 'status'); document.body.append(e); return e; };
/** the three figures of a counter for the hand; null: that is no number for it, and stays in words */
export const wheels = (n: string): readonly number[] | null => (/^\d{1,3}$/.test(n) ? [...n.padStart(3, '0')].map(Number) : null);

export class More {
  readonly count = own('p', 'count'); readonly cut = own('div', 'cut');
  private readonly rolls = [0, 1, 2].map(() => document.createElement('i')); private was: string | null = null;
  // (a counter that comes without its pictures is an empty hole)
  constructor() { for (const src of [digits, face]) new Image().src = src; }
  /** once a picture. `hidden`: a film or a talk has the screen */
  draw(p: Playing | null, hidden: boolean): void {
    const n = p?.count ?? null, black = p?.black, line = typeof black === 'string' ? black : '';
    this.count.hidden = n === null || hidden || !!black; if (n !== null && n !== this.was) this.says(n);
    this.cut.hidden = !line; if (this.cut.textContent !== line) this.cut.textContent = line;
  }
  private says(n: string): void {
    const { count, rolls } = this, at = wheels(n), drawn = !!at; this.was = n;
    if (count.classList.contains('drawn') !== drawn || !drawn) { count.classList.toggle('drawn', drawn); count.style.backgroundImage = drawn ? `url("${face}")` : ''; count.replaceChildren(...(drawn ? rolls : [n])); }
    // (the pictures are nothing to a screen reader)
    if (!at) { count.removeAttribute('aria-label'); return; }
    count.setAttribute('aria-label', n); rolls.forEach((r, i) => { r.style.backgroundImage = `url("${digits}")`; r.style.backgroundPositionY = `${(at[i] / 9) * 100}%`; });
  }
}
