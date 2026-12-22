// What the music makes of where he is and what is going on: a height, a fight, or silence. It is slow to change its mind, so that a
// man on a ladder at the border, or a foe who loses him for a moment, does not make it jump to and fro.
import type { Want } from './deck';
import { FIGHT, HEIGHTS } from './score';

export interface Heard { /** m */ height: number; /** 0 nobody, 1 they look for him, 2 blows */ fight: 0 | 1 | 2; /** a scene or a place that wants none */ quiet?: boolean }

/** m past a border before the height counts as another, and s that he has to be there */
export const SLACK = 6, STAY = 2;
/** s without a foe until a fight is over, and s of silence after it */
export const OVER = 4, AFTER = 9;

export class Ear {
  private band = -1; private other = 0; private calm = Infinity; private hush = 0; private heat: 0 | 1 | 2 = 0;
  /** once for each picture. The same answer is the same object */
  hear(h: Heard, dt: number): Want | null {
    const at = HEIGHTS.filter((b) => h.height >= b.from).length - 1;
    if (this.band < 0) this.band = at;
    const past = at > this.band ? h.height >= HEIGHTS[this.band + 1].from + SLACK : at < this.band && h.height < HEIGHTS[this.band].from - SLACK;
    this.other = past ? this.other + dt : 0;
    if (this.other >= STAY) { this.band = at; this.other = 0; }
    if (h.fight) { this.calm = 0; this.hush = AFTER; this.heat = h.fight > this.heat ? h.fight : this.heat; }
    else { this.calm += dt; if (this.calm >= OVER) { this.heat = 0; this.hush = Math.max(0, this.hush - dt); } }
    if (h.quiet) return null;
    if (this.heat) return this.heat === 2 ? LOUD : LOOKING;
    return this.hush > 0 ? null : CALM[this.band];
  }
}
const CALM: readonly Want[] = HEIGHTS.map(({ play, up }) => ({ play, up }));
const LOUD: Want = { play: FIGHT.play, up: FIGHT.up, now: true }, LOOKING: Want = { play: FIGHT.play, up: FIGHT.seen ?? FIGHT.up, now: true };
