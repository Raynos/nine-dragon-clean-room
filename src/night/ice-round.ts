// The ice man's round. Every few minutes the fishmonger's counter runs out of ice: he calls, a bell rings in the western passage, and one of those who go about
// here anyway comes with a block of it before his belly. He sets it down in the lane between the shops and breaks it with his long iron. Whoever comes by takes a
// tub of it along to where he was going: to the goldfish, to the fruit. Then it is gone, he laughs with them and goes the way he came.
// Nobody comes into being for it and nothing new is drawn: the ice is a thing in somebody's hands (crowd/things.ts). It is not kept: a reload finds the market as always.
import type { Pose } from '../crowd/poses';
import type { Thing } from '../crowd/things';
import { Walker, type Body, type Way } from './walk';

/** the numbers of WAYS (people.ts): he who brings it, and who takes some along, with the place on his own way where he tips it out */
export const ICEMAN = 3;
export const TAKES: Readonly<Record<number, { from: readonly [number, number]; to: readonly [number, number] }>> = { 2: { from: [-1.75, 4], to: [-12.6, 10.4] }, 6: { from: [-1.8, 3.8], to: [-12.2, 10.4] }, 5: { from: [-1.8, 3.8], to: [1.5, 1.15] } };
/** where he stands to break it, and the block before him: as far as his iron is long */
export const HERE = { x: -0.35, z: 4.15 } as const, BLOCK = { x: -0.35, z: 5.5 } as const;
const S = 0;
/** in from the passage by the way everybody takes, and out again; and to the block from where the others come by */
export const COMES: Way = { stops: [[-13.8, 0.6], [-5.4, 0.6], [-1.75, 0.6], [-1.75, 3.9], [HERE.x, HERE.z, 600, S]], pace: 1.15 }, GOES: Way = { stops: [[HERE.x, HERE.z], [-1.75, 3.9], [-1.75, 0.6], [-5.4, 0.6], [-13.8, 0.6, 600]], pace: 1.25 };
export const FETCH: readonly Way[] = [{ stops: [[-1.75, 3.95], [-1.45, 4.95, 600, 1]] }, { stops: [[-1.75, 3.95], [-0.9, 3.75], [0.5, 4.7, 600, -0.8]] }];
export const ROUND = { /** s until the first, and between two */ first: [40, 70], every: [240, 380], /** m: he is about, and doesn't stand beside him as the ice comes into his hands */ near: 34, apart: 7,
  /** s: he sets it down; each time he breaks a piece off; so often; and they laugh */ sets: 1.2, breaks: 6, times: 3, laughs: 3.5, /** s that the longest way may take, in and out */ late: 60, /** m: so near one is there; and so far they turn to look */ there: 0.45, looks: 7 } as const;

export interface Does { pose: Pose | null; holds: readonly Thing[] }
type Leg = 'none' | 'comes' | 'sets' | 'breaks' | 'laughs' | 'goes';
const between = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k, far = (a: Body, x: number, z: number): number => Math.hypot(a.x - x, a.z - z);

export class IceRound {
  leg: Leg = 'none'; /** pieces that are off it */ off = 0; private wait: number; private t = 0;
  /** who goes a way of the round's meanwhile, and which place at the block he has */ private readonly away = new Map<number, Walker>(); private readonly place = new Map<number, number>(); /** who has a tub of it, and for how long */ private readonly tubs = new Map<number, number>();
  constructor(private readonly own: readonly Walker[], private readonly rings: (what: 'bell' | 'clack', at: Body) => void = () => undefined, private readonly dice: () => number = Math.random) { this.wait = between(ROUND.first, dice()); }
  get on(): boolean { return this.leg !== 'none'; }
  /** all who go about, each where he is */
  walkers(): Walker[] { return this.own.map((w, i) => this.away.get(i) ?? w); }
  /** he stands at the block and works there: he stays, though one looks at him. (Whoever only rests makes way before the lens: walk.ts) */
  stays(i: number): boolean { return this.away.get(i)?.rests ?? false; }
  /** where everybody looks now */
  get at(): Body | null { return this.leg === 'sets' || this.leg === 'breaks' || this.leg === 'laughs' ? BLOCK : null; }
  /** the fishmonger: he calls until it is there, and laughs with them once it is done */
  get keeper(): Pose | null { return this.leg === 'comes' ? 'calls' : this.leg === 'laughs' ? 'laughs' : null; }
  /** what one of those who go about does and holds now; null: what he always does */
  does(i: number, walks: boolean): Does | null {
    if (this.tubs.has(i)) return { pose: 'crate', holds: ['chips'] }; if (!this.away.has(i)) return null;
    if (i !== ICEMAN) return { pose: walks ? null : 'hip', holds: [] };
    switch (this.leg) {
      case 'comes': return { pose: 'crate', holds: ['ice'] };
      case 'sets': return { pose: 'over', holds: ['block'] };
      case 'breaks': return { pose: 'rakes', holds: ['rod', this.off < 2 ? 'block' : 'half'] };
      case 'laughs': return { pose: 'laughs', holds: [] };
      default: return { pose: walks ? 'strap' : 'fold', holds: ['pack'] };
    }
  }
  private is(leg: Leg): void { this.leg = leg; this.t = 0; }
  /** he takes a way of the round's, from where he stands */
  private sends(i: number, way: Way): Walker { const was = this.away.get(i) ?? this.own[i]!, w = new Walker(way, was.seed, 0); w.x = was.x; w.z = was.z; w.vx = was.vx; w.vz = was.vz; w.facing = was.facing; w.rest = 0; this.away.set(i, w); return w; }
  /** back to a way of his own, from where he stands */
  private returns(i: number): void { const w = this.away.get(i), own = this.own[i]!; this.place.delete(i); if (!w) return; own.x = w.x; own.z = w.z; own.vx = w.vx; own.vz = w.vz; own.facing = w.facing; own.rest = 0; this.away.delete(i); }
  /** `may`: nothing else goes on in the street. `him`: the hero */
  tick(dt: number, him: Body, may: boolean): void {
    const { own, away } = this; this.t += dt;
    for (const [i, left] of this.tubs) { const { to } = TAKES[i]!; if (left <= 0 || (!away.has(i) && far(own[i]!, ...to) < ROUND.there)) this.tubs.delete(i); else this.tubs.set(i, left - dt); }
    // (whoever has been at the block goes back to where he left his way, and on from there)
    for (const [i, w] of away) if (i !== ICEMAN && !this.place.has(i) && far(w, ...TAKES[i]!.from) < ROUND.there) this.returns(i);
    const man = away.get(ICEMAN) ?? own[ICEMAN]!, [x0, z0] = COMES.stops[0]!;
    if (this.leg === 'none') {
      if ((this.wait -= dt) > 0 || !may || away.size || far(man, x0, z0) > ROUND.there || !man.rests) return; const d = far(man, him.x, him.z); if (d < ROUND.apart || d > ROUND.near) return;
      this.off = 0; this.sends(ICEMAN, COMES); this.is('comes'); this.rings('bell', man); return;
    }
    if (this.leg !== 'goes' && this.leg !== 'laughs') this.gathers();
    if (this.leg === 'comes') { if (far(man, HERE.x, HERE.z) < ROUND.there && man.rests) this.is('sets'); else if (this.t > ROUND.late) this.leaves(); }
    else if (this.leg === 'sets') { if (this.t > ROUND.sets) this.is('breaks'); }
    else if (this.leg === 'breaks') { if (this.t > ROUND.breaks) { this.t = 0; this.off++; this.rings('clack', BLOCK); this.gives(); if (this.off >= ROUND.times) { this.is('laughs'); for (const i of [...this.place.keys()]) this.frees(i); } } }
    else if (this.leg === 'laughs') { if (this.t > ROUND.laughs) this.leaves(); }
    else if ((far(man, x0, z0) < ROUND.there && man.rests) || this.t > ROUND.late) { this.returns(ICEMAN); own[ICEMAN]!.rest = 3; this.is('none'); this.wait = between(ROUND.every, this.dice()); }
  }
  private leaves(): void { for (const i of [...this.place.keys()]) this.frees(i); this.sends(ICEMAN, GOES); this.is('goes'); }
  /** whoever comes by just now turns in, as long as there is room */
  private gathers(): void {
    for (const k of Object.keys(TAKES)) { const i = Number(k), n = FETCH.findIndex((_, j) => ![...this.place.values()].includes(j)); if (n < 0) return; if (this.away.has(i) || this.tubs.has(i) || far(this.own[i]!, ...TAKES[i]!.from) > ROUND.there) continue; this.place.set(i, n); this.sends(i, FETCH[n]!); }
  }
  /** a piece goes to whoever has waited longest and stands there */
  private gives(): void { for (const i of this.place.keys()) if (this.away.get(i)?.rests) { this.tubs.set(i, 90); this.frees(i); return; } }
  private frees(i: number): void { const n = this.place.get(i)!, [x, z] = TAKES[i]!.from; this.place.delete(i); this.sends(i, { stops: [...FETCH[n]!.stops.slice(0, -1).reverse(), [x, z, 600]] }); }
}
