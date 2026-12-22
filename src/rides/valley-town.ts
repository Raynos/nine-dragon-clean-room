// The town on the valley's slopes (row K28): the city's model gives the great houses there and the rock between them; this fills the rock.
// Up every cliff climb houses one on the other, each a little back from the one below and none quite over it, with bare rock and trees left
// between one quarter and the next; along the edge of every terrace, and halfway up the high walls, runs a street of shops. A quarter has
// its own colours and its own size of house: huts here, great blocks there. High up there are towers against the sky, and the bottom is
// full to the river's edge. Boxes for the tower kit, which dresses them (valley-bake.ts). Nothing one can walk on, and nothing near the
// line: the bake asks clear.ts.
import { Rng, vnoise } from '../core/rng';
import { CLOTH, FLOOR, FRONTS, GLOW, HOMES, type P3, type Piece, PLAIN, SHOP, TIN } from '../look/towers/clothe';
import type { Face, Ground } from './rail-wild';

const DECK: P3 = [0.36, 0.35, 0.34], ROOFS: readonly P3[] = [[0.33, 0.35, 0.37], [0.36, 0.17, 0.09], [0.18, 0.31, 0.3], [0.43, 0.16, 0.11]];
/** what most of a quarter is painted in: concrete, cream, brick, plaster, a few green or blue */
const QUARTERS: readonly (readonly number[])[] = [[9, 0, 8, 5], [10, 2, 0, 3], [4, 7, 5, 11], [9, 10, 1, 9], [8, 6, 9, 2], [5, 12, 8, 9]];
/** `stands`: what is there already. `faces`: the two cliffs with the tunnels' mouths in them */
export function town(ground: Ground, stands: readonly Piece[], faces: readonly Face[]): Piece[] {
  const { step, n, x0, z0, heights: h } = ground, rng = new Rng('valley town'), r = (a: number, b: number): number => a + (b - a) * rng.next(), out: Piece[] = [], one = <T,>(l: readonly T[]): T => l[Math.floor(rng.next() * l.length)];
  // (what stands already is found by cells of 16 m, and the town's own houses too, so that a great one keeps the small ones off)
  const W = 16, cells = new Map<number, Piece[]>(), add = (b: Piece): void => { if (Math.min(b.hx, b.hz) < 1.5 || b.hy < 2) return; const e = Math.hypot(b.hx, b.hz); for (let i = Math.floor((b.x - e) / W); i <= Math.floor((b.x + e) / W); i++) for (let k = Math.floor((b.z - e) / W); k <= Math.floor((b.z + e) / W); k++) { const id = i * 4099 + k, l = cells.get(id); if (l) l.push(b); else cells.set(id, [b]); } };
  for (const b of stands) add(b);
  const taken = (x: number, y: number, z: number): boolean => !!cells.get(Math.floor(x / W) * 4099 + Math.floor(z / W))?.some((b) => { const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), dx = x - b.x, dz = z - b.z; return Math.abs(y - b.y) < b.hy && Math.abs(dx * c + dz * s) < b.hx * 0.9 && Math.abs(dz * c - dx * s) < b.hz * 0.9; });
  /** the quarter a place is in: how large its houses are, and its colours */
  const size = (x: number, y: number, z: number): number => 0.7 + 1.7 * Math.pow(vnoise(x * 0.021 + 50, z * 0.021 + y * 0.013), 2), hue = (x: number, y: number, z: number): P3 => { const q = QUARTERS[Math.floor(vnoise(x * 0.017 + 9, z * 0.017 + y * 0.011 + 70) * 5.99)]; return FRONTS[one(q)]; };
  const bare = (x: number, y: number, z: number): boolean => vnoise(x * 0.028 + y * 0.012 + 21, z * 0.028 - y * 0.017 + 33) < 0.36;
  const put = (x: number, low: number, z: number, hx: number, floors: number, hz: number, yaw: number, dye: P3): boolean => { const hy = floors * FLOOR / 2; if (taken(x, low + hy, z)) return false; const b: Piece = { x, y: low + hy, z, hx, hy, hz, yaw, kind: HOMES, hue: dye }; out.push(b); add(b); return true; };
  /** houses up a wall, from `low` to `high`: `at` gives the wall's place there, (nx, nz) is the way out of it */
  const climb = (at: (y: number) => readonly [number, number], nx: number, nz: number, low: number, high: number): void => {
    // (over the wall's edge only what stands on the one below: nothing hangs before the sky)
    const yaw = Math.atan2(-nx, nz), end = high + r(-6, 13); let y = Math.floor(low / FLOOR) * FLOOR, stood = 0; const [x1, z1] = at((low + high) / 2); let dye = hue(x1, y, z1);
    while (y < end) {
      const [x0, z0] = at(Math.min(high, y + 5)), big = size(x0, y, z0), floors = Math.max(1, Math.round((1.5 + rng.next() * 4) * big)); if (bare(x0, y, z0) || rng.next() < 0.1) { y += FLOOR * 2; continue; } if (y > high - 4 && stood !== y) break;
      const [x, z] = at(Math.min(high, y + floors * FLOOR / 2)), hx = r(3, 6) * big, hz = r(2.8, 4.6) * (0.5 + big / 2), off = hz * 0.55 + r(-0.8, 2.4), along = r(-2.8, 2.8); if (rng.next() < 0.45) dye = hue(x, y, z);
      const is = put(x + nx * off - nz * along, y, z + nz * off + nx * along, hx, floors, hz, yaw + r(-0.07, 0.07), dye); y += FLOOR * floors; if (is) stood = y;
    }
  };
  /** a piece of street along a wall: its floor on brackets, lit shops behind, tin over them */
  const street = (x: number, y: number, z: number, nx: number, nz: number, half: number): void => {
    const yaw = Math.atan2(-nx, nz), Y = Math.round(y / FLOOR) * FLOOR, set = (out0: number, up: number, hx: number, hy: number, hz: number, kind: Piece['kind'], dye: P3): void => { out.push({ x: x + nx * out0, y: Y + up, z: z + nz * out0, hx, hy, hz, yaw, kind, hue: dye }); }, deep = r(2, 3.2);
    set(deep - 1.5, -0.25, half, 0.25, deep, PLAIN, DECK); set(deep - 1.7, -1, half * 0.9, 0.5, deep * 0.7, PLAIN, [0.2, 0.19, 0.19]); set(-0.6, 1.35, half * 0.96, 1.3, 1, SHOP, FRONTS[one([0, 4, 5, 10])]); set(0.9, 2.8, half, 0.06, 1.5, TIN, one(ROOFS)); set(deep * 2 - 1.6, 0.95, half, 0.05, 0.05, PLAIN, [0.3, 0.16, 0.1]);
  };
  const rock = (x: number, z: number): number => { const i = Math.round((x - x0) / step), j = Math.round((z - z0) / step); return i < 0 || j < 0 || i >= n || j >= n ? -99 : h[j * n + i]; };
  // (the streets first: houses stand over and under them)
  const lots: (() => void)[] = [];
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1], low = Math.min(a, b, c, d), high = Math.max(a, b, c, d), x = x0 + (i + 0.5) * step, z = z0 + (j + 0.5) * step;
    if (high < -20) continue;
    if (high - low > 14) {
      const gx = -(b + d - a - c) / 2, gz = -(c + d - a - b) / 2, l = Math.hypot(gx, gz) || 1, nx = gx / l, nz = gz / l, at = (y: number): readonly [number, number] => { const k = (0.5 - (y - low) / (high - low)) * step; return [x + nx * k, z + nz * k]; }, half = step * 0.52 * (Math.abs(nx) + Math.abs(nz));
      for (const y of high - low > 45 ? [high, high - 39] : [high]) { const [X, Z] = at(y); if (vnoise(X * 0.03 + 90, Z * 0.03 + y * 0.05) > 0.34 && rock(X - nx * 7, Z - nz * 7) > y - 5 && !taken(X + nx * 2, y + 1.5, Z + nz * 2)) street(X, y, Z, nx, nz, half); }
      lots.push(() => climb(at, nx, nz, Math.max(low, 0), high));
    } else lots.push(() => {
      const y = (a + b + c + d) / 4, bottom = y < 20, clump = vnoise(x * 0.03 + 11, z * 0.03 + 4), big = size(x, y, z); if (rng.next() > (bottom ? 0.6 : clump > 0.42 ? 0.72 : 0.12)) return;
      const tall = y > 250 && vnoise(x * 0.016 + 3, z * 0.016 + 71) > 0.52 && rng.next() < 0.55, floors = Math.round((tall ? 7 + rng.next() * 15 : bottom ? 2 + rng.next() * 8 : 2 + rng.next() * rng.next() * 7) * (0.6 + big * 0.4)), yaw = (vnoise(x * 0.012, z * 0.012 + 40) - 0.5) * 2.6 + r(-0.1, 0.1), X = x + r(-2, 2), Z = z + r(-2, 2), hx = r(2.8, 5) * big, hz = r(2.8, 4.4) * big, dye = hue(x, y, z), foot = Math.floor(low / FLOOR) * FLOOR;
      if (put(X, foot, Z, hx, floors, hz, yaw, dye) && floors > 4 && rng.next() < 0.6) put(X + r(-1.5, 1.5), foot + floors * FLOOR, Z + r(-1.5, 1.5), hx * r(0.55, 0.85), 1 + Math.floor(rng.next() * 3), hz * r(0.55, 0.85), yaw, dye);
    });
  }
  // (in no order, or the great houses of one corner would push all others the same way)
  for (let i = lots.length - 1; i > 0; i--) { const k = Math.floor(rng.next() * (i + 1)); [lots[i], lots[k]] = [lots[k], lots[i]]; } for (const lot of lots) lot();
  // the cliffs over and beside the tunnels: the train comes straight at them
  for (const f of faces) for (const side of [1, -1]) {
    for (const y of [168, 201, 240, 270]) for (let z = 14; z < 62; z += 8) if (vnoise(z * side * 0.05 + 4, y * 0.05) > 0.4) street(f.at(side * z, y)[0], y, side * z, f.out, 0, 4.2);
    for (let z = 13; z < 66; z += r(6, 10)) climb((y) => { const [x] = f.at(side * z, y); return [x, side * z]; }, f.out, 0, 118 + r(0, 20), 288);
  }
  return out;
}

/** The decks of the model are bare slabs. People have put stalls on them, a rail along the edge, lamps, washing and a hut or two */
export function lifeOnDecks(slabs: readonly Piece[]): Piece[] {
  const rng = new Rng('decks'), r = (a: number, b: number): number => a + (b - a) * rng.next(), out: Piece[] = [], one = <T,>(l: readonly T[]): T => l[Math.floor(rng.next() * l.length)], IRON: P3 = [0.3, 0.16, 0.1], CLOTHS: readonly P3[] = [[0.62, 0.1, 0.08], [0.72, 0.68, 0.6], [0.16, 0.36, 0.45], [0.68, 0.46, 0.14]];
  for (const b of slabs) {
    const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), top = b.y + b.hy, long = b.hx > b.hz, half = Math.max(b.hx, b.hz), across = Math.min(b.hx, b.hz);
    /** `a` along the deck, `w` across it, `y` over it */
    const put = (a: number, y: number, w: number, ha: number, hy: number, hw: number, kind: Piece['kind'], hue: P3): void => { const u = long ? a : w, v = long ? w : a; out.push({ x: b.x + u * c - v * s, y: top + y, z: b.z + u * s + v * c, hx: long ? ha : hw, hy, hz: long ? hw : ha, yaw: b.yaw ?? 0, kind, hue }); };
    for (const e of [-1, 1]) { for (const y of [0.5, 1]) put(0, y, e * (across - 0.06), half, 0.04, 0.04, PLAIN, IRON); if (Math.abs(b.z) < 55) for (let a = -half + 0.3; a <= half; a += 2.6) put(a, 0.5, e * (across - 0.06), 0.05, 0.5, 0.05, PLAIN, IRON); }
    put(0, -b.hy * 2 - 0.35, 0, half * 0.98, 0.35, across * 0.5, PLAIN, [0.17, 0.16, 0.16]);
    for (let a = -half + r(1, 4); a < half - 2; a += r(3.5, 8)) {
      const what = rng.next(), w = across > 2.2 ? r(-1, 1) * (across - 1.7) : 0; put(a - 1.6, 1.5, across - 0.2, 0.05, 1.5, 0.05, PLAIN, [0.15, 0.14, 0.15]); put(a - 1.6, 3, across - 0.3, 0.16, 0.1, 0.16, GLOW, [1, 0.56, 0.22]); if (across < 1.2) continue;
      if (what < 0.5) { const hw = Math.min(across * 0.45, 1.3), ha = r(1.2, 2), tin = rng.next() < 0.5; put(a, 1.2, w, ha, 1.2, hw, SHOP, FRONTS[one([0, 4, 5, 10])]); put(a, 2.5, w, ha + 0.4, 0.06, hw + 0.5, tin ? TIN : CLOTH, one(tin ? ROOFS : CLOTHS)); }
      else if (what < 0.75 && across > 1.9) { const hy = FLOOR * (what < 0.6 ? 1 : 0.5); put(a, hy, w * 0.6, r(1.5, 2.6), hy, Math.min(across * 0.7, 2.4), HOMES, FRONTS[one([0, 1, 4, 7, 9, 10])]); }
      else for (let t = 0; t < 4; t++) put(a + t * 0.62, 1.4, across - 0.12, 0.26, r(0.25, 0.55), 0.03, CLOTH, one(CLOTHS));
    }
  }
  return out;
}
