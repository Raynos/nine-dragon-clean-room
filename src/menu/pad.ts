// A gamepad in a menu: what it says, once for each press. Held, a direction goes again after a moment and then steadily.
export type Word = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back';
/** seconds until a held direction goes again, and from then on */
export const FIRST = 0.4, AGAIN = 0.11;
/** how far a stick has to lean before it counts, and to stop counting */
const LEAN = 0.55, SLACK = 0.35;
const BUTTONS: readonly (readonly [number, Word])[] = [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right'], [0, 'ok'], [1, 'back']];

export interface PadLike { /** what the browser calls it */ readonly id?: string; readonly buttons: readonly { readonly pressed: boolean }[]; readonly axes: readonly number[] }

/** what is written on the lowest of the four buttons, the one that says yes */
export const okName = (id = ''): string => (/054c|dualsense|dualshock|playstation|^wireless controller/i.test(id) ? '✕' : /057e|nintendo|joy-con/i.test(id) ? 'B' : 'A');

export class PadReader {
  private held = new Map<Word, number>();
  private leans: Word | null = null;
  /** whatever is down when the menu comes was meant for what was there before */
  private fresh = true;
  /** is A down now? For what has to be held */
  ok = false;

  /** `now` in seconds */
  read(pads: readonly (PadLike | null)[], now: number): Word[] {
    const down = new Set<Word>();
    for (const pad of pads) {
      if (!pad) continue;
      for (const [i, word] of BUTTONS) if (pad.buttons[i]?.pressed) down.add(word);
      const [x = 0, y = 0] = pad.axes, far = Math.max(Math.abs(x), Math.abs(y));
      if (far > (this.leans ? SLACK : LEAN)) { this.leans = Math.abs(y) >= Math.abs(x) ? (y < 0 ? 'up' : 'down') : x < 0 ? 'left' : 'right'; down.add(this.leans); } else this.leans = null;
    }
    const said: Word[] = [];
    for (const word of down) {
      const next = this.held.get(word);
      if (next === undefined) { this.held.set(word, this.fresh ? Infinity : now + FIRST); if (!this.fresh) said.push(word); }
      else if (now >= next && word !== 'ok' && word !== 'back') { this.held.set(word, now + AGAIN); said.push(word); }
    }
    for (const word of [...this.held.keys()]) if (!down.has(word)) this.held.delete(word);
    this.ok = down.has('ok') && this.held.get('ok') !== Infinity;
    this.fresh = false;
    return said;
  }
}
