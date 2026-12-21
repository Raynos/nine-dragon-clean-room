// What a place does to what you hear: how much water falls here, on the roof over you, and beyond it; how much the walls
// give back; and whose sound this is. Read off the plan of the city and the solid world, a little each frame. No sound here.
import type { CityQuery } from '../city/query';
import type { DistrictId } from '../city/types';
import type { BedId } from './ambience';
import { bedOf } from './ambience';
import type { Stratum, Vec3 } from './types';

/** what it asks of the city: the plan's own answer (city/query.ts), or a hand-built city's (ground/ears.ts) */
export interface Whereabouts {
  /** Highest surface exposed to actual rain. Includes awnings absent from physics. */
  rainTop?(x: number, z: number): number;
  readonly plan: { readonly districts: readonly { readonly id: string; readonly streets: readonly { readonly id: string; readonly covered?: boolean }[] }[] };
  at(x: number, y: number, z: number): { solid: boolean; on: string | null; fill: string; district: DistrictId | null; stratum: { id: Stratum } | null };
  deckAt: CityQuery['deckAt'] | ((x: number, y: number, z: number, up: number) => boolean);
}
/** metres to the first solid thing that way, at most `max`; null for none */
export type Ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number) => number | null;
export interface Air {
  bed: BedId | null;
  /** 0 to 1: the open sky over you */
  sky: number;
  /** rain falling round you; drumming on what covers you; heard from where the sky is open near by. 0 to 1 */
  rain: number; roof: number; beyond: number;
  /** 0 to 1: how much the place gives back */
  echo: number;
}

const NEAR = 34, STEP = 2.5, clamp = (x: number) => Math.min(1, Math.max(0, x));
/** up, and leaning out */
const UP: readonly (readonly [number, number, number])[] = [[0, 1, 0], ...[0, 1, 2, 3].map((i): [number, number, number] => { const a = (i * Math.PI) / 2 + 0.4; return [Math.sin(a) * 0.37, 0.93, Math.cos(a) * 0.37]; })];
/** where it listens for rain that does not fall on you: m, at two heights */
const ROUND = [[9, 1], [9, 4], [22, 3], [22, 6]].flatMap(([d, h], k) => [0, 1, 2].map((i) => { const a = ((i + k * 0.4) * 2 * Math.PI) / 3; return { x: Math.sin(a) * d, y: h, z: Math.cos(a) * d, d }; }));
const WALLS = [0, 1, 2, 3, 4, 5].map((i) => [Math.sin((i * Math.PI) / 3 + 0.2), Math.cos((i * Math.PI) / 3 + 0.2)] as const);


/** metres of open air from here, that way; Infinity: the sky. The plan knows the whole Mass; the solid world only what is loaded. */
export function above(q: Whereabouts, p: Vec3, [dx, dy, dz]: readonly [number, number, number] = UP[0]): number {
  for (let t = STEP; ; t += STEP) {
    const x = p.x + dx * t, y = p.y + dy * t, z = p.z + dz * t;
    if (y > 500 || Math.abs(x) > 250 || Math.abs(z) > 250) return Infinity;
    if (q.at(x, y, z).solid || q.deckAt(x, y, z, STEP)) return t;
  }
}
/**
 * How much falls at a point, 0 to 1. Under the sky, all of it. Down a Well, nearly all. In a street inside the Mass, what
 * runs off everything above: the taller the canyon, the more of it. Under a street's own roof, none.
 */
export function falls(q: Whereabouts, p: Vec3, dir = UP[0]): number {
  if (q.rainTop) return q.rainTop(p.x + dir[0], p.z + dir[2]) > p.y ? 0 : 1;
  const s = q.at(p.x, p.y, p.z);
  if (s.solid) return 0;
  const h = above(q, p, dir);
  if (h === Infinity) return 1;
  if (s.fill === 'well') return 0.8;
  return s.on && roofed(q).has(s.on) ? 0 : 0.5 * clamp((h - 3) / 22);
}
const roofs = new WeakMap<Whereabouts, ReadonlySet<string>>();
function roofed(q: Whereabouts): ReadonlySet<string> {
  let r = roofs.get(q);
  if (!r) roofs.set(q, (r = new Set(q.plan.districts.flatMap((d) => d.streets.filter((x) => x.covered).map((x) => x.id)))));
  return r;
}
/** how much of the rain gets this far down: the deeper, the more of it has run off on something */
export const depth = (y: number): number => clamp(0.3 + 0.7 * clamp((y - 20) / 270));

/** Call tick once a frame: each call is one or two short looks, a whole turn takes about half a second. */
export class Listener {
  readonly air: Air = { bed: null, sky: 0, rain: 0, roof: 0, beyond: 0, echo: 0.3 };
  private i = 0;
  private up = UP.map(() => 0);
  private fall = UP.map(() => 0);
  private high = UP.map(() => NEAR);
  private round = ROUND.map(() => 0);
  private wall = WALLS.map(() => 12);
  private overRoof = 0;
  private lost = 0;
  private at: Vec3 | null = null;
  constructor(private q: Whereabouts, private ray: Ray) {}

  /** `wet`: how hard it rains on the city, 0 to 1 */
  tick(p: Vec3, wet: number): Air {
    const { air, q } = this;
    // put somewhere else: everything at once
    const jumped = !this.at || Math.hypot(p.x - this.at.x, p.y - this.at.y, p.z - this.at.z) > 15;
    this.at = { ...p };
    for (let n = jumped ? UP.length + ROUND.length + WALLS.length + 1 : 1; n > 0; n--) this.look(p);
    const spot = q.at(p.x, p.y, p.z);
    // (a corner of a wall, a moment in the air: what it was)
    // a back lane lies outside its District's bounds, but its name does not
    const named = spot.on?.split('/')[0], d = (named && q.plan.districts.some((k) => k.id === named) ? (named as DistrictId) : null) ?? spot.district;
    this.lost = d || jumped ? 0 : this.lost + 1;
    if (d || jumped || this.lost > 90) air.bed = bedOf(d, spot.stratum?.id ?? null);

    air.sky = this.up.reduce((a, b) => a + b, 0) / UP.length;
    // A train passes overhead faster than the round-robin sound rays.
    // A moving lid, or a step out of a doorway, must switch the mix now.
    const coverY = q.rainTop?.(p.x, p.z);
    const roof = coverY === undefined ? this.high[0] : Math.max(0, coverY-p.y);
    const down = depth(p.y), here = coverY === undefined ? this.fall.reduce((a, b) => a + b, 0) / UP.length
      : UP.reduce((a, u) => a + falls(q, p, u), 0) / UP.length;
    const near = Math.max(...this.round.map((v, i) => v * (ROUND[i].d < 12 ? 1 : 0.55)));
    const some = this.round.reduce((a, b) => a + b, 0) / ROUND.length;
    air.rain = wet * down * here;
    // an awning a hand over your head is loud, a hall's roof is not
    const hit = coverY === undefined ? this.overRoof : roof > 0 ? 1 : 0;
    air.roof = wet * down * (1 - here) * hit * clamp(1.15 - roof / 16);
    air.beyond = wet * down * (1 - 0.75 * here) * clamp(0.7 * near + 0.6 * some);
    const cover = this.high.filter((h) => h < NEAR).length / UP.length, size = [...this.wall].sort((a, b) => a - b)[WALLS.length >> 1];
    // a lane gives a little back; a roofed hall a lot; the open next to nothing
    air.echo = clamp(0.1 + 0.16 * clamp(1 - size / 14) + cover * (0.12 + 0.5 * clamp((Math.min(size, 20) + Math.min(roof, 20)) / 30)));
    return air;
  }
  private look(p: Vec3): void {
    const { q, ray } = this, i = this.i++ % (UP.length + ROUND.length + WALLS.length + 1);
    if (i < UP.length) {
      const u = UP[i], h = ray(p.x, p.y, p.z, u[0], u[1], u[2], NEAR);
      this.high[i] = h ?? NEAR;
      // (an eave or an awning that the plan does not know keeps the rain off as well)
      this.fall[i] = !q.rainTop && h !== null && h < Math.min(NEAR, above(q, p, u)) - 2 * STEP ? 0 : falls(q, p, u);
      this.up[i] = h === null && this.fall[i] === 1 ? 1 : 0;
      return;
    }
    let k = i - UP.length;
    if (k === 0) { const s = q.at(p.x, p.y, p.z).on, own = s && roofed(q).has(s); this.overRoof = own ? 0.6 : this.high[0] < NEAR ? falls(q, { x: p.x, y: p.y + this.high[0] + 1.5, z: p.z }) : 0; return; }
    if (--k < WALLS.length) { const [x, z] = WALLS[k]; this.wall[k] = ray(p.x, p.y, p.z, x, 0, z, 30) ?? 30; return; }
    const r = ROUND[k - WALLS.length], s = { x: p.x + r.x, y: p.y + r.y, z: p.z + r.z };
    this.round[k - WALLS.length] = falls(q, s);
  }
}
