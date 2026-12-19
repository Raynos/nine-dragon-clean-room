// Every rat in the Vein, going up: for as long as the quest of that name lasts they pour out of the canyon and the drains,
// over the floor, round the hero's feet and up the trunks into the daylight. Nothing waits for them and nothing is lost
// by not looking. One of them has somebody's purse: who catches it keeps what is in it.
//
// Where a rat is follows from the time alone (and from who stands in its way), so hundreds cost next to nothing.
import type { Vec } from '../core/hook';
import { clamp, hash2, TAU } from '../core/rng';
import { M } from '../metrics';
import { RATS, VEIN, type RatRoad } from '../places/dragon-vein/plan';
import type { Game } from './game';
import { wasCaught } from './moments';

export const RAT_QUEST = 'rats-go-up', PURSE = 'purse-rat';
/** m/s, and how far one differs from the next (a share) */
const PACE = 4.6, UNLIKE = 0.16;
/** they run round whoever stands there (m) */
const ROUND = 1.25;
/** a hand gets the one with the purse from this near (m); what is in it */
const REACH = 1.15, COINS = 20;
/** from this far the hero sees what it has got (m) */
const SEES = 13;
/** they come and go within this far of a road's end (m); all of them are there, or gone, after so long (s) */
const EDGE = 0.7, COME = 2.5;
/** nobody sees them from further off than this (m) */
const FAR = 95;

type Leg = { long: number; at(s: number, lane: number, out: Vec, up: Vec): void };
const floor = (a: readonly number[], b: readonly number[]): Leg => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], long = Math.hypot(dx, dy, dz), flat = Math.hypot(dx, dz) || 1;
  return { long, at(s, lane, o, up) { const k = s / long; o.x = a[0] + dx * k - (dz / flat) * lane; o.y = a[1] + dy * k; o.z = a[2] + dz * k + (dx / flat) * lane; up.x = 0; up.y = 1; up.z = 0; } };
};
/** up the outside of a pipe; `face`: the side of it, an angle from +x towards +z */
const trunk = ({ at: [x, z], r, y: [y0, y1], face }: NonNullable<RatRoad['trunk']>): Leg => ({
  long: y1 - y0, at(s, lane, o, up) { const a = face + lane / r; up.x = Math.cos(a); up.y = 0; up.z = Math.sin(a); o.x = x + up.x * r; o.y = y0 + s; o.z = z + up.z * r; },
});
/** west along the near side of the Vein */
const along = ({ from, to, low }: NonNullable<RatRoad['vein']>): Leg => ({
  long: from - to, at(s, lane, o, up) { const a = -low + lane / VEIN.r; up.x = 0; up.y = Math.sin(a); up.z = Math.cos(a); o.x = from - s; o.y = VEIN.y + up.y * VEIN.r; o.z = VEIN.z + up.z * VEIN.r; },
});

/** one road, and all who are on it */
export class Road {
  readonly legs: readonly Leg[];
  readonly long: number;
  /** metres of it on the floor, before the trunk */
  readonly flat: number;
  constructor(readonly r: RatRoad, readonly n: number) {
    const w = r.way ?? [], legs = w.slice(1).map((b, i) => floor(w[i], b));
    this.flat = legs.reduce((s, l) => s + l.long, 0);
    if (r.trunk) legs.push(trunk(r.trunk));
    if (r.vein) legs.push(along(r.vein));
    this.legs = legs; this.long = legs.reduce((s, l) => s + l.long, 0);
  }
  at(s: number, lane: number, o: Vec, up: Vec): void {
    let i = 0;
    while (i < this.legs.length - 1 && s > this.legs[i].long) s -= this.legs[i++].long;
    this.legs[i].at(clamp(s, 0, this.legs[i].long), lane, o, up);
  }
}

/** one rat as it is now: where, which way its nose and its back are, and how large (0: not there) */
export interface Rat { pos: Vec; nose: Vec; up: Vec; size: number; step: number }
const zero = (): Vec => ({ x: 0, y: 0, z: 0 }), A = zero(), B = zero(), U = zero(), W = zero();

export class Rats {
  readonly roads: readonly Road[] = RATS.map((r) => new Road(r, r.n));
  readonly count = this.roads.reduce((s, r) => s + r.n, 0);
  /** the one with the purse: the first on the road that has it */
  readonly purse = this.roads.reduce((s, r, i) => (i < RATS.findIndex((x) => x.purse) ? s + r.n : s), 0);
  /** how many of them are there (0 to 1) */
  here = 0;
  /** a hand has just got it: for whoever makes the sound */
  caught = false;
  private told = false;
  private readonly one: Rat = { pos: zero(), nose: zero(), up: zero(), size: 0, step: 0 };
  constructor(private readonly g: Game) {}

  private get on(): boolean { const t = this.g.log.tracked(); return t?.quest.id === RAT_QUEST; }
  get shown(): boolean { return this.here > 0 && this.near(FAR); }
  /** is the hero this near to any of their roads? */
  private near(m: number): boolean { const h = this.g.fight.hero.pos; return this.roads.some(({ r }) => [...(r.way ?? []), ...(r.trunk ? [[r.trunk.at[0], clamp(h.y, ...r.trunk.y), r.trunk.at[1]]] : []), ...(r.vein ? [[clamp(h.x, r.vein.to, r.vein.from), VEIN.y, VEIN.z]] : [])].some((p) => Math.hypot(p[0] - h.x, p[1] - h.y, p[2] - h.z) < m)); }
  /** has somebody got the purse already? */
  private get spent(): boolean { return this.g.log.flag(wasCaught(PURSE)); }

  /** where rat `i` is at `t` (s); the same for the same time, wherever it is asked */
  rat(i: number, t: number, out: Rat): Rat {
    let k = 0, j = i;
    while (j >= this.roads[k].n) j -= this.roads[k++].n;
    const road = this.roads[k], purse = i === this.purse, a = hash2(j, k, 3), b = hash2(j, k, 5), c = hash2(j, k, 7), wide = road.r.wide;
    const v = purse ? PACE * 1.15 : PACE * (1 + (a - 0.5) * 2 * UNLIKE), far = (((j + b * 0.9) / road.n) * road.long + v * t + 0.3 * Math.sin(t * (1.3 + c) + a * TAU)) % road.long;
    const s = far < 0 ? far + road.long : far, lane = purse ? 0 : (c - 0.5) * 2 * wide + 0.12 * Math.sin(t * 2.1 + b * TAU);
    road.at(s, lane, out.pos, out.up); road.at(Math.max(0, s - 0.14), lane, A, U); road.at(Math.min(road.long, s + 0.14), lane, B, W);
    // (round the corner from the floor to the trunk the back turns with the nose)
    const ux = U.x + W.x, uy = U.y + W.y, uz = U.z + W.z, u = Math.hypot(ux, uy, uz) || 1, nx = B.x - A.x, ny = B.y - A.y, nz = B.z - A.z, n = Math.hypot(nx, ny, nz) || 1;
    out.up.x = ux / u; out.up.y = uy / u; out.up.z = uz / u; out.nose.x = nx / n; out.nose.y = ny / n; out.nose.z = nz / n;
    const h = this.g.fight.hero.pos, dx = out.pos.x - h.x, dz = out.pos.z - h.z, d = Math.hypot(dx, dz);
    if (!purse && s < road.flat && d < ROUND && Math.abs(out.pos.y - h.y) < 1) { const q = (ROUND - d) / (d || 1); out.pos.x += dx * q; out.pos.z += dz * q; }
    const end = Math.min(1, s / EDGE, (road.long - s) / EDGE), there = purse && this.spent ? 0 : clamp(this.here * 4 - b * 3, 0, 1);
    out.size = (purse ? 1.45 : 0.85 + 0.45 * a) * end * there; out.step = t * 15 + b * TAU;
    return out;
  }

  tick(): void {
    const { g } = this, to = this.on ? 1 : 0;
    this.caught = false;
    this.here = this.here === 0 && to && !this.near(FAR) ? 1 : clamp(this.here + Math.sign(to - this.here) * (M.tick / COME), 0, 1);
    if (!this.here || this.spent || g.fight.fighting || g.box || g.framed) return;
    const p = this.rat(this.purse, g.time, this.one), h = g.fight.hero.pos, d = Math.hypot(p.pos.x - h.x, p.pos.y - h.y, p.pos.z - h.z);
    if (p.size < 0.5) return;
    if (!this.told && d < SEES && !g.speaking) { this.told = true; g.say('One of the rats has somebody’s purse', 3.5); }
    if (d < REACH) { this.caught = true; g.log.raise(wasCaught(PURSE)); g.earn(COINS); g.say('It let go of the purse', 2.5); }
  }
}
