// What a place offers the people of the street. This is all the town knows of a District (plan.ts): marks, each a point on
// the paving and the way it faces. A District that is designed names its own marks; marksOf() finds some in a generated
// one, by looking for walls, shop fronts and cover, and goes when the last of those does. No three.js, no physics.
import { falls } from '../audio/place';
import { crossings } from '../city/crossings';
import { segDist } from '../city/geom';
import type { CityQuery } from '../city/query';
import type { DistrictId } from '../city/types';
import type { Vec } from '../core/hook';
import { hash2, Rng } from '../core/rng';
import type { Nav } from '../foes/nav';
import { DENS } from '../game/dens';
import { pointOf } from '../game/where';
import { COL, colOf, mid, STOREY, type Columns } from '../world/columns';

/**
 * - stall: the middle of a stall's back, facing its customers
 * - bench: two or three sit here, facing this way
 * - shelter: somewhere to stand, out of the rain
 * - street: somewhere to stand, in the open
 * - landmark: the middle of the paving before it, facing it
 * - open: the middle of the widest open paving, 6 m of it all round
 * - balcony: at its rail, facing out
 */
export type MarkKind = 'stall' | 'bench' | 'shelter' | 'street' | 'landmark' | 'open' | 'balcony';
export interface Mark {
  kind: MarkKind;
  x: number; y: number; z: number;
  /** forward is (sin, cos), as the hero's */
  face: number;
  /** on the main street or in the heart of the place: these fill first */
  main: boolean;
  /** does the rain stay off it? A shelter's always does, under a stall's canopy too */
  dry: boolean;
}

/** open paving left before anybody who stands, and before a stall with its customers (m) */
export const LANE = 2.2;
/** a stall, from the back out: the counter's front, its length, its height, the canopy, and how far its customers reach */
export const STALL = { deep: 1.3, long: 1.7, high: 0.95, canopy: 2.35, reach: 2.3 } as const;
/** more than this falling on you (audio/place.ts, falls) is being out in the rain */
const WET = 0.12;
/** nobody stops this near a ride's door, a place's middle (quests like those) or a den (m) */
const DOOR = 5, MIDDLE = 4.5, DEN = 13;
/** and this much paving round a landmark is for what goes on there */
const BEFORE = 8;
/** open paving round its middle for what a whole crowd watches, and a balcony is at least this high over the street (m) */
const OPEN = 6.5, HIGH = 3.5;

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
interface Wall { x: number; y: number; z: number; out: readonly [number, number]; shop: boolean; door: boolean; main: boolean; /** open paving before it */ deep: number; /** open along it, each way */ along: number }

/** Marks in a District as the generator left it, the same ones every time. Its first street is the main one, its first place the heart. */
export function marksOf(district: DistrictId, cols: Columns, nav: Nav, query: CityQuery): Mark[] {
  const rng = new Rng(`marks ${district}`), d = cols.plan.districts.find((k) => k.id === district)!, marks: Mark[] = [];
  const stations = cols.plan.rides.flatMap((r) => r.stations), dens = DENS.filter((k) => !k.passing).map((k) => pointOf(k.at)), middles = d.places.map((p) => pointOf(p.id));
  const off = (p: Vec, q: Vec): number => Math.hypot(p.x - q.x, (p.y - q.y) * 2, p.z - q.z);
  const kept = (p: Vec): boolean => stations.some((s) => segDist([p.x, p.y, p.z], s.door, s.at) < DOOR) || dens.some((q) => off(p, q) < DEN) || middles.some((q) => off(p, q) < MIDDLE);
  const roomy = (p: Vec, r: number): boolean => !kept(p) && marks.every((q) => off(p, q) >= (q.kind === 'landmark' ? Math.max(BEFORE, r) : q.kind === 'open' ? OPEN + r / 2 : r));
  const put = (kind: MarkKind, p: Vec, [dx, dz]: readonly [number, number], main: boolean, dry = falls(query, { x: p.x, y: p.y + 1.7, z: p.z }) < WET): void => { marks.push({ kind, x: p.x, y: p.y, z: p.z, face: Math.atan2(dx, dz), main, dry }); };

  // ---- before the landmark, on the side with the most open paving
  if (d.landmark) {
    const [x, , z] = d.landmark.beacon, y = (middles[0] ?? { y: d.landmark.beacon[1] }).y;
    let best: { p: Vec; dir: [number, number]; room: number } | null = null;
    for (let i = 0; i < 16; i++) {
      const dir: [number, number] = [Math.sin((i * Math.PI) / 8), Math.cos((i * Math.PI) / 8)];
      for (let r = 4; r < 26; r++) {
        const foot = nav.nearest({ x: x + dir[0] * r, y, z: z + dir[1] * r }, 0.5);
        if (!foot) continue;
        const p = { x: x + dir[0] * (r + 4), y: foot.y, z: z + dir[1] * (r + 4) };
        if (!nav.lineClear(foot, p) || kept(p)) break;
        let room = 0;
        for (let a = 0; a < 12; a++) for (let l = 2; l <= 8 && nav.lineClear(p, { x: p.x + Math.sin((a * Math.PI) / 6) * l, y: p.y, z: p.z + Math.cos((a * Math.PI) / 6) * l }); l += 2) room += l;
        if (!best || room > best.room) best = { p, dir, room };
        break;
      }
    }
    if (best) put('landmark', best.p, [-best.dir[0], -best.dir[1]], true);
  }

  // ---- the widest open paving of its places, not before the landmark
  {
    const found: { p: Vec; room: number }[] = [];
    for (const p of d.places) {
      const xs = p.poly.map((q) => q[0]), zs = p.poly.map((q) => q[1]);
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1.5) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1.5) {
        const at = nav.nearest({ x, y: p.y, z }, 0.5);
        if (!at || Math.abs(at.y - p.y) > 1 || stations.some((s) => segDist([at.x, at.y, at.z], s.door, s.at) < DOOR + OPEN) || dens.some((q) => off(at, q) < DEN + 3) || marks.some((q) => off(at, q) < OPEN + 4)) continue;
        let room = Infinity;
        for (let a = 0; a < 16 && room > OPEN; a++) { let l = 0; while (l < 12 && nav.lineClear(at, { x: at.x + Math.sin((a * Math.PI) / 8) * (l + 1), y: at.y, z: at.z + Math.cos((a * Math.PI) / 8) * (l + 1) })) l++; room = Math.min(room, l); }
        if (room >= OPEN) found.push({ p: at, room });
      }
      if (found.length) break;
    }
    const beacon = marks[0], best = found.sort((a, b) => b.room - a.room)[0];
    if (best) { const a = beacon ? Math.atan2(beacon.x - best.p.x, beacon.z - best.p.z) : 0; put('open', best.p, [Math.sin(a), Math.cos(a)], true); }
  }

  // ---- every wall with the District's paving before it
  const walls: Wall[] = [], seen = new Set<string>();
  const tile = (x: number, y: number, z: number, main: boolean): void => {
    const i = colOf(x), j = colOf(z), f = cols.floorUnder(i, j, y + 1);
    if (!f || Math.abs(f.y - y) > 1.5 || !f.id.startsWith(`${district}/`)) return;
    const key = `${i},${j},${Math.round(f.y)}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (Math.max(...f.corners) - Math.min(...f.corners) > 0.5) return; // nobody sits on a stair
    for (const [di, dj] of DIRS) {
      const k = Math.floor((f.y + 1.2) / STOREY), up = Math.floor((f.y + 2.2) / STOREY);
      if (cols.openAt(i + di, j + dj, k) || cols.openAt(i + di, j + dj, up)) continue;
      const foot = nav.nearest({ x: mid(i) + di * 0.5, y: f.y, z: mid(j) + dj * 0.5 }, 0.6);
      if (!foot) continue;
      // (generate.ts, door: which walls show a shop front, and which a door)
      const h = hash2(i * 2 + di, j * 2 + dj, Math.round(f.y)), at = { x: mid(i) + (di * COL) / 2, y: foot.y, z: mid(j) + (dj * COL) / 2 };
      const reach = (from: number, dx: number, dz: number, most: number): number => { const a = { x: at.x - di * from, y: at.y, z: at.z - dj * from }; let n = 0; while (n < most && nav.lineClear(a, { x: a.x + dx * (n + 0.5), y: at.y, z: a.z + dz * (n + 0.5) })) n += 0.5; return n; };
      walls.push({ ...at, out: [-di, -dj], main, shop: h >= 0.16 && h < 0.5, door: h < 0.16, deep: 0.5 + reach(0.5, -di, -dj, 6), along: Math.min(reach(0.6, dj, di, 2.5), reach(0.6, -dj, -di, 2.5)) });
    }
  };
  const around = (n: number): void => {
    const p = d.places[n], xs = p.poly.map((q) => q[0]), zs = p.poly.map((q) => q[1]);
    for (let x = Math.min(...xs) - 1; x <= Math.max(...xs) + 1; x += 2) for (let z = Math.min(...zs) - 1; z <= Math.max(...zs) + 1; z += 2) tile(x, p.y, z, n === 0);
  };
  if (d.places.length) around(0);
  d.streets.forEach((s, k) => {
    for (let n = 0; n + 1 < s.path.length; n++) {
      const a = s.path[n], b = s.path[n + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, w = s.width / 2 + 0.5;
      for (let t = 0; t <= l; t += 1) for (let u = -w; u <= w; u += 1) tile(a[0] + ((b[0] - a[0]) * t - (b[2] - a[2]) * u) / l, a[1] + ((b[1] - a[1]) * t) / l, a[2] + ((b[2] - a[2]) * t + (b[0] - a[0]) * u) / l, k === 0);
    }
  });
  for (let n = 1; n < d.places.length; n++) around(n);
  rng.shuffle(walls);

  // ---- stalls: out on a wide place, with open paving all round, and at shop fronts
  d.places.forEach((p, n) => {
    const xs = p.poly.map((q) => q[0]), zs = p.poly.map((q) => q[1]), wide = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    for (let tries = 0, put7 = 0; wide > 30 && tries < 200 && put7 < 7; tries++) {
      const x = rng.range(Math.min(...xs), Math.max(...xs)), z = rng.range(Math.min(...zs), Math.max(...zs)), out = DIRS[rng.int(0, 3)], at = { x: x + out[0] * 1.2, y: p.y, z: z + out[1] * 1.2 }, r = STALL.reach + LANE - 0.6;
      if (off(at, middles[n]) < 9 || !roomy(at, 8) || !Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6).every((a) => nav.lineClear(at, { x: at.x + Math.sin(a) * r, y: p.y, z: at.z + Math.cos(a) * r }))) continue;
      put('stall', { x, y: p.y, z }, out, n === 0, true);
      put7++;
    }
  });
  for (const w of walls) if (w.shop && w.deep >= STALL.reach + LANE && w.along >= 1.9 && roomy(w, 5.5)) put('stall', w, w.out, w.main, true);
  // ---- benches, and then somewhere to stand, along the walls that are left
  for (const dry of [true, false]) for (const w of walls) {
    if (w.door || w.deep < 1 + LANE || w.along < 1.5 || !roomy(w, 7)) continue;
    const p = { x: w.x + w.out[0] * 0.55, y: w.y, z: w.z + w.out[1] * 0.55 };
    if (falls(query, { x: p.x, y: p.y + 1.7, z: p.z }) < WET === dry) put('bench', p, w.out, w.main, dry);
  }
  for (const w of walls) {
    if (w.door || w.deep < 0.6 + LANE || !roomy(w, 2.6)) continue;
    const p = { x: w.x + w.out[0] * 0.6, y: w.y, z: w.z + w.out[1] * 0.6 }, dry = falls(query, { x: p.x, y: p.y + 1.7, z: p.z }) < WET;
    put(dry ? 'shelter' : 'street', p, w.out, w.main, dry);
  }
  // ---- and over it all, the balconies that hang in its streets, the nearest to its heart first
  const heart = middles[0] ?? marks[0];
  for (const c of crossings(query).filter((k) => k.kind === 'balcony' && k.over > HIGH && k.id.startsWith(`${district}/`)).sort((a, b) => (heart ? off({ x: a.at[0], y: a.at[1], z: a.at[2] }, heart) - off({ x: b.at[0], y: b.at[1], z: b.at[2] }, heart) : 0))) {
    const to = c.from ? (c.from[0] - c.at[0]) * c.across[0] + (c.from[2] - c.at[2]) * c.across[1] : 1, k = to < 0 ? -1 : 1, out = [c.across[0] * k, c.across[1] * k] as const;
    put('balcony', { x: c.at[0] + out[0] * (c.length / 2 - 0.35), y: c.at[1], z: c.at[2] + out[1] * (c.length / 2 - 0.35) }, out, false);
  }
  return marks;
}
