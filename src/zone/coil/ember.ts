// The end of an incense coil held to a flame: near it the ember grows, away from it it fades. Kept red for three breaths it burns by itself. Too long in the
// flame and it flares up: the burnt end breaks off, and he begins again. No clock runs against him.

/** how hot it is, 0 to 1: it only glows on by itself between these two */
export const RED = [0.45, 0.82] as const;
/** a second in the flame, a second out of it; s of red that make one breath, and how many it needs */
/** s without holding it there, and he puts it down again: longer than it takes to go cold (4.2 s), and longer still before he has tried at all, for he reads first */
export const QUITS = 5, READS = 8;
const GAINS = 0.5, LOSES = 0.24, BREATH = 1.1, NEEDS = 3;
export class Ember {
  heat = 0; breaths = 0; /** how often it flared up */ flared = 0; /** s since he last held it there */ idle = 0; private red = 0; private tried = false;
  get done(): boolean { return this.breaths >= NEEDS; }
  /** he has let it be. The one way out that needs no stick and no key: on a phone there is no stick here */
  get leaves(): boolean { return !this.done && this.idle >= (this.tried ? QUITS : READS); }
  /** soon he will: time to say so */
  get soon(): boolean { return !this.done && this.idle >= (this.tried ? QUITS : READS) - 3; }
  /** true: one breath more. `near`: he holds it into the flame */
  tick(dt: number, near: boolean): boolean {
    if (this.done) return false; if (near) { this.tried = true; this.idle = 0; } else this.idle += dt; this.heat = Math.max(0, this.heat + (near ? GAINS : -LOSES) * dt);
    if (this.heat >= 1) { this.heat = 0; this.red = 0; this.breaths = 0; this.flared++; return false; }
    if (this.heat < RED[0] || this.heat > RED[1]) return false; this.red += dt; if (this.red < BREATH) return false; this.red = 0; this.breaths++; return true;
  }
  /** what somebody does who can read it */
  wise(): boolean { return this.heat < (RED[0] + RED[1]) / 2; }
}
/** An hour of real time, ms: he may close the game, and it burns on. How much is left of one that was lit then: 1 to 0 */
export const HOUR = 3_600_000;
export const left = (lit: number | undefined, now: number): number => (lit === undefined || now < lit ? 0 : Math.max(0, 1 - (now - lit) / HOUR));
