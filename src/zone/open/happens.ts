// Small events that change a street for a few minutes, the same in every open district: one at a time, every six to ten minutes, and none begins while he fights
// or while something is played. An event is a `Happening`; a new one goes into HAPPENINGS and needs nothing else.
import type { Vec } from '../../core/hook';
import { away, CARDS, whose } from '../city/district';
import { power, stands, weather, where } from '../city/now';
import type { Part, Zone } from '../open';
import { street } from '../people';
import { Quarrel } from '../quarrel';
import { inStreet, Thief } from '../thief';

interface Happening { id: string; /** is this the place and the time for it? */ can(o: Zone, at: Vec): boolean; /** it is on: once a tick, until it says that it is over, or that it could not come ('none'); `end`: he leaves the city meanwhile */ begin(o: Zone): ((dt: number) => boolean | 'none') & { end?(): void } }
/** s: before the first one, and between the end of one and the next */
export const HAPPENS = { first: [150, 260], every: [360, 600], /** and so long until it looks again where it could not begin */ again: 12, shower: [110, 160], /** without power */ dark: [55, 80], /** and so long (s of play) until the power fails again */ holds: 1200 } as const;
const between = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;

/** It pours for two minutes: whoever has no umbrella runs under the nearest awning and looks out, and the paving shines for a while after it */
const shower: Happening = {
  id: 'shower', can: (_, at) => { const w = weather(); return !!w && w.now === 0 && !w.dry(at); },
  begin(o) {
    const w = weather()!; let left = between(HAPPENS.shower, Math.random()); w.begins(left);
    return (dt) => { left -= dt; const now = weather(), hard = Math.min(1, now?.now ?? 0), under = !!now?.dry(o.game.hero.pos); o.audio?.loop('rain', under ? 0.16 * hard : 0.5 * hard); o.audio?.loop('rain_roof', under ? 0.5 * hard : 0); return left > 0 || hard > 0; };
  },
};
/** Somebody runs off with a bag, along the way that people walk here. Not where a street has its own thief (open/trouble.ts) */
let thieves = 0;
const thief: Happening = {
  id: 'thief', can: (o, at) => { const here = where(at); return !!here && !here.trouble && !(o.ground.trouble && inStreet(o.ground.trouble, at)); },
  begin(o) { const t = new Thief(o, ++thieves * 7); return Object.assign((dt: number) => t.tick(dt), { end: () => { t.end(); } }); },
};
/** Two fall out with one another, and people come and look on (zone/quarrel.ts). Not in the rain: whoever would look on is under an awning */
const quarrel: Happening = { id: 'quarrel', can: () => !!street.folk && (weather()?.now ?? 0) === 0, begin(o) { const q = new Quarrel(o); return Object.assign((dt: number) => q.tick(dt), { end: () => { q.end(); } }); } };
/** The power fails, in a district whose card says that it may: the lamps, signs and windows go out street after street, and candles stand in some of the windows. Not by day, when nobody would see it.
 *  In a fight, and when a story goes on, it comes back at once: whoever strikes at him has to be seen, and a story brings its own light */
let failed = -Infinity;
const cut: Happening = {
  id: 'power', can: (o, at) => !!whose(at, null)?.fails && !o.busy && o.clock.now - failed > HAPPENS.holds,
  begin(o) {
    const { pos } = o.game.hero, id = whose(pos, null)!.id, went = power(id, false); let left = between(HAPPENS.dark, Math.random()), back = !went;
    if (went) { failed = o.clock.now; o.game.sound('blackout_down'); street.turns?.({ x: pos.x, y: pos.y + 6, z: pos.z }, 2.4); }
    const on = (): void => { if (back) return; back = true; power(id, true); o.game.sound('blackout_up'); };
    return Object.assign((dt: number) => { if (!went) return 'none'; if ((left -= dt) <= 0 || !o.calm || o.busy) on(); return !back; }, { end: on });
  },
};
export const HAPPENINGS: readonly Happening[] = [shower, cut];
/** made, but not in the streets yet: each comes into the list above once it has been played by keys */
export const NEXT: readonly Happening[] = [thief, quarrel];

/** One after the other. `dice` is Math.random, or what a test throws */
export class Happens {
  now: { id: string; tick: ReturnType<Happening['begin']> } | null = null; private wait: number; private n = 0;
  constructor(private readonly o: Zone, private readonly all: readonly Happening[] = HAPPENINGS, private readonly dice: () => number = Math.random) { this.wait = between(HAPPENS.first, dice()); }
  /** he is in a district that is open, and all of its look stands there */
  private get here(): boolean { const { pos } = this.o.game.hero; return CARDS.some((c) => c.number > 0 && away(pos, c.box) === 0 && stands(c.id)); }
  tick(dt: number): void {
    if (this.now) { const on = this.now.tick(dt); if (on !== true) { this.now = null; street.event = null; this.wait = on === 'none' ? HAPPENS.again : between(HAPPENS.every, this.dice()); } return; }
    if (!this.o.calm || (this.wait -= dt) > 0) return; if (street.event !== null) { this.wait = HAPPENS.again; return; }
    // (in turn, and the next one where there is no place for this)
    const { all, o } = this; if (this.here) for (let i = 0; i < all.length; i++) { const h = all[(this.n + i) % all.length]!; if (!h.can(o, o.game.hero.pos)) continue; this.n += i + 1; this.now = { id: h.id, tick: h.begin(o) }; street.event = h.id; return; }
    this.wait = HAPPENS.again;
  }
  end(): void { this.now?.tick.end?.(); if (this.now) street.event = null; this.now = null; for (const l of ['rain', 'rain_roof'] as const) this.o.audio?.loop(l, 0); }
}
export default { id: 'happens', begin(o) { if (o.inside || o.place !== 'city') return; const h = new Happens(o); return { tick(dt) { h.tick(dt); }, end() { h.end(); } }; } } satisfies Part;
