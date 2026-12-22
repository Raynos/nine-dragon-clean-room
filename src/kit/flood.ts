// Water that runs, rises and slows (row K15). Plain numbers and no renderer: src/kit/flood-view.ts draws it, by L9's own water
// (src/look/light/mirror.ts), and src/kit/rings.ts says what is written on it.
//
//   const flood = new Flood([{ id: 'pit', x0, x1, z0, z1, floor: 0, top: 0.1 }]);     the yard's catches: { waters: flood.waters, belts: flood.belts }
//   flood.rise('pit', 1.1, 0.01);            to 1.1 m, a centimetre a second: the river follows them in (M11)
//   flood.tick(M.tick, [hero, ...foes]);     once a tick, after the fight's own
//   flood.height(p), flood.depth(p)          at any place: where its top is, and how much of it stands over these feet
//
// A pool is level. A run lies on a slope and goes down it (M3's stair). A pool over his head bears him: he swims by the climber's
// own rules (src/move/climber.ts), which read the same numbers. His foes don't swim: a mission sends them home before that.
import type { Vec } from '../core/hook';
import { M } from '../metrics';
import type { Belt, Water } from '../move/catches';

export const FLOOD = {
  /** so deep (m), and so much of anybody's speed is left: his walk, his dodge, their lunge. Between two it goes evenly */
  slows: [[0.08, 1], [0.25, 0.88], [0.5, 0.75], [1, 0.58], [1.5, 0.45]],
  /** running water takes him along by this share of its speed at the knee and at the waist */
  takes: [[0.05, 0], [0.5, 0.25], [1.1, 0.7]],
} as const;
type Curve = readonly (readonly [number, number])[];
const along = (c: Curve, x: number): number => {
  if (x <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const [a, u] = c[i - 1], [b, v] = c[i]; return u + ((v - u) * (x - a)) / (b - a); }
  return c[c.length - 1][1];
};
/** what is left of a speed in water so deep, 1 to 0.45 */
export const wade = (depth: number): number => along(FLOOD.slows, depth);

export interface Pool {
  id: string; x0: number; x1: number; z0: number; z1: number;
  /** its lowest ground, and its top now: not above it, and it is dry. On a slope both are meant at the middle */
  floor: number; top: number;
  /** a run: metres down for each metre along x and z. The water lies along the slope */
  falls?: { x: number; z: number };
  /** a run over so many steps; none: a bare slope */
  steps?: number;
  /** how fast it goes, and which way (m/s) */
  runs?: { x: number; z: number };
  /** where he climbs out */
  outs?: readonly Vec[];
}
/**
 * Whoever stands in it. `wade` is what is left of his speed (climber.ts, foe.ts), and only of what goes level, on his feet: his way out
 * is as quick as ever (a jump up, a second one, the hook, a wall), and a blow is told for as long as on dry ground, or it would not be fair.
 */
export interface Wader { readonly pos: Vec; wade?: number }
interface Kept extends Pool { water: Water; belt: Belt | null; to: number; speed: number; then: (() => void)[] }

export class Flood {
  readonly pools: readonly Pool[];
  /** for the yard's catches: the same water, so that he swims in it when it is over his head */
  readonly waters: Water[]; readonly belts: Belt[];
  private readonly all: Kept[];
  constructor(pools: readonly Pool[]) {
    this.pools = this.all = pools.map((p) => {
      const k = { ...p, to: p.top, speed: 0, then: [], belt: null } as unknown as Kept; k.water = { id: p.id, x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, top: p.top, floor: p.floor, outs: p.outs };
      const v = p.runs, l = v ? Math.hypot(v.x, v.z) : 0;
      if (v && l) {
        // (as long as the pool is that way, as wide as it is across, on its ground)
        const ux = v.x / l, uz = v.z / l, mx = (p.x0 + p.x1) / 2, mz = (p.z0 + p.z1) / 2, hx = (p.x1 - p.x0) / 2, hz = (p.z1 - p.z0) / 2, long = Math.abs(ux) * hx + Math.abs(uz) * hz, half = Math.abs(uz) * hx + Math.abs(ux) * hz, down = (ux * (p.falls?.x ?? 0) + uz * (p.falls?.z ?? 0)) * long;
        k.belt = { id: `${p.id}-runs`, a: { x: mx - ux * long, y: p.floor + down, z: mz - uz * long }, b: { x: mx + ux * long, y: p.floor - down, z: mz + uz * long }, half, speed: 0 };
      }
      return k;
    });
    this.waters = this.all.filter((k) => !k.falls).map((k) => k.water); this.belts = this.all.flatMap((k) => (k.belt ? [k.belt] : [])); for (const k of this.all) this.settle(k);
  }
  private one(id: string): Kept { const k = this.all.find((p) => p.id === id); if (!k) throw new Error(`there is no water called ${id}`); return k; }
  /** It goes to that height, up or down, at so many metres a second. A later word replaces an earlier one. */
  rise(id: string, to: number, speed: number, then?: () => void): void {
    if (!(speed > 0)) throw new Error(`${id} would never get there at ${speed} m/s`);
    const k = this.one(id); k.to = to; k.speed = speed; k.then = then ? [then] : [];
  }
  /** it stays where it is */
  halt(id: string): void { const k = this.one(id); k.to = k.top; k.speed = 0; k.then = []; }
  /** m/s it rises just now; less than 0: it runs off */
  rate(id: string): number { const k = this.one(id); return Math.sign(k.to - k.top) * k.speed; }

  private settle(k: Kept): void { k.water.top = k.top; if (k.belt) k.belt.speed = Math.hypot(k.runs!.x, k.runs!.z) * along(FLOOD.takes, k.top - k.floor); }
  /** The pool these feet are in or over: of two streets, one under the other, the one he is on. */
  private under(p: Vec): Kept | null {
    let best: Kept | null = null;
    for (const k of this.all) {
      if (p.x < k.x0 || p.x > k.x1 || p.z < k.z0 || p.z > k.z1 || p.y < this.ground(k, p) - 1) continue;
      if (!best || this.ground(k, p) > this.ground(best, p)) best = k;
    }
    return best;
  }
  private lean(k: Pool, p: { x: number; z: number }): number { return k.falls ? -(k.falls.x * (p.x - (k.x0 + k.x1) / 2) + k.falls.z * (p.z - (k.z0 + k.z1) / 2)) : 0; }
  private ground(k: Pool, p: Vec): number { return k.floor + this.lean(k, p); }
  /** Where the top of the water is over or under this place; null where there is none. */
  height(p: Vec): number | null { const k = this.under(p); return k && k.top > k.floor + 1e-6 ? k.top + this.lean(k, p) : null; }
  /** how much of it stands over a foot at this place (m); 0: dry */
  depth(p: Vec): number { const h = this.height(p); return h === null ? 0 : Math.max(0, h - p.y); }
  /** The same for somebody who stands there: a body rides its skin's width over the floor, its soles do not, and a finger of water is no deeper than that. */
  over(body: { readonly pos: Vec }): number { const { x, y, z } = body.pos; return this.depth({ x, y: y - M.bodySkin, z }); }
  /** how fast it goes there, and which way (m/s) */
  runs(p: Vec): { x: number; z: number } { const k = this.under(p); return k?.runs && this.depth(p) > 0 ? { ...k.runs } : { x: 0, z: 0 }; }

  tick(dt: number, bodies: readonly Wader[] = []): void {
    for (const k of this.all) {
      if (k.top === k.to) continue;
      const step = k.speed * dt; k.top = Math.abs(k.to - k.top) <= step + 1e-9 ? k.to : k.top + Math.sign(k.to - k.top) * step; this.settle(k);
      if (k.top === k.to) for (const f of k.then.splice(0)) f();
    }
    for (const b of bodies) b.wade = wade(this.over(b));
  }
}
