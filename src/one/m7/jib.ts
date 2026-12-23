// Mission 7, the third bridge: "Low beams pass: Slide" (missions/m06-m10.md, "5. The lift"). The lift's own jib stands by the rails and swings low over the
// roof while he fights the guards. A level beam of the tower's would go through the roof as the car rises; this one goes up with it. Numbers only: ride.ts asks
// every tick, lift.ts draws the arm. It never swings without a bell and a blinking lamp before it, and it hits whoever stands in its way, the guards too.
import type { Vec } from '../../core/hook';

export const JIB = {
  /** where its post stands on the roof, how far the arm reaches (the far corner is out of its reach) and how high it is when it swings (m) */
  x: 4.5, z: -1, long: 8.5, low: 1.2, /** half as thick as the arm, and as a man's chest is wide (m) */ thick: 0.12, chest: 0.24,
  /** s: before the first one, of warning (it comes up meanwhile, so long), from one side to the other, down again, and of rest until the next bell */ first: 5, warns: 2, falls: 0.9, swing: 2.1, sinks: 1, rest: 6.5,
  /** of his full health; how fast it shoves (m/s) */ share: 0.1, knock: 4, /** s that a slide keeps him under it, from its beginning: longer than under a blade, or the beam catches up with whoever slides away from it */ slide: 0.6,
} as const;
export type Does = 'rests' | 'warns' | 'swings' | 'sinks';

const ease = (k: number): number => k * k * (3 - 2 * k), DOWN = -Math.PI / 2;
export class Jib {
  /** `lean`: 0 is level; it rests hanging down beside the car, a quarter turn under that, for upright it stood in the middle of a phone's picture */
  does: Does = 'rests'; /** s in this state */ t = 0; /** 0: along the car's end; half a turn on it has gone over the whole roof */ turn = 0; lean = DOWN;
  private was = 0; private waits: number = JIB.first; private readonly hit = new Set<unknown>();
  /** how brightly its lamp shows, 0 to 1 */
  get lit(): number { return this.does === 'swings' ? 1 : this.does === 'warns' ? (Math.floor(this.t / 0.19) % 2 ? 0.15 : 1) : 0; }
  get danger(): boolean { return this.does === 'warns' || this.does === 'swings'; }
  /** one tick. `on`: they are fighting up there; else it goes down and stays there. What it says is for the ear */
  tick(dt: number, on: boolean): 'bell' | 'swings' | null {
    this.t += dt; this.was = this.turn; const { t } = this, to = (d: Does): void => { this.does = d; this.t = 0; };
    switch (this.does) {
      case 'rests': this.turn = 0; this.lean = DOWN; if (!on) this.t = 0; else if (t >= this.waits) { this.waits = JIB.rest; to('warns'); return 'bell'; } break;
      // (up from beside the car, and back by a hand's breadth, as an arm does before it strikes)
      case 'warns': this.lean = DOWN * (1 - ease(Math.min(1, t / JIB.falls))); this.turn = -0.09 * ease(Math.min(1, Math.max(0, (t - 0.9) / 0.6))); if (!on) to('sinks'); else if (t >= JIB.warns) { this.lean = 0; this.hit.clear(); to('swings'); return 'swings'; } break;
      case 'swings': { const k = Math.min(1, t / JIB.swing); this.turn = -0.09 + (Math.PI + 0.09) * (k * k * (1.5 - 0.5 * k)); if (k === 1) to('sinks'); break; }
      case 'sinks': this.lean = Math.min(this.lean, DOWN * ease(Math.min(1, t / JIB.sinks))); if (t >= JIB.sinks) to('rests'); break;
    }
    return null;
  }
  /** Does it sweep over somebody in this tick, who is `tall` (m) just now? Then the way it shoves him; each only once a swing, once `took` says that it did */
  touches(p: Vec, tall: number, who: unknown): { x: number; z: number } | null {
    if (this.does !== 'swings' || this.hit.has(who) || p.y > JIB.low || p.y + tall < JIB.low - JIB.thick) return null;
    const x = p.x - JIB.x, z = p.z - JIB.z, r = Math.hypot(x, z); if (r > JIB.long + JIB.chest || r < 0.3) return null;
    const at = Math.atan2(-x, z), wide = Math.atan2(JIB.thick + JIB.chest, r); if (at < this.was - wide || at > this.turn + wide) return null;
    return { x: -Math.cos(at), z: -Math.sin(at) };
  }
  private slid = Infinity;
  /** one tick of his: `dodging` is how long he has been sliding (s), under 0 if he is not. Is he under it? */
  under(dodging: number, dt: number): boolean { this.slid = dodging >= 0 && dodging < 2 * dt ? dodging : this.slid + dt; return this.slid < JIB.slide; }
  took(who: unknown): void { this.hit.add(who); }
}
/** how high its joint is (m): the mast goes down with it, so at rest nothing of it stands over the roof */
export const joint = (lean: number): number => JIB.low - 2.6 * (lean / DOWN);
/** a point of the arm, so far out (m) */
export const at = ({ turn, lean }: { turn: number; lean: number }, far: number): Vec => ({ x: JIB.x - Math.sin(turn) * Math.cos(lean) * far, y: joint(lean) + Math.sin(lean) * far, z: JIB.z + Math.cos(turn) * Math.cos(lean) * far });
/** the one on this lift, for whoever draws it: now and one tick ago */
export const jib = { turn: 0, lean: DOWN, was: 0, leant: DOWN, lit: 0, rest(): void { this.turn = this.was = this.lit = 0; this.lean = this.leant = DOWN; } };
