// Small events that change a street for a few minutes, the same in every open district: one at a time, every six to ten minutes, and none begins while he fights
// or while something is played. An event is a `Happening`; a new one goes into HAPPENINGS and needs nothing else.
import type { Vec } from '../../core/hook';
import { away, CARDS, whose } from '../city/district';
import { power, stands, weather, where } from '../city/now';
import type { Part, Zone } from '../open';
import { street, type Called } from '../people';
import { Quarrel } from '../quarrel';
import { Thief } from '../thief';
import { inStreet, settled } from './trouble';
import { hoistStopped } from '../public/circuit';

interface Happening { id: string; /** is this the place and the time for it? */ can(o: Zone, at: Vec): boolean; /** it is on: once a tick, until it says that it is over, or that it could not come ('none'); `end`: he leaves the city meanwhile */ begin(o: Zone): ((dt: number) => boolean | 'none') & { end?(): void } }
/** s: before the first one, and between the end of one and the next */
export const HAPPENS = { first: [150, 260], every: [360, 600], /** and so long until it looks again where it could not begin */ again: 12, shower: [110, 160], /** the rain's sound in the open, on a roof over him, and beyond that roof: some 10 dB under the quietest voice (measured: at .5 it was as loud as people speak) */ loud: { open: 0.13, roof: 0.14, far: 0.045 }, /** without power */ dark: [55, 80], /** a story brings its own light: no cut while its next step is so near (m), however long another one waits elsewhere */ story: 60, /** and so long (s of play) until the power fails again */ holds: 1200, /** s: they stop and look up along the street; and one laughs, that much later and so long */ gapes: 9, laughs: [7.5, 6] } as const;
const between = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;

/** It pours for two minutes: whoever has no umbrella runs under the nearest awning and looks out, and the paving shines for a while after it */
const shower: Happening = {
  id: 'shower', can: (_, at) => { const w = weather(); return !!w && w.now === 0 && !w.dry(at); },
  begin(o) {
    const w = weather()!; let left = between(HAPPENS.shower, Math.random()); w.begins(left);
    return (dt) => { left -= dt; const now = weather(), hard = Math.min(1, now?.now ?? 0), under = !!now?.dry(o.game.hero.pos); o.audio?.loop('rain', (under ? HAPPENS.loud.far : HAPPENS.loud.open) * hard); o.audio?.loop('rain_roof', under ? HAPPENS.loud.roof * hard : 0); return left > 0 || hard > 0; };
  },
};
/** Somebody runs off with a bag, along the way that people walk here. Not where a street has its own thief (open/trouble.ts) */
let thieves = 0;
const thief: Happening = {
  id: 'thief', can: (o, at) => { if (!settled(o)) return false; const here = where(at); return !!here && !here.trouble && !(o.ground.trouble && inStreet(o.ground.trouble, at)); },
  begin(o) { const t = new Thief(o, ++thieves * 7); return Object.assign((dt: number) => t.tick(dt), { end: () => { t.end(); } }); },
};
/** Two fall out with one another, and people come and look on (zone/quarrel.ts). Not in the rain: whoever would look on is under an awning */
const quarrel: Happening = { id: 'quarrel', can: (o) => settled(o) && !!street.folk && (weather()?.now ?? 0) === 0, begin(o) { const q = new Quarrel(o); return Object.assign((dt: number) => q.tick(dt), { end: () => { q.end(); } }); } };
/** The power fails, in a district whose card says that it may: the lamps, signs and windows go out street after street, and candles stand in some of the windows. Not by day, when nobody would see it.
 *  In a fight, and when a story goes on, it comes back at once: whoever strikes at him has to be seen, and a story brings its own light */
/** One of them takes it lightly: the nearest who only stands there, where he can see him. He laughs on his own spot, and goes on with his day */
function laugher(o: Zone): (t: number) => void {
  const [from, long] = HAPPENS.laughs; let who: string | null = null, asked = false;
  return (t) => {
    if (!asked && t > from) {
      asked = true; const hero = o.game.hero.pos, far = (p: Vec): number => Math.hypot(p.x - hero.x, p.y - hero.y, p.z - hero.z), one = (street.folk?.() ?? []).filter((f) => !f.stays && f.free && far(f.pos) > 3 && far(f.pos) < 14 && o.fight.seesAt(f.pos)).sort((a, b) => far(a.pos) - far(b.pos))[0]; if (!one || t === Infinity) return;
      who = one.id; street.posts.set(who, { x: one.pos.x, z: one.pos.z, look: { x: hero.x, y: hero.y + 1.6, z: hero.z }, pose: 'laughs' } satisfies Called);
    }
    if (who && t > from + long) { street.posts.delete(who); who = null; }
  };
}
let failed = -Infinity;
const cut: Happening = {
  id: 'power', can: (o, at) => !hoistStopped() && !!whose(at, null)?.fails && o.step > HAPPENS.story && o.clock.now - failed > HAPPENS.holds,
  begin(o) {
    const { pos } = o.game.hero, id = whose(pos, null)!.id, went = power(id, false); let left = between(HAPPENS.dark, Math.random()), back = !went;
    // (not at him: at the lanterns further on, over the longer side of the street)
    const { min, max } = whose(pos, null)!.box, k = max.x - min.x > max.z - min.z ? 'x' : 'z', up = { x: pos.x, y: pos.y + 5, z: pos.z }; up[k] += max[k] - pos[k] > pos[k] - min[k] ? 16 : -16;
    if (went) { failed = o.clock.now; o.game.sound('blackout_down'); street.turns?.(up, HAPPENS.gapes); }
    let gone = 0; const laughs = laugher(o);
    const on = (): void => { if (back) return; back = true; power(id, true); o.game.sound('blackout_up'); };
    return Object.assign((dt: number) => { if (!went) return 'none'; laughs((gone += dt)); if ((left -= dt) <= 0 || !o.calm || o.step < HAPPENS.story) { on(); laughs(Infinity); } return !back; }, { end: () => { on(); laughs(Infinity); } });
  },
};
export const HAPPENINGS: readonly Happening[] = [shower, cut, thief, quarrel];
/** made, but not in the streets yet: each comes into the list above once it has been played by keys */
export const NEXT: readonly Happening[] = [];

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
