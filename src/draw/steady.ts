// A picture that breaks off must not take the page with it. three.js counts how deep it is in a picture, and one that throws leaves that count where it was: the next
// picture then lists everything it draws anew, 1,300 things more every half second, until the memory is full, and he waits behind a cover that never lifts (23 December
// 2026: a light of the city he had left, src/zone/city/dress.ts). Here the count goes back, and whoever keeps failing is told once.

import { Left } from './left';

/** what this needs of three's renderer */
interface Inside { _callDepth?: number; _objects?: { _renderObjects?: { readonly size: number } } }
/** things three has a list of. All 26 stops of the city one after the other, on a computer: never more than 1,797, and 1,408 after the last (23 December 2026). More than this, and something is not
 *  given back when it goes (draw/ends.ts); a walk fails by it, since it is told as an error (tools/walk.mjs) */
export const MANY = 2500;
/** pictures in a row: about two seconds */
export const FAILS = 120;
/** pictures between two looks at the list */
export const LOOKS = 60;

export class Steady {
  private fails = 0; private n = 0; private told = false; private gaveUp = false; private readonly left = new Left(() => (this.renderer as Inside)._objects?._renderObjects as ReturnType<ConstructorParameters<typeof Left>[0]>, () => this.o.over?.() ?? 0);
  constructor(private readonly renderer: unknown, private readonly o: { /** once: so many pictures in a row have failed, the last one with this */ fails(e: unknown): void; says?(line: string): void; /** how many missions are over (left.ts) */ over?(): number }) {}
  /** one picture. What it throws, this throws too */
  draws(picture: () => void): void {
    const r = this.renderer as Inside, depth = r._callDepth;
    try { picture(); this.fails = 0; this.gaveUp = false; } catch (e) { if (depth !== undefined) r._callDepth = depth; if (++this.fails >= FAILS && !this.gaveUp) { this.gaveUp = true; this.o.fails(e); } throw e; }
    this.left.draw(); if (++this.n % LOOKS || this.told) return; const many = r._objects?._renderObjects?.size ?? 0; if (many > MANY) { this.told = true; (this.o.says ?? console.error)(`too many things to draw: ${many}, and well under ${MANY} is right`); }
  }
}
