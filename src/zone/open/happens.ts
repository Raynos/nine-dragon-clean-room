// Small events that change a street for a few minutes, the same in every open district: one at a time, every six to ten minutes, and none begins while he fights
// or while something is played. An event is a `Happening`; a new one goes into HAPPENINGS and needs nothing else.
import type { Vec } from '../../core/hook';
import { away, CARDS } from '../city/district';
import { stands, weather } from '../city/now';
import type { Part, Zone } from '../open';

interface Happening { id: string; /** is this the place and the time for it? */ can(o: Zone, at: Vec): boolean; /** it is on: once a tick, until it says that it is over */ begin(o: Zone): (dt: number) => boolean }
/** s: before the first one, and between the end of one and the next */
export const HAPPENS = { first: [150, 260], every: [360, 600], /** and so long until it looks again where it could not begin */ again: 12, shower: [110, 160] } as const;
const between = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;

/** It pours for two minutes: whoever has no umbrella runs under the nearest awning and looks out, and the paving shines for a while after it */
const shower: Happening = {
  id: 'shower', can: (_, at) => { const w = weather(); return !!w && w.now === 0 && !w.dry(at); },
  begin(o) {
    const w = weather()!; let left = between(HAPPENS.shower, Math.random()); w.begins(left);
    return (dt) => { left -= dt; const now = weather(), hard = Math.min(1, now?.now ?? 0), under = !!now?.dry(o.game.hero.pos); o.audio?.loop('rain', under ? 0.16 * hard : 0.5 * hard); o.audio?.loop('rain_roof', under ? 0.5 * hard : 0); return left > 0 || hard > 0; };
  },
};
export const HAPPENINGS: readonly Happening[] = [shower];

/** One after the other. `dice` is Math.random, or what a test throws */
export class Happens {
  now: { id: string; tick(dt: number): boolean } | null = null; private wait: number; private n = 0;
  constructor(private readonly o: Zone, private readonly all: readonly Happening[] = HAPPENINGS, private readonly dice: () => number = Math.random) { this.wait = between(HAPPENS.first, dice()); }
  /** he is in a district that is open, and all of its look stands there */
  private get here(): boolean { const { pos } = this.o.game.hero; return CARDS.some((c) => c.number > 0 && away(pos, c.box) === 0 && stands(c.id)); }
  tick(dt: number): void {
    if (this.now) { if (!this.now.tick(dt)) { this.now = null; this.wait = between(HAPPENS.every, this.dice()); } return; }
    if (!this.o.calm || (this.wait -= dt) > 0) return;
    // (in turn, and the next one where there is no place for this)
    const { all, o } = this; if (this.here) for (let i = 0; i < all.length; i++) { const h = all[(this.n + i) % all.length]!; if (!h.can(o, o.game.hero.pos)) continue; this.n += i + 1; this.now = { id: h.id, tick: h.begin(o) }; return; }
    this.wait = HAPPENS.again;
  }
  end(): void { this.now = null; for (const l of ['rain', 'rain_roof'] as const) this.o.audio?.loop(l, 0); }
}
export default { id: 'happens', begin(o) { if (o.inside || o.place !== 'city') return; const h = new Happens(o); return { tick(dt) { h.tick(dt); }, end() { h.end(); } }; } } satisfies Part;
