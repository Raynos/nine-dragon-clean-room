// What people have built on to a tower in fifty years, so that no house is a smooth box: the fronts of neighbours in their own colours,
// rooms pushed out over the street, cages, balconies with washing, awnings and air boxes; galleries with lit shops, a rail and a tin roof;
// shafts, pipes and neon down the edges; and on top huts, tanks, gardens, skylights, washing, people and aerials.
// It changes no wall and no floor: everything it gives is added in front of a wall that is there, or stands on a roof that is there.
//
//   const more = clothe(blocks, line, { near: 45, reach: 190, clear: 5 });      // more blocks, for the same draw as the houses (mesh.ts)
//
// Three distances, by how close a house comes to `line` (the points an eye goes past). Near: all of it. Middle, up to `reach`: what is
// large enough to see. Far: only what breaks the outline. What nobody can see from the line, because another house stands before it,
// isn't made.
//
// Cost: no draw of its own; 12 triangles a block. How many it made says `clothe(...).length`.
import { Rng } from '../../core/rng';

export type P3 = readonly [number, number, number];
/** a box as the gorge has it (rides/cable-gorge.ts Block): its middle, half its sizes, its turn from x to z */
export interface Piece { x: number; y: number; z: number; hx: number; hy: number; hz: number; kind?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 10; yaw?: number; hue?: P3; /** a round thing that fills the box: a tree's crown, a lantern, a head */ round?: boolean; /** built on to a house, so it needs one behind it (loose() finds what has none) */ added?: boolean }
/** what a block is painted as (paint.ts): plain, homes with windows, (2 is a terrace's lit edge), a lit shop front, (4 the market's canvas), tin, cloth, a lamp or a tube of neon, a cage of bars, (9 is a sign, in lists from the plan), leaves */
export const PLAIN = 0, HOMES = 1, SHOP = 3, TIN = 5, CLOTH = 6, GLOW = 7, CAGE = 8, LEAF = 10;
/** a storey, m: floors lie at whole times this, in the paint too */
export const FLOOR = 3;

const CONCRETE: P3 = [0.36, 0.35, 0.34], DARK: P3 = [0.15, 0.145, 0.15], RUST: P3 = [0.36, 0.17, 0.09], WOOD: P3 = [0.24, 0.14, 0.08], BOX: P3 = [0.48, 0.48, 0.46], SKIN: P3 = [0.1, 0.07, 0.06], BULB: P3 = [1, 0.56, 0.22];
/** fronts: the street kit's walls (WALLS in ../street/dress.ts, each scan's mean times its tint), so that a street and the tower over it are one; and some painted ones */
export const FRONTS: readonly P3[] = [[0.35, 0.32, 0.25], [0.32, 0.29, 0.23], [0.34, 0.3, 0.21], [0.59, 0.61, 0.49], [0.32, 0.15, 0.11], [0.28, 0.25, 0.21], [0.26, 0.43, 0.39], [0.17, 0.15, 0.12], [0.25, 0.23, 0.19], CONCRETE, [0.5, 0.46, 0.36], [0.46, 0.24, 0.17], [0.28, 0.34, 0.42]];
const TINS: readonly P3[] = [[0.33, 0.35, 0.37], RUST, [0.18, 0.31, 0.3], [0.43, 0.16, 0.11], [0.24, 0.31, 0.42], [0.4, 0.38, 0.33]];
const CLOTHS: readonly P3[] = [[0.62, 0.1, 0.08], [0.72, 0.68, 0.6], [0.16, 0.36, 0.45], [0.68, 0.46, 0.14], [0.2, 0.42, 0.28], [0.5, 0.2, 0.34], [0.8, 0.78, 0.74]];
const COATS: readonly P3[] = [DARK, WOOD, [0.12, 0.15, 0.2], [0.34, 0.1, 0.08]], GREENS: readonly P3[] = [[0.09, 0.2, 0.07], [0.13, 0.26, 0.09], [0.07, 0.15, 0.08], [0.2, 0.28, 0.1]];
const NEON: readonly P3[] = [[1, 0.1, 0.16], [1, 0.14, 0.55], [0.06, 0.92, 0.78], [1, 0.42, 0.1], [0.55, 0.22, 1]];

export interface Clothing {
  /** how close a wall must be for the small things (m), and how far off anything is hung on it at all */ near: number; reach: number;
  /** nothing comes nearer to the line than this (m), from `under` below its points to `over` above them */ clear: number; under?: number; over?: number; /** half the length of what goes along it, for it is as long before and behind each point (m) */ long?: number;
  /** how far below and above the line walls are still dressed (m) */ down?: number; up?: number; seed?: string; /** all that stands there and may hide a wall, if that is more than the houses to be dressed */ among?: readonly Piece[];
  /** where real balconies are to hang: filled in here instead of the plain boxes, on the walls close by */ spots?: Spot[];
}
/** a place for a real balcony (hang.ts): the middle of its wall's line at the floor's height, and the turn that brings +z out of the wall */
export interface Spot { what: 'cage-window' | 'flower-box' | 'washing'; x: number; y: number; z: number; yaw: number; lit: boolean; hue: P3 }
/** draws on one side of a house: `a` along it, `y` up, `q` out from it, then half its sizes the same way */
type Side = (a: number, y: number, q: number, ha: number, hy: number, hq: number, hue: P3, kind?: Piece['kind']) => void;

/** boxes found by where they stand */
class Standing {
  private readonly cells = new Map<number, Piece[]>(); private static readonly WIDE = 16;
  constructor(all: readonly Piece[]) { const W = Standing.WIDE; for (const b of all) { const r = Math.hypot(b.hx, b.hz); for (let i = Math.floor((b.x - r) / W); i <= Math.floor((b.x + r) / W); i++) for (let k = Math.floor((b.z - r) / W); k <= Math.floor((b.z + r) / W); k++) { const id = i * 4099 + k, l = this.cells.get(id); if (l) l.push(b); else this.cells.set(id, [b]); } } }
  /** is the point in a house? */
  at(x: number, y: number, z: number, but?: Piece): boolean {
    const l = this.cells.get(Math.floor(x / Standing.WIDE) * 4099 + Math.floor(z / Standing.WIDE)); if (!l) return false;
    for (const b of l) { if (b === but || Math.abs(y - b.y) > b.hy) continue; const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), dx = x - b.x, dz = z - b.z; if (Math.abs(dx * c + dz * s) < b.hx && Math.abs(dz * c - dx * s) < b.hz) return true; } return false;
  }
  /** is there nothing between the two? Steps of 4 m: what is thinner than that hides nothing that matters here */
  sees(a: P3, x: number, y: number, z: number): boolean { const dx = a[0] - x, dy = a[1] - y, dz = a[2] - z, n = Math.ceil(Math.hypot(dx, dy, dz) / 4); for (let i = 1; i < n; i++) if (this.at(x + dx * i / n, y + dy * i / n, z + dz * i / n)) return false; return true; }
}

/** do two boxes come within `gap` of each other? */
export function touch(a: Piece, b: Piece, gap: number): boolean {
  const far = a.hx + a.hz + b.hx + b.hz + gap; if (Math.abs(a.y - b.y) > a.hy + b.hy + gap || Math.abs(a.x - b.x) > far || Math.abs(a.z - b.z) > far) return false; const ca = Math.cos(a.yaw ?? 0), sa = Math.sin(a.yaw ?? 0), cb = Math.cos(b.yaw ?? 0), sb = Math.sin(b.yaw ?? 0), dx = b.x - a.x, dz = b.z - a.z, c = Math.abs(ca * cb + sa * sb), s = Math.abs(ca * sb - sa * cb);
  return Math.abs(dx * ca + dz * sa) < a.hx + c * b.hx + s * b.hz + gap && Math.abs(dz * ca - dx * sa) < a.hz + s * b.hx + c * b.hz + gap && Math.abs(dx * cb + dz * sb) < b.hx + c * a.hx + s * a.hz + gap && Math.abs(dz * cb - dx * sb) < b.hz + s * a.hx + c * a.hz + gap;
}
/** What is `added` and hangs on nothing: neither on a house nor on something that hangs on one, `gap` metres at most between them */
export function loose(all: readonly Piece[], gap = 0.3): Piece[] { // (a crown carries only crowns: no trunk hangs from its own)
  const W = 8, cells = new Map<string, Piece[]>(), over = (b: Piece, f: (id: string) => boolean | void): void => { const c = Math.abs(Math.cos(b.yaw ?? 0)), s = Math.abs(Math.sin(b.yaw ?? 0)), ex = c * b.hx + s * b.hz + gap, ez = s * b.hx + c * b.hz + gap, ey = b.hy + gap; for (let i = Math.floor((b.x - ex) / W); i <= Math.floor((b.x + ex) / W); i++) for (let j = Math.floor((b.y - ey) / W); j <= Math.floor((b.y + ey) / W); j++) for (let k = Math.floor((b.z - ez) / W); k <= Math.floor((b.z + ez) / W); k++) if (f(`${i},${j},${k}`)) return; };
  let left = all.filter((b) => b.added), fresh = all.filter((b) => !b.added);
  while (left.length && fresh.length) {
    cells.clear(); for (const b of fresh) over(b, (id) => { const l = cells.get(id); if (l) l.push(b); else cells.set(id, [b]); });
    const next: Piece[] = [], still: Piece[] = []; for (const b of left) { let ok = false; over(b, (id) => { if (cells.get(id)?.some((o) => (!(o.kind === LEAF && o.round) || (b.kind === LEAF && b.round)) && touch(b, o, gap))) ok = true; return ok; }); (ok ? next : still).push(b); } left = still; fresh = next;
  }
  return left;
}

/** green along the edges of a roof or a lawn, partly hanging over: no tree stands alone against the sky */
export function hedge(b: Piece, sides: readonly boolean[], put: (p: Piece) => void, rng: Rng): void {
  const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), top = b.y + b.hy;
  sides.forEach((on, i) => { if (!on) return; const onX = i % 2 === 0, e = i < 2 ? 1 : -1, half = onX ? b.hz : b.hx, edge = (onX ? b.hx : b.hz) - 0.1;
    for (let a = -half + 0.7; a < half - 0.4; a += 1 + rng.next() * 1.3) { if (rng.next() < 0.25) continue; const hangs = rng.next() < 0.45, long = 0.6 + rng.next() * 0.7, u = onX ? e * edge : a, w = onX ? a : e * edge, hy = hangs ? 0.5 + rng.next() * 0.8 : 0.3 + rng.next() * 0.25; put({ x: b.x + u * c - w * s, y: hangs ? top + 0.35 - hy : top + hy * 0.7, z: b.z + u * s + w * c, hx: onX ? 0.38 : long, hy, hz: onX ? long : 0.38, yaw: b.yaw ?? 0, kind: LEAF, hue: GREENS[Math.floor(rng.next() * GREENS.length)], round: true, added: true }); } });
}

export function clothe(blocks: readonly Piece[], line: readonly P3[], o: Clothing): Piece[] {
  const rng = new Rng(o.seed ?? 'clothe'), r = (a: number, b: number): number => a + (b - a) * rng.next(), pick = <T,>(l: readonly T[]): T => l[Math.floor(rng.next() * l.length)], chance = (p: number): boolean => rng.next() < p;
  const out: Piece[] = [], stand = new Standing((o.among ?? blocks).filter((b) => b.hx > 1 && b.hz > 1 && b.hy > 1)), { clear, under = 1, over = 7, down = 95, up = 90, long = 9 } = o;
  // what must stay free: each point of the line, and as far before and behind it as the car reaches
  const way = line.flatMap((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [-1, -0.5, 0, 0.5, 1].map((k): P3 => [p[0] + (b[0] - a[0]) / l * long * k, p[1], p[2] + (b[2] - a[2]) / l * long * k]); });
  const free = (b: Piece): boolean => { const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0); return !way.some((p) => { if (b.y - b.hy > p[1] + over || b.y + b.hy < p[1] - under) return false; const dx = p[0] - b.x, dz = p[2] - b.z, far = clear + b.hx + b.hz; if (Math.abs(dx) > far || Math.abs(dz) > far) return false; return Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - b.hx), Math.max(0, Math.abs(dz * c - dx * s) - b.hz)) < clear; }); };

  for (const b of blocks) {
    if ((b.kind ?? 1) !== HOMES || b.hy < 2.2 || Math.min(b.hx, b.hz) < 1.6) continue;
    const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), low = b.y - b.hy, top = b.y + b.hy;
    // the points of the line from which it may be seen: the nearest, and some before and behind
    let nearest = 0, d = Infinity; line.forEach((p, i) => { if (Math.abs(p[2] - b.z) - b.hz > d) return; const q = Math.hypot(Math.max(0, Math.abs(p[0] - b.x) - b.hx), Math.max(0, Math.abs(p[1] - b.y) - b.hy), Math.max(0, Math.abs(p[2] - b.z) - b.hz)); if (q < d) { d = q; nearest = i; } });
    if (d > o.reach * 1.6) continue;
    const eyes = [0, -5, 5, -12, 12].map((k) => nearest + k).filter((i) => i >= 0 && i < line.length).map((i) => line[i]), eye = line[nearest];
    const put = (u: number, y: number, w: number, hx: number, hy: number, hz: number, hue: P3, kind: Piece['kind'] = PLAIN): boolean => { const p: Piece = { x: b.x + u * c - w * s, y, z: b.z + u * s + w * c, hx, hy, hz, yaw: b.yaw ?? 0, kind, hue, added: true }; if (!free(p)) return false; out.push(p); return true; };
    const shows = (u: number, y: number, w: number): boolean => { const x = b.x + u * c - w * s, z = b.z + u * s + w * c; return !stand.at(x, y, z, b) && eyes.some((e) => stand.sees(e, x, y, z)); };
    const close = d < o.near * 0.7, middle = d < o.near * 1.35;

    if (shows(0, top + 1.5, 0) || shows(b.hx * 0.7, top + 2.5, b.hz * 0.7)) roof();
    if (d <= o.reach) sides();

    /** From above it's all one sees of a house: huts, tanks, frames with a mat on them, gardens, washing, skylights, a lamp by the stair, people, and rods into the sky */
    function roof(): void {
      const X = b.hx, Z = b.hz, spot = (k: number): [number, number] => [r(-k, k) * X, r(-k, k) * Z], posts = (u: number, w: number, a: number, q: number, h: number, t: number, hue: P3): void => { for (const e of [-1, 1]) for (const f of [-1, 1]) put(u + e * a, top + h / 2, w + f * q, t, h / 2, t, hue); };
      if (middle) for (const e of [-1, 1]) { put(e * (X - 0.1), top + 0.45, 0, 0.12, 0.45, Z, CONCRETE); put(0, top + 0.45, e * (Z - 0.1), X, 0.45, 0.12, CONCRETE); }
      if (middle && chance(0.45)) hedge(b, [chance(0.7), chance(0.4), chance(0.7), chance(0.4)], (p) => { if (free(p)) out.push(p); }, rng);
      for (let i = X * Z > 14 ? 1 + Math.floor(rng.next() * 3) : chance(0.6) ? 1 : 0; i > 0; i--) { const hx = Math.min(X * 0.55, r(1.2, 3)), hz = Math.min(Z * 0.55, r(1.2, 3.2)), hy = pick([1.3, 1.4, 2.6, 2.9]), u = r(-1, 1) * (X - hx), w = r(-1, 1) * (Z - hz), tin = chance(0.4); put(u, top + hy, w, hx, hy, hz, pick(tin ? TINS : FRONTS), HOMES); put(u + r(-0.2, 0.2), top + hy * 2 + 0.08, w, hx + 0.35, 0.08, hz + 0.35, pick(TINS), TIN); }
      if (chance(0.5)) { const [u, w] = spot(0.7), h = r(1.2, 3.4), k = r(0.8, 1.25); posts(u, w, k * 0.7, k * 0.7, h, 0.07, DARK); put(u, top + h + k, w, k, k, k * 0.72, [0.4, 0.4, 0.41]); put(u, top + h + k, w, k * 0.72, k * 1.02, k, [0.36, 0.36, 0.38]); }
      if (chance(0.45)) { const [u, w] = spot(0.5), a = r(1, 2.2), q = r(1, 2.2), h = r(2.1, 2.7), tin = chance(0.5); posts(u, w, a, q, h, 0.05, RUST); put(u, top + h, w, a + 0.2, 0.05, q + 0.2, pick(tin ? TINS : CLOTHS), tin ? TIN : CLOTH); }
      if (X * Z > 9 && d < o.reach) {
        if (chance(0.45)) { const [u, w] = spot(0.6); for (let i = 0; i < 3; i++) put(u, top + 0.2, w + i * 0.9 - 0.9, 1.1, 0.2, 0.3, WOOD); if (middle) for (let i = 0; i < 9; i++) put(u + r(-1.1, 1.1), top + r(0.45, 0.8), w + (i % 3) * 0.9 - 0.9 + r(-0.2, 0.2), r(0.16, 0.34), r(0.12, 0.35), r(0.16, 0.3), pick(GREENS)); else for (let i = 0; i < 3; i++) put(u, top + 0.55, w + i * 0.9 - 0.9, 1, 0.25, 0.28, pick(GREENS)); }
        if (chance(0.5)) { const u = r(-0.4, 0.4) * X, w = r(-0.8, 0.8) * Z, long = Math.min(X * 0.8, 3.2), rope = put(u, top + 1.92, w, long, 0.015, 0.015, DARK); for (const e of [-1, 1]) put(u + e * long, top + 1, w, 0.04, 1, 0.04, DARK); if (rope) for (let t = -long + 0.4; t < long; t += 0.66) if (chance(0.8)) { const h = r(0.3, 0.6); put(u + t, top + 1.9 - h, w, 0.27, h, 0.025, pick(CLOTHS), CLOTH); } }
        if (chance(0.4)) { const [u, w] = spot(0.7); put(u, top + 0.3, w, 0.95, 0.3, 0.7, DARK); put(u, top + 0.62, w, 0.82, 0.03, 0.57, chance(0.75) ? BULB : [0.6, 0.9, 1], GLOW); }
        if (chance(0.65)) { const [u, w] = spot(0.8); put(u, top + 1.2, w, 0.04, 1.2, 0.04, DARK); put(u, top + 2.4, w, 0.14, 0.1, 0.14, BULB, GLOW); }
        if (middle) for (let n = Math.floor(rng.next() * 3.4); n > 0; n--) { const [u, w] = spot(0.8); person(u, w); }
      }
      for (let n = Math.floor(rng.next() * (middle ? 4 : 2.4)); n > 0; n--) { const [u, w] = spot(0.9), h = r(1.6, 5.5), t = Math.max(0.035, d * 0.0005); put(u, top + h, w, t, h, t, DARK); if (middle) for (let k = 0; k < 3; k++) put(u, top + h * (1.95 - k * 0.16), w, 0.6 - k * 0.12, t * 0.8, t * 0.8, DARK); }
    }
    function person(u: number, w: number): void { const h = r(0.76, 0.88); if (put(u, top + h * 0.8, w, 0.2, h * 0.8, 0.14, pick(COATS))) put(u, top + h * 1.78, w, 0.1, 0.13, 0.1, SKIN); }

    function sides(): void {
      const from = Math.max(low, eye[1] - down), to = Math.min(top, eye[1] + up), first = Math.ceil(from / FLOOR), last = Math.floor(to / FLOOR), base = pick(FRONTS); if (last - first < 1) return;
      for (const [e, onX] of [[1, true], [-1, true], [1, false], [-1, false]] as const) {
        const half = onX ? b.hz : b.hx, edge = onX ? b.hx : b.hz;
        if (!eyes.some((p) => { const dx = p[0] - b.x, dz = p[2] - b.z; return (onX ? dx * c + dz * s : dz * c - dx * s) * e > edge + 0.5; })) continue;
        const side: Side = (a, y, q, ha, hy, hq, hue, kind = PLAIN) => { const t = e * (edge + q); if (onX) put(t, y, a, hq, hy, ha, hue, kind); else put(a, y, t, ha, hy, hq, hue, kind); }, hook = (a: number, y: number, q: number, what: Spot['what']): boolean => { if (!close || !o.spots) return false; const t = e * (edge + q), u = onX ? t : a, w = onX ? a : t, p = { x: b.x + u * c - w * s, y, z: b.z + u * s + w * c }, yaw = onX ? Math.atan2(-e * c, e * s) : Math.atan2(e * s, e * c); if (!free({ ...p, y: y + 1.4, hx: 1.5, hy: 1.7, hz: 1.1, yaw })) return false; o.spots.push({ what, ...p, yaw, lit: chance(0.55), hue: pick(FRONTS) }); return true; }, seen = (a: number, y: number, q = 1): boolean => onX ? shows(e * (edge + q), y, a) : shows(a, y, e * (edge + q));
        // a tube of neon down its corner or along its top, on a few
        if (last - first > 5 && chance(0.13)) { const hue = pick(NEON), t = Math.max(0.06, d * 0.0011), h = Math.min(r(9, 36), top - low - 2), a = (chance(0.5) ? 1 : -1) * (half - 0.05); if (seen(a, top - h / 2 - 1, 0.4)) side(a, top - h / 2 - 0.6, 0.12, t, h / 2, t, hue, GLOW); if (chance(0.5) && seen(0, top - 0.4, 0.4)) side(0, top - 0.4, 0.12, half, t, t, hue, GLOW); }
        // a shaft for the stair or the lift, all the way up, with its own small windows
        if (half > 4.5 && last - first > 6 && chance(0.4)) { const a = r(-0.75, 0.75) * half, y0 = first * FLOOR, y1 = Math.min(top + r(1.5, 4), to + 3); if (seen(a, (y0 + y1) / 2, 1.4) || seen(a, y1 - 3, 1.4)) side(a, (y0 + y1) / 2, 0.55, r(0.95, 1.5), (y1 - y0) / 2, 0.75, pick(FRONTS), HOMES); }
        for (let k = first; k < last;) {
          const y0 = k * FLOOR;
          if (half > 2.6 && last - k > 1 && chance(0.17)) { k += 1; gallery(side, seen, half, y0); continue; }
          // fronts of neighbours: a row of them, two to six floors high, each in its own colour and some of them a little out
          const floors = Math.min(last - k, 2 + Math.floor(rng.next() * 5)), hy = floors * FLOOR / 2, y = y0 + hy, full = pick([0.35, 0.6, 0.8, 1, 1.25]); k += floors;
          for (let a = -half + r(-0.6, 0.3); a < half - 1.4;) {
            const wide = Math.min(r(3, 8.5), half + r(-0.3, 0.7) - a), mid = a + wide / 2; a += wide + (chance(0.3) ? r(0.4, 1.8) : 0.02); if (wide < 1.8) continue;
            const q = chance(0.62) ? (chance(0.75) ? r(0.15, 0.45) : r(0.8, 1.7)) : Math.abs(mid) + wide / 2 > half ? 0.2 : 0; if (!seen(mid, y, q + 0.4) && !seen(mid, y + hy * 0.8, q + 0.4)) continue;
            if (q) side(mid, y - 0.05, q / 2, wide / 2, hy - 0.06, q / 2 + 0.04, chance(0.35) ? base : pick(FRONTS), HOMES); if (q > 0.7) side(mid, y + hy + 0.02, q / 2 + 0.12, wide / 2 + 0.16, 0.07, q / 2 + 0.25, pick(TINS), TIN);
            tenants(side, hook, mid, wide, y0, floors, q, full);
          }
        }
        // rain pipes and cables down the wall
        for (let n = Math.floor(rng.next() * 3); n > 0; n--) { const a = r(-0.95, 0.95) * half, t = Math.max(0.09, d * 0.0009); if (seen(a, (from + to) / 2, 0.3)) side(a, (from + to) / 2, t, t, (to - from) / 2, t, chance(0.4) ? RUST : DARK); }
      }
    }
    /** a street along the front: a floor that stands out, shops with their lamps on, a rail, people, and tin over it */
    function gallery(side: Side, seen: (a: number, y: number, q?: number) => boolean, half: number, y0: number): void {
      const deep = r(1.2, 2.1), a0 = chance(0.6) ? 0 : r(-0.3, 0.3) * half, wide = (half - Math.abs(a0)) * 1.02; if (!seen(a0, y0 + 1.5, deep + 0.3) && !seen(a0 + wide * 0.7, y0 + 1.5, deep + 0.3)) return;
      side(a0, y0 - 0.12, deep / 2, wide, 0.16, deep / 2, CONCRETE); side(a0, y0 + 1.35, 0.03, wide * 0.97, 1.2, 0.06, pick(FRONTS), SHOP); side(a0, y0 + 2.78, deep * 0.55, wide, 0.05, deep * 0.62, pick(TINS), TIN);
      if (middle) side(a0, y0 + 0.98, deep - 0.05, wide, 0.04, 0.035, RUST); if (close) side(a0, y0 + 0.5, deep - 0.05, wide, 0.03, 0.02, RUST); if (middle) for (let a = a0 - wide + 0.1; a <= a0 + wide; a += Math.max(2.6, wide / 3)) side(a, y0 + 1.35, deep - 0.05, 0.07, 1.4, 0.07, RUST);
      if (middle) for (let n = Math.floor(wide * r(0.2, 0.75)); n > 0; n--) { const a = a0 + r(-0.92, 0.92) * wide, q = r(0.5, deep - 0.3), h = r(0.76, 0.88); side(a, y0 + h * 0.8, q, 0.2, h * 0.8, 0.14, pick(COATS)); side(a, y0 + h * 1.78, q, 0.1, 0.13, 0.1, SKIN); }
    }
    /** What a century of tenants bolts on to a wall: the rule of the city's own drawing (grow() in docs/research/v2-for-real/big/tools/city/kit.py) with its shares, in bays
     *  of 3.3 m, floor by floor: a room pushed out over the street, a cage, a balcony with washing, an awning, an air box, a bush. From farther off only the large ones.
     *  `full` is how closely: it changes from one band of floors to the next, for the same dice all the way up are only noise from 200 m */
    function tenants(side: Side, hook: (a: number, y: number, q: number, what: Spot['what']) => boolean, mid: number, wide: number, y0: number, floors: number, q: number, full: number): void {
      const n = Math.max(1, Math.round(wide / 3.3)), bay = wide / n, taken = new Set<number>();
      for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
        const y = y0 + f * FLOOR, u = mid - wide / 2 + (i + 0.5) * bay + r(-0.3, 0.3), dice = rng.next() / full; if (taken.has(f * 9 + i)) continue;
        if (dice < 0.27) { if (!middle && chance(0.35)) continue; const deep = r(0.6, 2.1), w = bay * r(0.36, 0.52), two = f + 1 < floors && chance(0.3), h = two ? 5.7 : 2.7; if (two) taken.add((f + 1) * 9 + i); side(u, y + h / 2, q + deep / 2, w, h / 2, deep / 2, pick(chance(0.5) ? TINS : FRONTS), HOMES); side(u, y + h + 0.07, q + deep / 2 + 0.15, w + 0.25, 0.07, deep / 2 + 0.25, pick(TINS), TIN); }
        else if (!middle) continue;
        else if (dice < 0.45) { if (bay > 2.9 && hook(u, y, q, 'cage-window')) continue; const w = Math.min(bay * 0.9, r(1.6, 2.8)) / 2; side(u, y + 1.35, q + 0.5, w, 1, 0.5, pick(TINS), CAGE); side(u, y + 2.4, q + 0.55, w + 0.15, 0.04, 0.65, pick(TINS), TIN); }
        else if (dice < 0.57) { if (hook(u, y, q, 'washing')) continue; const w = bay * 0.45; if (close) { side(u, y + 0.06, q + 0.65, w, 0.08, 0.65, CONCRETE); side(u, y + 0.62, q + 1.26, w, 0.5, 0.035, pick(chance(0.5) ? TINS : FRONTS)); for (const t of [-1, 1]) side(u + t * w, y + 0.62, q + 0.65, 0.03, 0.5, 0.62, DARK); } else side(u, y + 0.5, q + 0.6, w, 0.55, 0.6, pick(chance(0.5) ? TINS : FRONTS)); if (chance(0.7)) for (let t = -w + 0.3; t < w; t += 0.62) { const h = r(0.3, 0.62); side(u + t, y + 1.82 - h, q + 1, 0.25, h, 0.025, pick(CLOTHS), CLOTH); } }
        else if (dice < 0.66) side(u, y + 2.35, q + 0.75, bay * 0.42, 0.04, 0.75, pick(CLOTHS), CLOTH);
        else if (dice < 0.8) { if (close) side(u + r(-0.6, 0.6), y + r(0.5, 1.6), q + 0.24, 0.45, 0.31, 0.23, BOX); }
        else if (dice < 0.84 && hook(u, y, q, 'flower-box')) continue;
        else if (dice < 0.84) for (let t = close ? 7 : 2; t > 0; t--) side(u + r(-0.6, 0.6), y + r(0.1, 1), q + r(0.1, 0.4), r(0.14, 0.3), r(0.12, 0.26), r(0.14, 0.25), pick(GREENS));
      }
    }
  }
  return out;
}
