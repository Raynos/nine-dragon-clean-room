// How the falling house looks: wallpaper, tiles, doors and furniture on what the kit's house (src/kit/bouts/house.ts) lets go. Each room was somebody's
// home. Every wall of a section, every floor and every load is a mover of the place, so it is drawn in the city's own surfaces and goes where the
// house goes. Nothing here is a rule: what can be stood on or bumped into is the kit's.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { BoxCol } from '../../core/physics';
import type { LoadSpec, PieceSpec, SectionSpec } from '../../kit/apart';
import { type House, house as sections } from '../../kit/bouts/house';
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import { dice as rolls } from '../../look/stand/street';
import { LOOKS } from '../../look/things/all';
import { ball, can, turned } from '../../look/things/make';
import { type Finish, FINISHES } from '../../look/things/room';
import { type Goes, type Group, painted, type Put } from '../../look/terrace/furnish';
import { type Pattern, type Sheet } from './paper';
import { outside, shaft, shell } from './shell';
import { finishSlab, underpass } from './underpass';

interface Mover { shape: Shape; at(seconds: number, into: THREE.Matrix4): void }
/** a storey of it (m), as the kit's house has them */
const H = 3.2;
const lo = (b: BoxCol): V3 => [b.x - b.hx, b.y - b.hy, b.z - b.hz], hi = (b: BoxCol): V3 => [b.x + b.hx, b.y + b.hy, b.z + b.hz];
const seeded = (id: string): number => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; };
const RAW: Paint = { scan: 'concrete-stained', grime: 0.9 }, UNDER: Paint = { scan: 'concrete-boards', tint: [0.9, 0.82, 0.72], grime: 0.8 }, BROKEN: Paint = { scan: 'concrete-dark', tint: [1.3, 1.2, 1.1], grime: 0.6 }, JOIST: Paint = { scan: 'wood-dark', grime: 0.8 };
const PAPER: Paint = { scan: 'plain', tint: [0.62, 0.55, 0.42] }, BRASS: Paint = { scan: 'plain', tint: [0.5, 0.36, 0.14], metal: 1 }, STONE: Paint = { scan: 'paving-slabs', grime: 0.7 };
const LEAVES: readonly Paint[] = [{ scan: 'wood-dark', tint: [0.7, 1.5, 1.2], grime: 0.5 }, { scan: 'wood-dark', tint: [2.2, 0.8, 0.5], grime: 0.5 }, { scan: 'wood-dark', tint: [0.8, 1.1, 1.8], grime: 0.6 }, { scan: 'wood-planks', tint: [1, 0.72, 0.5], grime: 0.6 }];
/** the papers and paints of the house, each with what is under it: tiles, boards or oil paint as high as the hip */
const SAGE: Finish = { ...FINISHES.old[0], wall: { scan: 'plaster-teal', tint: [1.75, 1.7, 1.3], grime: 0.45 }, low: { scan: 'wood-dark', tint: [3, 1.6, 1], grime: 0.3 }, floor: { scan: 'wood-planks', tint: [1.7, 1.25, 0.9], grime: 0.3 } };
const ROSE: Finish = { ...FINISHES.poor[0], wall: { scan: 'plaster-pink', tint: [1.9, 1.6, 1.3], grime: 0.45 }, low: { scan: 'tile-white', tint: [1.2, 1.2, 1.05], grime: 0.6 }, band: { scan: 'plain', tint: [0.08, 0.3, 0.24] }, floor: { scan: 'tile-mosaic', tint: [1.3, 1.2, 1.1], grime: 0.4 }, rise: 1.3 };
const GREEN: Finish = { ...FINISHES.trade[0], wall: { scan: 'concrete-plain', tint: [1.5, 1.45, 1.2], grime: 0.6 }, low: { scan: 'plaster-teal', tint: [0.7, 1.5, 1.15], grime: 0.6 }, band: { scan: 'plain', tint: [0.4, 0.05, 0.03] }, floor: { scan: 'tile-brown', tint: [1.7, 1.2, 0.95], grime: 0.4 }, rise: 1.2 };
/** green gloss paint from the floor to the ceiling, as in a clinic */
const GLOSS: Finish = { ...GREEN, wall: { scan: 'plaster-teal', tint: [0.8, 1.7, 1.25], grime: 0.5, wet: 0.5 }, low: { scan: 'plaster-teal', tint: [0.4, 1.05, 0.75], grime: 0.6, wet: 0.5 } };
/** What each storey of a section wears, the uppermost first: he sees by it how far down he is. null: painted, not papered */
const FLOORS: Readonly<Record<string, readonly (readonly [Finish, Pattern | null])[]>> = {
  flat: [[SAGE, 'roses'], [ROSE, 'stripes']], hall: [[GLOSS, null], [ROSE, 'news'], [SAGE, 'blue'], [GREEN, 'leaves'], [ROSE, 'gold']], stair: [[GREEN, null]], old: [[SAGE, 'leaves'], [ROSE, 'news'], [SAGE, 'roses'], [GREEN, null]],
};
const storeyOf = (section: string, k: number): readonly [Finish, Pattern | null] | null => { const f = FLOORS[section]; return f ? f[Math.min(f.length - 1, Math.max(0, -k))] : null; };
const wears = (section: string, k: number): Finish | null => storeyOf(section, k)?.[0] ?? null;
const thing = (kind: string, name?: string): (typeof LOOKS)[number] => LOOKS.find((l) => l.kind === kind && (!name || l.name.includes(name)))!;
/** a piece of furniture, `size` wide, deep and high, its front turned by `turn` degrees */
const stand = (s: Shape, kind: string, name: string | undefined, at: V3, turn: number, size: readonly [number, number, number], seed: number): void => s.at(at, turn, () => thing(kind, name).draw(s, rolls(seed), size));

/** a flat's door on a wall that lies along x, its foot at y, looking to `side` in z */
function leaf(s: Shape, x: number, y: number, z: number, side: 1 | -1, n: number): void {
  s.at([x, y, z], side > 0 ? 0 : 180, () => {
    const p = LEAVES[n % LEAVES.length]; s.box([-0.6, 0, 0], [-0.5, 2.2, 0.07], JOIST); s.box([0.5, 0, 0], [0.6, 2.2, 0.07], JOIST); s.box([-0.6, 2.1, 0], [0.6, 2.22, 0.07], JOIST); s.box([-0.5, 0.01, 0], [0.5, 2.1, 0.035], p);
    for (const [y0, y1] of [[0.16, 0.92], [1.12, 1.94]] as const) for (const x0 of [-0.41, 0.05]) s.box([x0, y0, 0.03], [x0 + 0.36, y1, 0.052], p, { bevel: 0.01 });
    s.box([0.4, 1, 0.03], [0.44, 1.05, 0.1], BRASS); s.box([-0.12, 1, 0.03], [0.12, 1.06, 0.058], BRASS); s.box([-0.45, 0.02, 0.07], [0.45, 0.035, 0.5], { scan: 'plain', tint: [0.2, 0.09, 0.05] }); if (n % 3 === 0) s.box([-0.09, 1.5, 0.05], [0.09, 1.78, 0.062], { scan: 'plain', tint: [0.5, 0.05, 0.03] });
  });
}
/** a wall of the house, storey by storey: tiles or boards as high as the hip, a strip, and paper over it */
function wall(s: Shape, section: string, b: BoxCol, sheets: Sheet[], skip = ''): void {
  const a = lo(b), c = hi(b), thin = b.hx < b.hz ? 0 : 2;
  if (b.hy < 0.5 || Math.min(b.hx, b.hz) > 0.4) { s.box(a, c, section === 'upper' && b.hx < 0.2 ? JOIST : UNDER); return; }
  for (let k = Math.floor(a[1] / H); k * H < c[1]; k++) {
    const f = wears(section, k), y0 = Math.max(a[1], k * H), y1 = Math.min(c[1], (k + 1) * H); if (y1 - y0 < 0.02) continue; if (!f) { s.box([a[0], y0, a[2]], [c[0], y1, c[2]], k % 2 ? RAW : BROKEN, { skip }); continue; }
    // On the stair the skirting follows its pitch (underpass.ts).
    if (section === 'stair' && thin === 2 && k >= -1) { s.box([a[0], y0, a[2]], [c[0], y1, c[2]], f.wall); continue; }
    const mid = Math.min(y1, Math.max(y0, k * H + f.rise)); if (mid > y0) s.box([a[0], y0, a[2]], [c[0], mid, c[2]], f.low, { skip }); if (y1 > mid) s.box([a[0], mid, a[2]], [c[0], y1, c[2]], f.wall, { skip });
    if (mid > y0 && mid < y1) { const p: [number, number, number] = [a[0], mid - 0.03, a[2]], q: [number, number, number] = [c[0], mid + 0.03, c[2]]; p[thin] -= 0.018; q[thin] += 0.018; s.box(p, q, f.band, { skip }); }
    const pattern = storeyOf(section, k)?.[1]; if (pattern && y1 - mid > 0.1) for (const side of [-1, 1] as const) { if (skip.includes((side > 0 ? 'XYZ' : 'xyz')[thin])) continue; const l: [number, number, number] = [a[0], mid, a[2]], h: [number, number, number] = [c[0], y1, c[2]]; l[thin] = h[thin] = side < 0 ? a[thin] - 0.008 : c[thin] + 0.008; sheets.push({ section, pattern, lo: l, hi: h, flat: thin, side }); }
  }
}
/** The uppermost walls end where the house was torn off: every hand's breadth at another height, laths standing out of them, and paper that has come loose and hangs. What he bumps into is still the kit's straight wall */
function torn(s: Shape, b: BoxCol, sheets: Sheet[]): void {
  const thin = b.hx < b.hz ? 0 : 2, along = thin === 0 ? 2 : 0, a = lo(b), c = hi(b), r = rolls(Math.round(a[0] * 31 + a[2] * 17) + 400), side: 1 | -1 = thin === 0 ? 1 : a[2] < 0 ? 1 : -1, inner = side > 0 ? c[thin] : a[thin], lath: Paint = { scan: 'wood-planks', tint: [1.1, 0.85, 0.6], grime: 0.7 };
  const at = (u: number, y: number, t: number): V3 => { const q: [number, number, number] = [0, y, 0]; q[along] = u; q[thin] = t; return q; }; let u = a[along], high = 2.8, bite = 0;
  while (u < c[along] - 0.01) {
    const next = Math.min(c[along], u + 0.09 + 0.2 * r()); if (bite <= 0 && r() < 0.09) bite = 3 + Math.floor(r() * 6); high += ((bite-- > 0 ? 1.75 + 0.3 * r() : 2.72 + 0.6 * r()) - high) * 0.5; const top = high;
    // (the paper ends a little lower than the plaster, and the bricks behind stand a little higher)
    s.box(at(u, 0, a[thin]), at(next, top, c[thin]), { scan: 'concrete-plain', tint: [1.15, 0.98, 0.78], grime: 0.8 }, { top: BROKEN }); const mid = inner - side * 0.15; s.box(at(u, top, Math.min(mid, inner - side * 0.3)), at(next, top + 0.05 + 0.13 * r(), Math.max(mid, inner - side * 0.3)), { scan: 'tile-brown', tint: [1.1, 0.72, 0.58], grime: 0.8 });
    const y1 = top - 0.03 - 0.1 * r(), p = [...at(u, SAGE.rise, inner + side * 0.008)] as [number, number, number], q = [...at(next, y1, inner + side * 0.008)] as [number, number, number]; sheets.push({ section: 'flat', pattern: 'roses', lo: p, hi: q, flat: thin, side });
    if (r() < 0.2) { const x = u + 0.1 * r(), long = 0.25 + 0.5 * r(); s.tube([at(x, top - 0.3, inner - side * 0.03), at(x + 0.12 * (r() - 0.5), top + long, inner - side * (0.05 + 0.12 * (r() - 0.5)))], 0.012, lath, 4, true); }
    if (r() < 0.14) sheets.push({ section: 'flat', pattern: 'roses', lo: [...at(u, y1 - 0.3 - 0.45 * r(), inner + side * 0.01)] as [number, number, number], hi: [...at(next + 0.06, y1, inner + side * 0.01)] as [number, number, number], flat: thin, side, hangs: 0.1 + 0.18 * r() }); u = next;
  }
  // the lower part of it: boards, and the strip
  const l0 = [...a] as [number, number, number], h0 = [...c] as [number, number, number]; l0[1] = 0; h0[1] = SAGE.rise; l0[thin] = Math.min(inner, inner + side * 0.012); h0[thin] = Math.max(inner, inner + side * 0.012); s.box(l0, h0, SAGE.low); const l1 = [...l0] as [number, number, number], h1 = [...h0] as [number, number, number]; l1[1] = SAGE.rise - 0.03; h1[1] = SAGE.rise + 0.03; l1[thin] = Math.min(inner, inner + side * 0.03); h1[thin] = Math.max(inner, inner + side * 0.03); s.box(l1, h1, SAGE.band);
}
/** what hangs on a wall along x, on the side he sees */
function hangs(s: Shape, x0: number, x1: number, y: number, z: number, side: 1 | -1, seed: number, free: (x: number) => boolean): void {
  const r = rolls(seed), all = LOOKS.filter((l) => l.kind === 'wall' && l.size && !l.taste.includes('company'));
  for (let x = x0 + 0.8; x < x1 - 0.6; x += 1.1 + r()) { if (!free(x)) continue; const l = all[Math.floor(r() * all.length)], size = l.size!; s.at([x, y + (l.up ?? 1.4), z + side * (size[1] / 2 + 0.014)], side > 0 ? 0 : 180, () => l.draw(s, rolls(seed + Math.floor(x * 10)), size)); }
}

const SMALL = [['rack', 'shoe', [0.9, 0.3, 0.9]], ['plant', 'money', [0.4, 0.4, 1]], ['crate', 'fruit', [0.5, 0.36, 0.4]], ['bucket', undefined, [0.3, 0.3, 0.36]], ['boxes', 'taped', [0.7, 0.36, 0.8]], ['stool', 'wooden', [0.35, 0.35, 0.45]], ['sacks', 'laundry', [0.7, 0.4, 0.6]], ['urn', 'soy', [0.5, 0.4, 0.8]]] as const;
/** the lower room's own things, along its walls: by the tile they stand on */
const ROOM: Readonly<Record<string, readonly [kind: string, name: string | undefined, dx: number, size: readonly [number, number, number]]>> = {
  'b-0-0': ['stove', 'clay', 0, [1.2, 0.5, 0.9]], 'b-1-0': ['sink', 'stone', 0.4, [0.8, 0.5, 0.9]], 'b-3-0': ['shelf', 'fruit', 0, [1, 0.4, 1.9]], 'b-0-2': ['bunk', 'timber', 0.4, [2, 0.8, 1.7]], 'b-2-2': ['sewing', 'treadle', 0, [1.1, 0.5, 1]], 'b-3-2': ['altar', 'red', 0.2, [0.6, 0.4, 1.4]],
  'a-0-0': ['cabinet', 'china', 1.1, [0.9, 0.42, 1.6]], 'a-1-0': ['tv', 'stand', 0, [0.8, 0.45, 1.1]], 'a-3-0': ['shelf', 'bookcase', 0.6, [1, 0.38, 1.9]], 'a-1-2': ['altar', 'ancestor', 0, [0.6, 0.4, 1.4]], 'a-2-2': ['sewing', 'treadle', 0.3, [1.1, 0.5, 1]], 'a-3-2': ['plant', 'bamboo', 0.8, [0.4, 0.4, 1.3]],
};
const SLEPT: Paint = { scan: 'wood-dark', tint: [2.6, 1.5, 1], grime: 0.4 }, TILES: Paint = { scan: 'tile-mosaic', tint: [1.4, 1.25, 1.05], grime: 0.4 };
/** what of it comes from the catalogue instead, by the tile; its back is at the wall */
const REAL: Readonly<Record<string, (hy: number, hz: number) => readonly Put[]>> = {
  'a-2-2': (y, z) => [['sofa', [0, y, z - 0.42], 180, 1, 'brown'], ['newspapers', [0.4, y + 0.47, z - 0.45], 30]], 'a-1-0': (y, z) => [['cabinet', [0, y, -z + 0.36], 0], ['fan', [0.4, y + 1.072, -z + 0.36], 12], ['radio', [-0.3, y + 1.072, -z + 0.34], -8]],
  'b-0-2': (y, z) => [['bunk-bed', [0.3, y, z - 0.55], 90]], 'b-0-0': (y, z) => [['cabinet', [0, y, -z + 0.36], 0], ['stove', [-0.3, y + 1.072, -z + 0.34], 0], ['rice-cooker', [0.4, y + 1.072, -z + 0.34], -10]], 'b-3-2': (y, z) => [['camp-bed', [0, y, z - 0.42], 0], ['quilt', [0.45, y + 0.38, z - 0.42], 0]],
};
/** a floor, round its own middle: boards or tiles above, the raw underside, a broken edge all round, and what stood on it */
function floor(section: string, p: PieceSpec, real = false): Shape {
  const s = new Shape(), { hx, hy, hz } = p.box, f = wears(section, Math.round((p.box.y + p.box.hy) / H)), seed = seeded(p.id), r = rolls(seed); const top = section === 'seam' || section === 'well' ? BROKEN : section === 'old' || section === 'stair' ? STONE : f?.floor ?? RAW;
  // (the flat was three rooms: boards in the middle one, tiles in the kitchen, dark boards where they slept; and the scar of the wall that stood between)
  const room = section === 'flat' ? Number(p.id.split('-')[1]) : -1, upstairs = p.id.startsWith('a-');
  s.box([-hx + 0.01, -hy, -hz + 0.01], [hx - 0.01, hy, hz - 0.01], UNDER, { top: room === 0 ? (upstairs ? SLEPT : TILES) : room === 3 ? (upstairs ? TILES : SLEPT) : top }); if (room === 1 || room === 3) s.box([-hx + 0.01, hy - 0.01, -hz + 0.01], [-hx + 0.4, hy + 0.006, hz - 0.01], BROKEN);
  if (hx * hz > 1.4 && hy < 0.2) for (let i = 0; i < 5; i++) { const x = -hx + 2 * hx * r(), z = r() < 0.5 ? -hz : hz; s.tube([[x, -0.04, z * 0.98], [x + 0.06 * (r() - 0.5), -0.06, z * 1.03]], 0.009, { scan: 'plain', tint: [0.22, 0.1, 0.05] }, 5, true); }
  const own = ROOM[p.id]; if (section === 'flat' && own && !(real && REAL[p.id])) { const back = p.box.z < 0 ? -1 : 1, [kind, name, dx, size] = own; stand(s, kind, name, [dx, hy, back * (hz - size[1] / 2 - 0.04)], back < 0 ? 0 : 180, size, seed); }
  if (section === 'hall') for (const side of [-1, 1] as const) { if (r() < 0.35) continue; const [kind, name, size] = SMALL[Math.floor(r() * SMALL.length)]; stand(s, kind, name, [-0.7 + 0.5 * r(), hy, side * (hz - size[1] / 2 - 0.04)], side < 0 ? 0 : 180, size, seed + side); }
  finishSlab(s, section, p, seed);
  return s;
}
/** what slides about in the top room */
/** the same three from the catalogue: each fills the kit's box for it */
const LOADS: Readonly<Record<string, readonly Put[]>> = { wardrobe: [['wardrobe', [0, 0, 0], 90, 1.2], ['quilt', [0, 1.98, -0.1], 84]], dresser: [['cabinet', [0, 0, 0], 90, 0.88], ['radio', [0, 0.945, -0.32], 78], ['alarm-clock', [0.04, 0.945, 0.12], 100]], chest: [['house-chest', [0, 0, 0], 90, 1.3], ['newspapers', [0.05, 0.8, 0.1], 40]] };
function load(l: LoadSpec): Shape {
  const s = new Shape(), w = 2 * l.hx, d = 2 * l.hz, h = 2 * l.hy, seed = seeded(l.id); if (l.id === 'bed') stand(s, 'bed', 'brass', [0, 0, 0], 0, [w, d, h], seed); else if (l.id === 'wardrobe') stand(s, 'wardrobe', 'mirror', [0, 0, 0], 90, [d, w, h], seed); else stand(s, 'cabinet', l.id === 'dresser' ? 'china' : 'china', [0, 0, 0], 90, [d, w, h], seed); return s;
}

/** the house that is played now: what is drawn goes by it, and without one nothing is there */
export const worn: { by: House | null; /** where the lens is */ eye?: Vec; /** where the orange lamp stands: by what he has to do now, and by the way on once that is open */ way?: () => Vec; /** the wallpaper and the furniture of the place that was made last */ papers?: (h: House | null) => void } = { by: null };
/** Lampshades on cords. Each is a weight: its hook goes with the ceiling, and it swings until it hangs straight again. So does the lamp that stands for the way on */
class Swing {
  private readonly all = new Map<number, { x: number; z: number; vx: number; vz: number; at: Vec }>(); readonly way = new THREE.Vector3(); /** the lamp nearest to him, for a light that swings with it */ readonly near = new THREE.Vector3(); lit = false;
  tick(h: House, dt: number, him: Vec): void {
    const step = Math.min(dt, 1 / 30); let best = 9; this.lit = false;
    for (const [i, l] of h.lamps.entries()) {
      const q = h.apart.section(l.section); if (q.lost) { this.all.delete(i); continue; } const at = q.world(l.at); let s = this.all.get(i);
      if (!s) this.all.set(i, (s = { x: 0.05 * Math.sin(i * 2.1), z: 0.05 * Math.cos(i * 1.7), vx: 0, vz: 0, at }));
      // (its hook runs away under it, and a jolt of the whole house pushes it too)
      const down = s.at.y - at.y; s.x -= (1.5 * (at.x - s.at.x)) / CORD; s.z -= (1.5 * (at.z - s.at.z)) / CORD; if (down > 0.002) { s.vx += Math.min(0.5, down * 5) * Math.sin(i * 5 + 1); s.vz += Math.min(0.5, down * 5) * Math.cos(i * 3); }
      s.at = at; s.vx += (-13 * s.x - 0.42 * s.vx) * step; s.vz += (-13 * s.z - 0.42 * s.vz) * step; s.x = Math.max(-1, Math.min(1, s.x + s.vx * step)); s.z = Math.max(-1, Math.min(1, s.z + s.vz * step));
      const d = Math.hypot(at.x - him.x, at.y - 1.8 - him.y, at.z - him.z); if (d < best) { best = d; this.lit = true; this.near.set(at.x + Math.sin(s.x) * CORD, at.y - CORD - 0.12, at.z + Math.sin(s.z) * CORD); }
    }
  }
  place(i: number, into: THREE.Matrix4): boolean { const s = this.all.get(i); if (!s) return false; into.compose(P.set(s.at.x, s.at.y, s.at.z), Q.setFromEuler(E.set(-s.z, 0, s.x)), ONE); return true; }
}
export const swing = new Swing();
const CORD = 0.7, E = new THREE.Euler();
const SHADES: readonly (readonly [number, number, number])[] = [[0.05, 0.17, 0.12], [0.36, 0.06, 0.04], [0.5, 0.42, 0.26], [0.06, 0.1, 0.2]];
/** its origin is the hook */
function shade(n: number): Shape {
  const s = new Shape(), black: Paint = { scan: 'plain', tint: [0.02, 0.02, 0.02] }, y = -CORD; s.tube([[0, 0, 0], [0, y + 0.16, 0]], 0.007, black, 5); can(s, [0, 0, 0], 0.045, 0.03, black, 8); can(s, [0, y + 0.09, 0], 0.024, 0.07, black, 7); ball(s, [0, y + 0.045, 0], 0.05, { scan: 'plain', tint: [1, 0.74, 0.42], glow: 1 }, 10, 1.2);
  turned(s, [0, y + 0.03, 0], [[0.23, 0], [0.2, 0.05], [0.07, 0.13], [0.035, 0.17]], { scan: 'plain', tint: SHADES[n % SHADES.length], wet: 0.6 }, 18); turned(s, [0, y + 0.034, 0], [[0.035, 0.14], [0.215, 0]], { scan: 'plain', tint: [0.8, 0.74, 0.6], glow: 0.12 }, 18); return s;
}
/** the lamp for the way on: a hurricane lamp with orange glass; it hangs on an iron stand, or by itself where there is no floor. Its origin is its middle */
function lantern(): Shape {
  const s = new Shape(), iron: Paint = { scan: 'plain', tint: [0.05, 0.045, 0.04], metal: 1 }; can(s, [0, -0.22, 0], 0.1, 0.09, iron, 14); turned(s, [0, -0.13, 0], [[0.055, 0], [0.095, 0.09], [0.08, 0.19], [0.05, 0.24]], { scan: 'plain', tint: [1, 0.34, 0.05], glow: 0.9 }, 14); turned(s, [0, 0.11, 0], [[0.1, 0], [0.06, 0.05], [0.03, 0.1]], iron, 14);
  for (const a of [-1, 1]) s.tube([[a * 0.09, -0.18, 0], [a * 0.125, 0, 0], [a * 0.07, 0.14, 0]], 0.008, iron, 5); s.tube([[-0.07, 0.15, 0], [0, 0.3, 0], [0.07, 0.15, 0]], 0.006, iron, 5); return s;
}
function crook(): Shape { const s = new Shape(), iron: Paint = { scan: 'plain', tint: [0.05, 0.045, 0.04], metal: 1 }; s.tube([[0.3, 0, 0], [0.3, 1.62, 0], [0.22, 1.78, 0], [0.08, 1.8, 0], [0, 1.72, 0]], 0.014, iron, 7); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; s.tube([[0.3, 0.25, 0], [0.3 + 0.24 * Math.cos(a), 0.01, 0.24 * Math.sin(a)]], 0.012, iron, 6, true); } return s; }
const Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), AWAY = new THREE.Matrix4().makeTranslation(0, -900, 0);
const put = (into: THREE.Matrix4, at: Vec, rot: { x: number; y: number; z: number; w: number }): void => { into.compose(P.set(at.x, at.y, at.z), Q.set(rot.x, rot.y, rot.z, rot.w), ONE); };

/** the movers, the wallpaper that goes on them (paper.ts) and the painted furniture (furnish.ts). `real`: that furniture is there, and what is drawn here in its place is left out */
export function dress(real = painted()): { movers: Mover[]; sheets: Sheet[]; groups: Group[] } {
  const out: Mover[] = [], sheets: Sheet[] = [], groups: Group[] = [], room: Put[] = [], halls: { side: 1 | -1; puts: Put[] }[] = ([1, -1] as const).flatMap((side) => [{ side, puts: [] as Put[] }, { side, puts: [] as Put[] }]), ZERO: Vec = { x: 0, y: 0, z: 0 };
  const add = (shape: Shape, where: Goes): void => { if (shape.triangles) out.push({ shape, at(_t, into) { const w = worn.by && where(worn.by); if (w) put(into, w.at, w.rot); else into.copy(AWAY); } }); };
  const jams = [{ section: 'flat', x: 1.75, z: -5, f: 0 }, { section: 'hall', x: -2.4, z: 1.9, f: 0 }, { section: 'hall', x: 2.6, z: 1.9, f: 0 }];
  for (const spec of sections() as SectionSpec[]) {
    const s = new Shape(); for (const b of spec.frame ?? []) { const upper = spec.id === 'flat' && b.y + b.hy > 2.9; if (!upper) { /* (the corridors' walls have no outside: the lens may stand there, fall.ts) */ wall(s, spec.id, b, sheets, spec.id !== 'hall' ? '' : b.hz < 0.2 ? (b.z > 0 ? 'Z' : 'z') : b.hx < 0.2 ? (b.x > 0 ? 'X' : 'x') : ''); continue; } torn(s, b, sheets); const low = b.y - b.hy; if (low < -0.3) wall(s, spec.id, { ...b, y: low / 2, hy: -low / 2 }, sheets); }
    if (spec.id === 'flat') { hangs(s, -6.8, 6.8, 0, -5, 1, 5, (x) => Math.abs(x - 1.75) > 1.2 && Math.abs(x + 5.6) > 1.1); hangs(s, -6.8, 6.8, 0, 5, -1, 11, () => true); hangs(s, -6.8, 6.8, -H, -5, 1, 17, () => true); hangs(s, -6.8, 6.8, -H, 5, -1, 23, () => true); if (real) room.push(['front-door', [-5.2, -H, 5], 180], ['ceiling-airer', [-1.2, -0.75, 2.6], 90]); else leaf(s, -5.2, -H, 5, -1, 2); }
    // what is left of the walls between its three rooms: a stump at each side and the head of the doorway, broken off in the middle, with only a joist across
    if (spec.id === 'flat') for (const y0 of [0, -H]) for (const x of [-3.15, 3.85]) { const s = new Shape(), stands: Goes = (h) => { const q = h.apart.section('flat'); return q.lost || (worn.eye && Math.abs(q.local(worn.eye).x - x) < 0.8) ? null : { at: q.world(ZERO), rot: q.rot }; }; const top = y0 + (y0 ? H - 0.3 : 3); s.box([x - 0.05, top - 0.14, -5], [x + 0.05, top, 5], JOIST);
      for (const z of [-1, 1]) { const b = (z0: number, z1: number, a: number, c: number): void => { const l = Math.min(z * z0, z * z1), h = Math.max(z * z0, z * z1); wall(s, 'flat', { x, y: (a + c) / 2, z: (l + h) / 2, hx: 0.06, hy: (c - a) / 2, hz: (h - l) / 2 }, sheets); }; b(4.7, 5, y0, top - 0.14); for (let i = 0; i < 6; i++) s.box([x - 0.06, top - 0.8 + 0.09 * i + 0.05 * (i % 2), z < 0 ? -4.7 : 4.7 - 0.36 * (i + 1) - 0.8], [x + 0.06, top - 0.12, z < 0 ? -4.7 + 0.36 * (i + 1) + 0.8 : 4.7], i % 2 ? RAW : UNDER); } add(s, stands); }
    // (the arms that its lamps hang from)
    if (spec.id === 'flat') s.tube([[-3.2, 2.93, -2], [-3.5, 3, -2]], 0.02, BRASS, 6, true), s.tube([[3.8, 2.93, 2], [3.5, 3, 2]], 0.02, BRASS, 6, true);
    // the corridor: a door for every home, left and right, on each of its floors
    if (spec.id === 'hall') for (let f = 0; f < 5; f++) for (const side of [-1, 1] as const) for (let i = 0; i < 4; i++) { const x = -5 + i * 3.2 + (side > 0 ? 0.8 : 0); if (side > 0 && f === 0 && jams.some((j) => j.section === 'hall' && Math.abs(j.x - x) < 1.3)) continue; if (Math.abs(x) >= 6.2) continue; if (real) halls[(side > 0 ? 0 : 2) + (f < 2 ? 0 : 1)].puts.push(['front-door', [x, -f * H, side * 1.92], side > 0 ? 180 : 0]); else leaf(s, x, -f * H, side * 1.9, side > 0 ? -1 : 1, f * 5 + i * 3 + (side > 0 ? 1 : 0)); }
    // (what stands round the stair and over the corridors: shell.ts)
    if (spec.id === 'upper') shell(s, sheets, [GREEN, ROSE, SAGE, GLOSS], leaf); if (spec.id === 'hall') shaft(s); if (spec.id === 'old') outside(s, [SAGE, ROSE, SAGE, GREEN]);
    underpass(s, spec.id, GREEN);
    // the rooms of the twelve new floors, cut open: a strip of somebody's wallpaper on each
    if (spec.id === 'upper') for (let f = 0; f < 4; f++) for (let i = 0; i < 6; i++) { const w = [SAGE, ROSE, GREEN][(f + i) % 3]; s.box([-8.8 + i * 4.1, 3.2 + 3 * f, 23.72], [-4.8 + i * 4.1, 5.9 + 3 * f, 23.8], w.wall); if ((f * 7 + i) % 4) sheets.push({ section: 'upper', pattern: (['roses', 'stripes', 'gold', 'blue'] as const)[(f * 7 + i) % 4], lo: [-8.8 + i * 4.1, 3.2 + 3 * f, 23.71], hi: [-4.8 + i * 4.1, 5.9 + 3 * f, 23.71], flat: 2, side: -1 }); }
    const goes: Goes = (h) => { const q = h.apart.section(spec.id); return q.lost ? null : { at: q.world(ZERO), rot: q.rot }; }; add(s, goes); if (spec.id === 'flat' && room.length) groups.push({ puts: room, goes }); if (spec.id === 'hall') for (const { side, puts } of halls) if (puts.length) groups.push({ puts, goes: (h) => (cutaway.z === side ? null : goes(h)) });
    for (const [i, p] of spec.pieces.entries()) { const goes: Goes = (h) => { const q = h.apart.section(spec.id), it = q.pieces[i]; return it?.solid && !q.lost ? { at: q.world(it.at), rot: q.rot } : null; }; add(floor(spec.id, p, real), goes); const puts = real && spec.id === 'flat' && REAL[p.id]?.(p.box.hy, p.box.hz); if (puts) groups.push({ puts, goes }); }
    for (const [i, l] of (spec.loads ?? []).entries()) { const goes: Goes = (h) => { const q = h.apart.section(spec.id), it = q.loads[i]; if (!it || (it.state === 'over' && it.t > 2.5)) return null; const m = it.state === 'over' ? it.fell : q.world(it.mid), foot = new THREE.Vector3(0, -l.hy, 0).applyQuaternion(Q.set(q.rot.x, q.rot.y, q.rot.z, q.rot.w)); return { at: { x: m.x + foot.x, y: m.y + foot.y, z: m.z + foot.z }, rot: q.rot }; }; if (real && LOADS[l.id]) groups.push({ puts: LOADS[l.id], goes }); else add(load(l), goes); }
  }
  // the doors that have jammed, until they are open; and the old ladies' table
  for (const [i, j] of jams.entries()) { const s = new Shape(); if (!real) leaf(s, 0, 0, 0, j.z < 0 ? 1 : -1, i + 1); s.box([-0.75, 1.2, j.z < 0 ? 0.16 : -0.21], [0.75, 1.33, j.z < 0 ? 0.21 : -0.16], JOIST); s.box([-0.72, 0.55, j.z < 0 ? 0.16 : -0.2], [0.74, 0.66, j.z < 0 ? 0.2 : -0.16], JOIST); const goes: Goes = (h) => { if (h.jams[i].open || (j.section === 'hall' && cutaway.z === Math.sign(j.z))) return null; const q = h.apart.section(j.section); return { at: q.world({ x: j.x, y: 0, z: j.z }), rot: q.rot }; }; add(s, goes); if (real) groups.push({ puts: [['front-door', [0, 0, 0], j.z < 0 ? 0 : 180]], goes }); }
  const table = new Shape(); stand(table, 'table', 'mah-jong', [0, 0, 0], 0, [0.95, 0.95, 0.75], 3); for (let i = 0; i < 9; i++) table.box([-0.36 + i * 0.075, 0.75, -0.3], [-0.31 + i * 0.075, 0.79, -0.27], PAPER);
  add(table, (h) => { if (h.part !== 'fight' && h.part !== 'table') return null; const q = h.apart.section('flat'); return { at: q.world({ x: h.tableX, y: 0, z: 0 }), rot: q.rot }; });
  // four stools round it, that slide with it
  for (const [i, [x, z]] of ([[-0.75, 0], [0, -0.75], [0, 0.75], [0.75, 0]] as const).entries()) { const s = new Shape(); stand(s, 'stool', i % 2 ? 'wooden' : 'bamboo', [0, 0, 0], i * 40, [0.35, 0.35, 0.45], 70 + i); add(s, (h) => { if (h.part !== 'fight' && h.part !== 'table') return null; const q = h.apart.section('flat'); return { at: q.world({ x: h.tableX + x, y: 0, z }), rot: q.rot }; }); }
  // its lamps, and the one that stands for the way on
  for (let i = 0; i < LAMPS; i++) { const s = shade(i); out.push({ shape: s, at(_t, into) { if (!worn.by || !swing.place(i, into)) into.copy(AWAY); } }); }
  const way = (shape: Shape, up: number, stands: boolean): void => { out.push({ shape, at(t, into) { const h = worn.by, l = h && (worn.way?.() ?? h.light); if (!h || !l || (stands && h.part === 'well')) { into.copy(AWAY); return; } const sway = 0.07 * Math.sin(t * 2.1), z = l.z + (h.part === 'fight' || h.part === 'table' ? 1.35 : 0.45); swing.way.set(l.x, l.y + 1.45, z); into.compose(P.set(l.x, l.y + up, z), Q.setFromEuler(E.set(0, 0, stands ? 0 : sway)), ONE); } }); };
  way(lantern(), 1.42, false); way(crook(), 0, true);
  return { movers: out, sheets, groups };
}
/** the side of the corridors behind whose wall the lens stands (-1 or 1), or 0: nothing on that wall is drawn */
export const cutaway = { z: 0 };
/** how many lamps the kit's house has */
export const LAMPS = 23;
