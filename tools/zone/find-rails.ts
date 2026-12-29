// Where one runs at a railing with a drop behind it, in the districts of the city that is out: found by what stands there, whoever made it, the city or a district.
// tests/zone/rails-hold.test.ts leaps at them; with BAKE=1 (node tools/zone/rails.mjs) it writes the unseen edges that hold him there (src/zone/city/edges.ts).
import { G_PLATFORM, G_WORLD } from '../../src/core/physics';
import type { Place, Solid } from '../../src/core/place';
import { DIRS } from '../../src/ground/flat-nav';
import type { TileNav } from '../../src/ways/nav';
import type { Vec } from '../../src/core/hook';
import { M } from '../../src/metrics';
import type { Box, Card } from '../../src/zone/city/district';
import type { Row } from '../../src/zone/city/edges';

/** m: with less behind it a railing may be leapt over */
const DROP = 6, /** m, half of it: thicker than this it is a railing no more but a parapet, a stone rail or a planter; and thicker than that he walks on it */ THIN = .16, THICK = .75, /** m so high over a railing he is held, if nothing is over it */ HOLDS = 8;
type V = readonly [number, number, number];
export interface Rail { x: number; /** the floor he runs on */ foot: number; z: number; /** which way the drop lies */ out: readonly [number, number]; /** m he can run at it */ run: number; /** a district's own edge stands there already */ held: boolean; edge: Row; /** m, how thick it is */ thick: number }
const within = (p: { x: number; y: number; z: number }, { min, max }: Box): boolean => p.x > min.x && p.x < max.x && p.y > min.y && p.y < max.y && p.z > min.z && p.z < max.z;
/** all that is the district's: its box, and the ways it lets him walk beyond that */
export const areasOf = (card: Card): readonly Box[] => [card.box, ...(card.walk ?? [])];
/** the box's own x (0) or z (2) in the world */
function axis({ rot: q = { x: 0, y: 0, z: 0, w: 1 } }: Solid, k: 0 | 2): V {
  return k ? [2 * (q.x * q.z + q.w * q.y), 2 * (q.y * q.z - q.w * q.x), 1 - 2 * (q.x * q.x + q.y * q.y)] : [1 - 2 * (q.y * q.y + q.z * q.z), 2 * (q.x * q.y + q.w * q.z), 2 * (q.x * q.z - q.w * q.y)];
}
const round = (v: number): number => Math.round(v * 100) / 100;

/** `thick`: only what is thicker than a railing (parapets, stone rails, planters), however far down it goes */
export function railsIn(card: Card, all: readonly Solid[], { phys }: Place, nav: TileNav, thick = false): Rail[] {
  const areas = areasOf(card), out: Rail[] = [], seen = new Set<string>(), edges = all.filter((b) => b.edge);
  const ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number): number => phys.cast(x, y, z, dx, dy, dz, max, G_WORLD | G_PLATFORM)?.t ?? Infinity;
  const held = (x: number, y: number, z: number, ox: number, oz: number): boolean => edges.some((e) => { const u = axis(e, 0), v = axis(e, 2), dx = x - e.x, dz = z - e.z; return Math.abs(y - e.y) < e.hy && Math.abs(dx * u[0] + dz * u[2]) < e.hx + .1 && Math.abs(dx * v[0] + dz * v[2]) < .8 && (v[0] * ox + v[2] * oz) * e.edge! > .7; });
  for (const b of all) {
    const thin = Math.min(b.hx, b.hz), long = Math.max(b.hx, b.hz); if (b.edge || long < .3 || (thick ? thin <= THIN && b.hy <= .8 || thin > THICK : thin > THIN || b.hy > .8)) continue; const more = Math.max(0, thin - THIN);
    const [ax, ay, az] = axis(b, b.hx >= b.hz ? 0 : 2), flat = Math.hypot(ax, az); if (flat < .7) continue;
    const nx = az / flat, nz = -ax / flat, n = Math.max(1, Math.round(long * 2 / 2.5)), half = long / n;
    for (let i = 0; i < n; i++) {
      const t = ((i + .5) / n * 2 - 1) * long, x = b.x + ax * t, y = b.y + ay * t + b.hy / flat, z = b.z + az * t; if (!areas.some((q) => within({ x, y, z }, q))) continue;
      for (const s of [1, -1]) {
        const ox = nx * s, oz = nz * s, foot = y + .3 - ray(x - ox * (.6 + more), y + .3, z - oz * (.6 + more), 0, -1, 0, 2.2); if (!(y - foot > .6 && y - foot < 1.5)) continue;
        if ([.6 + more, 1.4 + more].some((d) => ray(x + ox * d, y + .3, z + oz * d, 0, -1, 0, y + .3 - foot + DROP) < Infinity)) continue;
        // (a wall right behind it: nobody gets over there. And only where he walks: `nav`)
        if (ray(x + ox * .2, foot + 1.6, z + oz * .2, ox, 0, oz, 1.5 + more) < Infinity || !nav.nearest({ x: x - ox * (.7 + more), y: foot, z: z - oz * (.7 + more) }, 1.2)) continue;
        // (as far back as there is room and floor: a stair is 1.5 m wide)
        const room = Math.min(2.4 + more, ray(x - ox * (.3 + more), foot + .9, z - oz * (.3 + more), -ox, 0, -oz, 2.6) - .2 + more); let run = .5 + more; while (run + .2 <= room && ray(x - ox * (run + .4), foot + 1, z - oz * (run + .4), 0, -1, 0, 2) < Infinity) run += .2; if (run < .7 + more) continue;
        const key = [x, foot, z, Math.atan2(ox, oz) * 2].map(Math.round).join(); if (seen.has(key) || card.leaps?.some((q) => within({ x, y: foot + 1, z }, q))) continue; seen.add(key);
        // (not through a floor that goes on outwards above it: there somebody walks. An awning or a beam does not end it. On a slope it begins where the railing is lowest)
        const over = [.9, 1.5].map((d) => ray(x + ox * d, y + .4, z + oz * d, 0, 1, 0, HOLDS)), low = Math.abs(ay) * half, floor = Math.max(...over) < HOLDS && Math.abs(over[0]! - over[1]!) < .5 && !!nav.nearest({ x: x + ox * 1.2, y: y + .8 + over[0]!, z: z + oz * 1.2 }, 1), up = Math.min(floor ? over[0]! + .3 : HOLDS, under(nav, [round(x), round(y - low), round(z), round(half * flat + .08), HOLDS + low, Math.atan2(ox, oz) * 180 / Math.PI]) - low);
        out.push({ x, foot, z, out: [ox, oz], run, thick: thin * 2, held: held(x, /* (close under a landing the edge ends below it, and nobody fits between) */ Math.min(foot + 2, y + up - .1), z, ox, oz), edge: [round(x), round(y - low), round(z), round(half * flat + .08), round(up + low), Math.round(Math.atan2(ox, oz) * 1800 / Math.PI) / 10] });
      }
    }
  }
  return out.sort((a, b) => a.foot - b.foot || a.x - b.x || a.z - b.z);
}

/** How high an edge may stand before it comes through a floor that somebody walks on, on both sides of it; Infinity: it meets none. (What hangs under a floor, a beam or a lamp, hid the floor from the rays: beside
 *  the head of the Night Market's stair an edge from five metres below stood on the square, and whoever turned left there ran into nothing) */
export function under(nav: TileNav, [x, y, z, half, high, deg]: Row): number {
  const a = deg * Math.PI / 180, o = [Math.sin(a), Math.cos(a)] as const, floorAt = (px: number, py: number, pz: number): number | null => { const f = nav.nearest({ x: px, y: py, z: pz }, .7); return f && Math.hypot(f.x - px, f.z - pz) < .45 ? f.y : null; };
  for (let up = 1.6; up < high + .3; up += .4) for (const t of [-.8, 0, .8]) { const px = x + o[1] * half * t, pz = z - o[0] * half * t, [p, q] = [.7, -.7].map((d) => floorAt(px + o[0] * d, y + up, pz + o[1] * d)); if (p != null && q != null && Math.abs(p - q) < .5 && Math.min(p, q) > y + 1.2) return Math.min(p, q) - y - .3; }
  return Infinity;
}

/** A landing above one end of a sloping rail lowers its whole edge. When
 * the centre is still open, a second jump can clear it and miss the landing
 * entirely. Keep the short edge under both ends. Only extend its middle
 * where the actual ceiling AND the walking map leave room. */
export function guardRows(r: Rail, { phys }: Place, nav: TileNav): Row[] {
  if (r.held) return [];
  const rows = [r.edge];
  const [x, y, z, half, high, deg] = r.edge;
  const top = round(r.foot + M.doubleJumpApex + M.stepHeight - y);
  const middle = round(M.bodyRadius + .12);
  if (high >= top || half < middle + 2 * M.bodyRadius) return rows;
  // This case concerns a floor at the end. Never undo the cap imposed
  // by a low physical ceiling over the centre of the rail.
  if (under(nav, [x, y, z, half, top, deg]) > high + .02 ||
      under(nav, [x, y, z, middle, top, deg]) < top) return rows;
  const a = deg * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a);
  for (const side of [-middle, 0, middle]) for (const depth of [-.18, 0, .18]) {
    const u = x + dz * side + dx * depth, v = z - dx * side + dz * depth;
    if (phys.cast(u, y + high, v, 0, 1, 0, top - high + .30, G_WORLD | G_PLATFORM)) return rows;
  }
  // A small overlap keeps a rounded foot from catching the joint.
  rows.push([x, round(y + high - .05), z, middle, round(top - high + .05), deg]);
  return rows;
}

/** An open piece of edge between the end of one railing and the next railing or wall */
export interface Gap { a: V; b: V; /** where he goes through it, on the floor he stands on */ mid: Vec; out: readonly [number, number]; wide: number }
/** Where a railing ends and the next one, or a wall, begins .7 to 4 m further on, with a floor on one side and more than 6 m to fall on the other. Whether he gets out there has to be tried:
 *  a post, a stall or a step may stand in it. (Beside the gate of West Market's bridge 2.6 m stood open, and a shove and a dodge took him out, 51 m down: 24 December 2026) */
export function gapsIn(card: Card, all: readonly Solid[], { phys }: Place, nav: TileNav): Gap[] {
  const areas = areasOf(card), out: Gap[] = [], seen = new Set<string>(), ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number): number => phys.cast(x, y, z, dx, dy, dz, max, G_WORLD | G_PLATFORM)?.t ?? Infinity;
  const lines = all.filter((b) => !b.edge && Math.min(b.hx, b.hz) <= THIN && Math.max(b.hx, b.hz) > .3 && b.hy > .06 && b.hy <= .8).flatMap((b) => { const long = Math.max(b.hx, b.hz), d = axis(b, b.hx >= b.hz ? 0 : 2), flat = Math.hypot(d[0], d[2]); return flat < .7 ? [] : [{ b, long, d, ux: d[0] / flat, uz: d[2] / flat }]; });
  const near = (x: number, y: number, z: number, but: Solid): boolean => lines.some(({ b, long, d }) => { if (b === but || Math.abs(b.y - y) > 1.2 + long * Math.abs(d[1])) return false; const t = Math.max(-long, Math.min(long, (x - b.x) * d[0] + (y - b.y) * d[1] + (z - b.z) * d[2])); return Math.hypot(x - b.x - d[0] * t, z - b.z - d[2] * t) < .5 && Math.abs(y - b.y - d[1] * t) < 1; });
  const ends = lines.flatMap(({ b, long, d, ux, uz }) => [1, -1].map((s) => ({ b, x: b.x + d[0] * long * s, y: b.y + d[1] * long * s, z: b.z + d[2] * long * s, ux: ux * s, uz: uz * s }))).filter((e) => areas.some((q) => within(e, q)) && !near(e.x, e.y, e.z, e.b));
  for (const e of ends) {
    const to: V[] = ends.filter((f) => f.b !== e.b && Math.abs(f.y - e.y) < .9).map((f): V => [f.x, f.y, f.z]);
    for (const turn of [0, .8, -.8, 1.57, -1.57]) { const dx = e.ux * Math.cos(turn) - e.uz * Math.sin(turn), dz = e.ux * Math.sin(turn) + e.uz * Math.cos(turn), /* (past the post it ends at) */ t = ray(e.x + dx * .3, e.y, e.z + dz * .3, dx, 0, dz, 4) + .3; if (t < 4) to.push([e.x + dx * t, e.y, e.z + dz * t]); }
    for (const f of to) {
      const fx = f[0] - e.x, fz = f[2] - e.z, far = Math.hypot(fx, fz); if (far < .7 || far > 4) continue;
      /* (what stands on the way there is the gap's other side: a post, a lion) */ const wide = Math.min(far, ray(e.x + fx / far * .3, e.y, e.z + fz / far * .3, fx / far, 0, fz / far, far - .3) + .3), wx = fx * wide / far, wz = fz * wide / far; if (wide < .7) continue;
      const x = e.x + wx / 2, z = e.z + wz / 2, y = (e.y + f[1]) / 2; for (const s of [1, -1]) {
        const ox = wz / wide * s, oz = -wx / wide * s, foot = y + .5 - ray(x - ox * .8, y + .5, z - oz * .8, 0, -1, 0, 2.4); if (!(y - foot > .2 && y - foot < 1.5) || !nav.nearest({ x: x - ox * .8, y: foot, z: z - oz * .8 }, 1.2)) continue;
        if (/* (a narrow beam below holds nobody) */ [1.3, 2].every((k) => ray(x + ox * k, foot + .5, z + oz * k, 0, -1, 0, DROP + .5) < Infinity) || ray(x - ox * .3, foot + .9, z - oz * .3, ox, 0, oz, 1.6) < Infinity || card.leaps?.some((q) => within({ x, y: foot + 1, z }, q))) continue;
        const key = [x, foot, z, Math.atan2(ox, oz)].map(Math.round).join(); if (seen.has(key)) continue; seen.add(key); out.push({ a: [e.x, e.y, e.z], b: [e.x + wx, f[1], e.z + wz], mid: { x, y: foot, z }, out: [ox, oz], wide });
      }
    }
  }
  return out;
}

export interface Bare { /** on the floor, near its end */ p: Vec; /** the way over it */ out: readonly [number, number]; drop: number }
/** Every place where a floor that he gets to on foot ends over a drop, and nothing stands there: no railing, no wall, no unseen edge. `from`: places he is known to stand at */
export function bareIn(card: Card, all: readonly Solid[], { phys }: Place, nav: TileNav, from: readonly Vec[]): Bare[] {
  const boxes = card.walk ?? [card.box], ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number): number => phys.cast(x, y, z, dx, dy, dz, max, G_WORLD | G_PLATFORM)?.t ?? Infinity;
  const turned = (which: (b: Solid) => boolean): { e: Solid; u: V; v: V }[] => all.filter(which).map((e) => ({ e, u: axis(e, 0), v: axis(e, 2) })), edges = turned((b) => !!b.edge), rails = turned((b) => !b.edge && Math.min(b.hx, b.hz) <= .16 && Math.max(b.hx, b.hz) > .3 && b.hy < .8), found: Bare[] = [];
  const by = (these: typeof edges, p: Vec, up: number, ox: number, oz: number, far: readonly number[]): boolean => these.some(({ e, u, v }) => Math.abs(p.y + up - e.y) < e.hy + .5 && Math.abs(p.x - e.x) + Math.abs(p.z - e.z) < e.hx + e.hz + 5 && far.some((d) => { const dx = p.x + ox * d - e.x, dz = p.z + oz * d - e.z; return Math.abs(dx * u[0] + dz * u[2]) < e.hx + .1 && Math.abs(dx * v[0] + dz * v[2]) < e.hz + .2; }));
  // (a railing close behind him: he went round its end, and stands outside it by his own will)
  const outside = (p: Vec, ox: number, oz: number): boolean => by(rails, p, .8, -ox, -oz, [.3, .6, .9, 1.2, 1.5, 1.8, 2.1, 2.4]);
  const seen = new Set<number>(), todo = from.map((p) => nav.nearestId(p, 2)).filter((f) => f >= 0); for (const f of todo) seen.add(f);
  while (todo.length) {
    const f = todo.pop()!, p = nav.point(f); if (!boxes.some((b) => within({ ...p, y: p.y + .5 }, b))) continue;
    const beside = [...nav.beside(f)]; for (const g of beside) if (g >= 0 && !seen.has(g)) { seen.add(g); todo.push(g); }
    DIRS.slice(0, 4).forEach(([ox, oz], side) => {
      // (the floors were felt up to a hand's width from their end. A kerb of a foot's height holds nobody)
      if (beside[side]! >= 0 || [.35, .7, 1.1].some((up) => ray(p.x, p.y + up, p.z, ox, 0, oz, 1.6) < Infinity) || by(edges, p, 1.5, ox, oz, [.2, .6, 1, 1.4])) return;
      const drop = Math.min(...[1.2, 1.8].map((d) => ray(p.x + ox * d, p.y + .3, p.z + oz * d, 0, -1, 0, 260) - .3)); if (drop > DROP && !outside(p, ox, oz)) found.push({ p, out: [ox, oz], drop });
    });
  }
  return found;
}
