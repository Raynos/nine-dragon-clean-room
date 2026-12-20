// The rest of the city as plain blocks, straight from docs/v2/city-plan.json: what you see past the edge of a
// hand-built District. The towers, the Podium's top with its cuts, the terraces of Sun Bay; each District not yet
// built as its ground or its empty room with holes at the joins and Wells, its landmark as a few shapes, and its
// own light colour in a simple window pattern. The links are bare decks. Nobody walks in it: no rooms, no streets,
// no colliders.
//   new Massing({ built: ['taiping-ward'] })   a District built by hand switches its own blocks off by id
// Daylight comes from the plan's one sun, swept once through a 5 m grid of what is solid (`day`): a hand-built
// place can read the same grid. Three draws for the whole city and a few thousand triangles.
import * as THREE from 'three/webgpu';
import { abs, attribute, cameraPosition, dot, float, floor, fract, max, min, mix, normalWorld, positionWorld, sin, smoothstep, step, texture3D, uniform, vec2, vec3 } from 'three/tsl';
import PLAN from '../../../docs/v2/city-plan.json';
import { TAKEN as VEIN } from './dragon-vein/plan';
import { TAKEN as SQUARE } from './dragon-gate-square/plan';
import { TAKEN as STATION } from './through-tower-station/plan';
import { TAKEN as MARKET } from './west-market/plan';

type V3 = readonly [number, number, number];
interface Box3 { min: number[]; size: number[] }
interface End { d?: string; on?: string; gate?: string; at: number[] }
interface PlanLink { id: string; kind: string; w: number; h: number; a: End; b: End; via?: number[][]; /** built by hand together with this District, `build` metres wide from wall to wall */ by?: string; build?: number }
interface Ground { y: number; x: number[]; z: number[] }
interface PlanDistrict { id: string; band: string; part: string; box: Box3; heart: number[]; landmark: { at: number[] }; light?: { ground?: Ground[]; open?: Box3[] } }
interface Block { id: string; box: Box3; keep?: boolean; cut?: boolean; /** its own colour, as '#rrggbb': the Spire is pale, not stone */ tint?: string }
const DISTRICTS = PLAN.districts as unknown as PlanDistrict[], LINKS = PLAN.links as unknown as PlanLink[];
const OPENINGS = PLAN.openings as unknown as Block[];
// the named blocks, and the fabric of ordinary homes between the Districts ([x, z, width, height] on the deck)
const MASS = [...(PLAN.mass as unknown as Block[]), ...(PLAN.fabric.blocks as number[][]).map(([x, z, w, h], i): Block => ({ id: `fabric ${i}`, box: { min: [x, PLAN.fabric.deck, z], size: [w, h, w] } }))];
const TINT = new Map(PLAN.bands.map((b) => [b.id, parseInt(b.colour.slice(1), 16)]));
/** the open city's ground: the top of the Podium */
const DECK = 262, CUBE = 500, HALF = CUBE / 2;

/** a wall, floor, roof or deck: a box with a tint, turned by `basis` when it lies along a link */
export interface Wall { at: V3; size: V3; tint: number; basis?: readonly [V3, V3, V3] }
/** a piece of a landmark: a box or drum (a drum stands along y unless `axis` says x or z) */
export interface Mark { at: V3; size: V3; hex: number; drum?: boolean; axis?: 'x' | 'z' }

const THICK = 1.5;
const lo = (b: Box3, k: number): number => b.min[k], hi = (b: Box3, k: number): number => b.min[k] + b.size[k];
const inside = (b: Box3, x: number, y: number, z: number): boolean => x >= b.min[0] && x <= b.min[0] + b.size[0] && y >= b.min[1] && y <= b.min[1] + b.size[1] && z >= b.min[2] && z <= b.min[2] + b.size[2];
/** Is there Mass here? The same rule as the plan's light check: openings are air, a kept block is solid, a District
 *  is air (one built by hand is solid but for its `light.open`), and all else is solid only inside a mass block. */
export function solid(x: number, y: number, z: number): boolean {
  for (const o of OPENINGS) if (inside(o.box, x, y, z)) return false;
  for (const m of MASS) if (m.keep && inside(m.box, x, y, z)) return true;
  for (const d of DISTRICTS) if (inside(d.box, x, y, z)) return !!d.light?.open && !d.light.open.some((b) => inside(b, x, y, z));
  for (const m of MASS) if (inside(m.box, x, y, z)) return true;
  return false;
}

type Rect = [u0: number, u1: number, v0: number, v1: number];
/** a rectangle with holes cut out of it, as rectangles */
function cut(whole: Rect, holes: readonly Rect[]): Rect[] {
  let rects: Rect[] = [whole];
  for (const h of holes) rects = rects.flatMap(([a0, a1, b0, b1]): Rect[] => {
    const u0 = Math.max(a0, h[0]), u1 = Math.min(a1, h[1]), v0 = Math.max(b0, h[2]), v1 = Math.min(b1, h[3]);
    if (u0 >= u1 || v0 >= v1) return [[a0, a1, b0, b1]];
    return ([[a0, u0, b0, b1], [u1, a1, b0, b1], [u0, u1, b0, v0], [u0, u1, v1, b1]] as Rect[]).filter((r) => r[1] - r[0] > 0.05 && r[3] - r[2] > 0.05);
  });
  return rects;
}
type Faces = readonly (readonly [axis: number, far: 0 | 1])[];
const ALL: Faces = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]];
/** the faces of a box as walls `THICK` deep on its outside, less the holes each face is given; never on the cube's own skin */
function shell(box: Box3, tint: number, holes: (axis: number, plane: number, u: number, v: number) => Rect[], faces: Faces = ALL, top = Infinity): Wall[] {
  const out: Wall[] = [];
  for (const [axis, far] of faces) {
    const u = axis === 0 ? 2 : 0, v = axis === 1 ? 2 : 1, plane = far ? hi(box, axis) : lo(box, axis);
    if (axis !== 1 && Math.abs(Math.abs(plane) - HALF) < 0.5) continue;
    const whole: Rect = [lo(box, u), hi(box, u), lo(box, v), Math.min(hi(box, v), axis === 1 ? Infinity : top)];
    for (const r of cut(whole, holes(axis, plane, u, v))) {
      const at = [0, 0, 0], size = [0, 0, 0];
      at[axis] = plane + (far ? THICK / 2 : -THICK / 2); size[axis] = THICK;
      at[u] = (r[0] + r[1]) / 2; size[u] = r[1] - r[0]; at[v] = (r[2] + r[3]) / 2; size[v] = r[3] - r[2];
      out.push({ at: at as unknown as V3, size: size as unknown as V3, tint });
    }
  }
  return out;
}
const spans = (b: Box3, axis: number, plane: number): boolean => plane >= lo(b, axis) - 0.01 && plane <= hi(b, axis) + 0.01;
const over = (b: Box3, u: number, v: number): Rect => [lo(b, u), hi(b, u), lo(b, v), hi(b, v)];
/** the ground a hand-built road takes, wall to wall: square to the world, as every such road is */
const strip = (l: PlanLink): Box3 => { const a = l.a.at, b = l.b.at, h = l.build! / 2, wide = (k: number): number => (Math.abs(a[k] - b[k]) < 0.01 ? h : 0); return { min: [Math.min(a[0], b[0]) - wide(0), DECK - 1, Math.min(a[2], b[2]) - wide(2)], size: [Math.abs(a[0] - b[0]) + 2 * wide(0), 2, Math.abs(a[2] - b[2]) + 2 * wide(2)] }; };
const groundsOf = (d: PlanDistrict): Ground[] => d.light?.ground ?? [{ y: d.heart[1], x: [lo(d.box, 0), hi(d.box, 0)], z: [lo(d.box, 2), hi(d.box, 2)] }];
const STONE_TINT = 0x8a93a0;

/** What a hand-built place has built its own way outside its box. `clear`: footprints [x0, x1, z0, z1] with no deck and
 *  no block, a road cut into the deck say. `drop`: blocks and links by name. `cover`: boxes cut out of the faces of
 *  plain blocks, where its own walls of homes stand. Every page gets them with the id: a new place adds its own here. */
export interface Taken { clear?: readonly (readonly [number, number, number, number])[]; drop?: readonly string[]; cover?: readonly Box3[] }
const HAND: Record<string, Taken> = { 'dragon-gate-square': SQUARE, 'through-tower-station': STATION, 'west-market': MARKET, 'dragon-vein': VEIN };
const takenBy = (built: Iterable<string>): Required<Taken> => { const all = [...built].map((id) => HAND[id] ?? {}); return { clear: all.flatMap((t) => t.clear ?? []), drop: all.flatMap((t) => t.drop ?? []), cover: all.flatMap((t) => t.cover ?? []) }; };

/** Every block of the city that is not built by hand. Pure data, so a test can count it. */
export function massing(built: ReadonlySet<string> = new Set()): { walls: Wall[]; marks: Mark[] } {
  const walls: Wall[] = [], marks: Mark[] = [], { clear, drop, cover } = takenBy(built);
  /** the air that meets a face: every opening and every other District that touches its plane */
  const air = (self: Box3) => (axis: number, plane: number, u: number, v: number): Rect[] =>
    [...OPENINGS.map((o) => o.box), ...DISTRICTS.map((d) => d.box)].filter((b) => b !== self && spans(b, axis, plane)).map((b) => over(b, u, v));
  for (const d of DISTRICTS) {
    if (built.has(d.id)) continue;
    const tint = TINT.get(d.band) ?? STONE_TINT, sunk = d.part === 'deck' && Math.min(...groundsOf(d).map((g) => g.y)) < DECK - 1;
    const doors = (axis: number, plane: number, u: number, v: number): Rect[] => [
      // a doorway at each join on this face, and the whole mouth of any Well that meets it
      ...LINKS.flatMap((l) => [l.a, l.b].filter((e) => e.d === d.id && Math.abs(e.at[axis] - plane) < 1.6).map((e): Rect => axis === 1
        ? [e.at[u] - l.w / 2, e.at[u] + l.w / 2, e.at[v] - l.w / 2, e.at[v] + l.w / 2] : [e.at[u] - l.w / 2, e.at[u] + l.w / 2, e.at[1], e.at[1] + l.h])),
      ...OPENINGS.filter((o) => spans(o.box, axis, plane)).map((o) => over(o.box, u, v)),
      // (a wall shared with a District built by hand is that District's to draw)
      ...DISTRICTS.filter((b) => built.has(b.id) && spans(b.box, axis, plane)).map((b) => over(b.box, u, v)),
    ];
    // in the shade and the dark a District is a room in the Mass; in the open it is ground, with walls only where it is sunk
    if (d.part === 'shade' || d.part === 'under') walls.push(...shell(d.box, tint, doors));
    else if (sunk) walls.push(...shell(d.box, tint, doors, ALL.filter(([a]) => a !== 1), DECK));
    if (d.part === 'heights') walls.push(...shell({ min: d.box.min, size: [d.box.size[0], d.heart[1] - d.box.min[1], d.box.size[2]] }, tint, () => [], ALL.filter(([a, far]) => a !== 1 || far)));
    if (sunk) {
      // a sunk street is one slope from its lowest join to its highest
      const ends = LINKS.flatMap((l) => [l.a, l.b]).filter((e) => e.d === d.id).map((e) => e.at).sort((a, b) => a[1] - b[1]), from = ends[0], to = ends[ends.length - 1];
      const across = d.box.size[0] < d.box.size[2] ? 0 : 2, mid = lo(d.box, across) + d.box.size[across] / 2, on = (q: number[]): number[] => q.map((c, k) => (k === across ? mid : c));
      if (from && to && to[1] - from[1] > 1) for (const [a, b] of d.heart[1] > from[1] && d.heart[1] < to[1] ? [[from, d.heart], [d.heart, to]] : [[from, to]]) deck(walls, on(a), on(b), d.box.size[across], 2, tint);
    }
    marks.push(...(LANDMARKS[d.id] ?? []).map((m) => ({ ...m, at: [m.at[0] + d.landmark.at[0], m.at[1] + d.landmark.at[1], m.at[2] + d.landmark.at[2]] as const })));
  }
  // the open city's ground: the top of the Podium, less the cuts, the sunk Districts and whatever is built by hand
  const podium = MASS.find((m) => m.id === 'podium')!.box;
  walls.push(...shell({ min: [podium.min[0], DECK - THICK, podium.min[2]], size: [podium.size[0], 0, podium.size[2]] }, STONE_TINT, (_axis, _plane, u, v) => [
    ...OPENINGS.filter((o) => spans(o.box, 1, DECK)).map((o) => over(o.box, u, v)), ...clear.map(([a, b, c, d]): Rect => [a, b, c, d]),
    ...DISTRICTS.filter((d) => spans(d.box, 1, DECK) && (d.part === 'shade' || built.has(d.id) || Math.min(...groundsOf(d).map((g) => g.y)) < DECK - 1)).map((d) => over(d.box, u, v)),
    // (a road built by hand with a District brings its own ground, wall to wall)
    ...LINKS.filter((l) => l.by && l.build && built.has(l.by)).map((l) => over(strip(l), u, v)),
  ], [[1, 1]]));
  // the towers and rows that stand on it
  // (a face is left out only where a District or a Well is cut into the block itself)
  const into = (self: Box3) => (axis: number, plane: number, u: number, v: number): Rect[] =>
    [...OPENINGS.map((o) => o.box), ...DISTRICTS.map((d) => d.box)].filter((b) => spans(b, axis, plane) && [0, 1, 2].every((k) => lo(b, k) < hi(self, k) - 0.01 && hi(b, k) > lo(self, k) + 0.01)).map((b) => over(b, u, v));
  const taken = (b: Block): boolean => drop.includes(b.id) || clear.some(([x0, x1, z0, z1]) => lo(b.box, 0) < x1 - 0.01 && hi(b.box, 0) > x0 + 0.01 && lo(b.box, 2) < z1 - 0.01 && hi(b.box, 2) > z0 + 0.01);
  // (one that hangs over the deck, as the Spire's shaft does on its legs, has an underside too)
  const tintOf = (b: Block): number => (b.tint ? parseInt(b.tint.slice(1), 16) : STONE_TINT);
  for (const m of MASS) if (!m.keep && lo(m.box, 1) >= DECK - 0.5 && !taken(m)) walls.push(...shell(m.box, tintOf(m), (axis, plane, u, v) => [...into(m.box)(axis, plane, u, v), ...cover.filter((b) => spans(b, axis, plane)).map((b) => over(b, u, v))], ALL.filter(([a, far]) => a !== 1 || far || lo(m.box, 1) > DECK + 1)));
  // what is cut out of the Podium: a floor and walls for each cut, walls alone for a Well
  // (a Well has walls only where it runs through something solid: the Podium, and any block that stands over it. Between
  // them it is open air, and you look into it from the rim)
  for (const o of OPENINGS) {
    const holes = (axis: number, plane: number, u: number, v: number): Rect[] => [...air(o.box)(axis, plane, u, v), ...cover.filter((b) => spans(b, axis, plane)).map((b) => over(b, u, v))];
    if (o.cut || hi(o.box, 1) <= DECK) { walls.push(...shell(o.box, STONE_TINT, holes, ALL.filter(([a, far]) => (a !== 1 || (o.cut && !far))))); continue; }
    const within = (b: Box3): boolean => [0, 2].every((k) => lo(b, k) <= lo(o.box, k) + 0.01 && hi(b, k) >= hi(o.box, k) - 0.01);
    const runs: [number, number][] = [[lo(o.box, 1), DECK], ...MASS.filter((b) => !b.keep && lo(b.box, 1) >= DECK - 0.5 && within(b.box)).map((b): [number, number] => [Math.max(lo(b.box, 1), lo(o.box, 1)), Math.min(hi(b.box, 1), hi(o.box, 1))])];
    for (const [y0, y1] of runs) if (y1 > y0) walls.push(...shell({ min: [o.box.min[0], y0, o.box.min[2]], size: [o.box.size[0], y1 - y0, o.box.size[2]] }, STONE_TINT, holes, ALL.filter(([a]) => a !== 1)));
  }
  // links: a bare deck, enough to read a bridge, a stair or a road against the sky
  for (const l of LINKS) {
    const pts = [l.a.at, ...(l.via ?? []), l.b.at];
    if (drop.includes(l.id) || [l.a.d, l.b.d].every((e) => e && built.has(e)) || (l.by && built.has(l.by)) || ['door', 'well', 'lift', 'drop'].includes(l.kind)) continue;
    for (let i = 0; i + 1 < pts.length; i++) deck(walls, pts[i], pts[i + 1], l.w, 0.8, 0x9a8f80);
  }
  // the monorail's viaduct, stop to stop by way of its bends
  // (a District built by hand draws the lengths that meet its own station)
  for (const r of PLAN.rides as unknown as { viaduct?: boolean; loop: boolean; stops: { d: string; at: number[]; via?: number[][] }[] }[]) if (r.viaduct) r.stops.forEach((s, i) => {
    const next = r.stops[(i + 1) % r.stops.length], pts = [s.at, ...(s.via ?? []), next.at];
    if ((r.loop || i + 1 < r.stops.length) && !built.has(s.d) && !built.has(next.d)) for (let k = 0; k + 1 < pts.length; k++) deck(walls, pts[k], pts[k + 1], 5, 2.5, 0x6f7a86);
  });
  return { walls, marks };
}
function deck(walls: Wall[], from: readonly number[], to: readonly number[], w: number, thick: number, tint: number): void {
  const a = new THREE.Vector3(...(from as [number, number, number])), b = new THREE.Vector3(...(to as [number, number, number])), f = b.clone().sub(a), len = f.length();
  if (len < 1) return;
  f.normalize();
  const side = Math.abs(f.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(f).normalize(), up = f.clone().cross(side);
  walls.push({ at: a.add(b).multiplyScalar(0.5).addScaledVector(up, -thick / 2).toArray() as unknown as V3, size: [w, thick, len], tint, basis: [side.toArray(), up.toArray(), f.toArray()] as unknown as [V3, V3, V3] });
}

const m = (at: V3, size: V3, col: number, how: Partial<Mark> = {}): Mark => ({ at, size, hex: col, ...how });
const row = (n: number, from: V3, to: V3, size: V3, col: number): Mark[] => Array.from({ length: n }, (_, i) => m([0, 1, 2].map((k) => from[k] + ((to[k] - from[k]) * i) / (n - 1)) as unknown as V3, size, col));
const RED = 0xff3b2a, GOLD = 0xffc64a, STONE = 0x6f6a60, TOWER = 0x6c7a88;
/** each landmark's outline in a few blocks, measured from its place in the plan */
const LANDMARKS: Record<string, Mark[]> = {
  'dragon-gate-square': [m([0, 0, 0], [30, 2.5, 16], 0xd8452f), m([0, 2, 0], [20, 2, 9], 0xd8452f), m([0, -8, 0], [22, 12, 11], 0x7a2a20), m([0, -9, -5.8], [8, 8, 0.6], GOLD)],
  'through-tower-station': [m([-13, 18, 0], [12, 56, 22], TOWER), m([13, 18, 0], [12, 56, 22], TOWER), m([0, 28, 0], [14, 36, 22], TOWER), m([0, 10, 11.2], [14, 0.8, 0.6], 0xbfeaff), m([-7, 0, 11.2], [0.8, 20, 0.6], 0xbfeaff), m([7, 0, 11.2], [0.8, 20, 0.6], 0xbfeaff)],
  'west-market': [m([0, 2, 0], [1, 15, 9], 0x37e0c8), ...[-4, 8, 20].map((y) => m([-43, y, -22], [44, 1.2, 44], 0x1f8f80, { drum: true }))],
  'eighteen-steps': row(14, [0, -24, -68], [0, 15, 26], [0.9, 1.2, 0.9], RED),
  'dragon-vein': [m([0, 0, 0], [8, 1.2, 8], 0xffc860, { drum: true, axis: 'z' }), ...[-16, 0, 16].map((x) => m([x, 5, -5], [5, 60, 5], 0xc23a2a, { drum: true }))],
  'pear-garden': [m([-7, 0, 0], [2, 16, 2], GOLD), m([7, 0, 0], [2, 16, 2], GOLD), m([0, 8, 0], [18, 3, 2], GOLD), m([0, -8.5, 0], [16, 1, 12], 0x8a2a20)],
  'temple-street': [m([0, 0, 0], [12, 7, 12], 0xff9a2e, { drum: true }), m([12, 8, 6], [9, 6, 9], 0xff9a2e, { drum: true }), m([-12, 6, -8], [9, 6, 9], 0xff9a2e, { drum: true }), m([-15, -28, 1], [26, 3, 18], GOLD)],
  'ghost-station': [m([0, 0, 0], [5, 1, 5], 0xc9ffc0, { drum: true, axis: 'z' }), m([0, 8, 0], [90, 0.5, 0.5], 0x9be08a)],
  'furnace-ward': [m([0, 0, 0], [22, 34, 22], 0xff5a1f), m([14, -16, 0], [10, 3, 6], 0xffa040)],
  'fort-ward': [m([0, -10, 0], [14, 30, 14], STONE), m([-30, -15, 5], [46, 20, 50], STONE), m([7.2, 2, 0], [0.6, 1.2, 1.2], 0xffb060), m([7.2, 2, 5], [0.6, 1.2, 1.2], 0xffb060), m([7.2, 2, -5], [0.6, 1.2, 1.2], 0xffb060), m([7.2, -8, 0], [0.6, 6, 4], 0xffb060)],
  'pump-cathedral': [m([0, 0, 0], [30, 3, 30], 0xe8c860, { drum: true, axis: 'x' }), m([0, 0, 0], [8, 4, 8], 0xfff0b0, { drum: true, axis: 'x' })],
  'coffin-row': [0, 1, 2, 3, 4].map((i) => m([0, -12 + i * 6, 0], [9 - i * 1.5, 5, 9 - i * 1.5], 0xf2f0ff)),
  'hanging-wall': [m([0, 0, 0], [60, 16, 15], GOLD), m([0, 9.5, 0], [64, 3, 19], 0xc8402e), m([0, -9, 0], [56, 1, 12], 0xffe9a0)],
  'kite-village': [...[[-14, 6, 3], [9, 12, -2], [-4, 18, 6], [16, 4, 4], [2, 9, -4], [-19, 14, -1], [12, 20, 4], [-8, 3, 6], [24, 15, 2], [-24, 8, 5]].map((p) => m(p as unknown as V3, [2.6, 2.6, 0.3], RED)), m([45, 4, -45], [14, 12, 14], 0x8fa0b0, { drum: true })],
  'tea-terraces': [m([0, 6, 0], [10, 6, 10], 0xffd060, { drum: true }), ...[0, 1, 2, 3, 4].map((i) => m([14 + i * 30, -3 - i * 8, 0], [28, 8, 66], 0x6f8f78))],
  'cloud-terrace': [m([0, 0, 0], [30, 18, 30], 0xbff5e0, { drum: true }), m([0, 11, 0], [18, 6, 18], 0xbff5e0, { drum: true }), ...[[-30, -8, 35], [28, -8, -38], [30, -8, 30]].map((p) => m(p as unknown as V3, [14, 14, 14], 0x4f8a58, { drum: true }))],
  // (and its four legs, from the corners of the Throat's mouth at the deck up to the foot of its shaft)
  'spire-foot': [m([0, -30, 0], [10, 60, 10], 0xf4f7fa), m([0, 2, 0], [3, 8, 3], 0xfff0a0), m([0, -50, 0], [16, 8, 16], 0xcfe6f2), ...[[-16.5, 20.5], [6.5, 20.5], [-16.5, 43.5], [6.5, 43.5]].map(([x, z]) => m([x, -214, z], [3, 38, 3], 0xe6edf2))],
};

/** How much sun and how much open sky reach each 5 m cell of the city: the plan's one sun swept down through what is solid. */
export interface Day { grid: THREE.Data3DTexture; min: THREE.Vector3; size: THREE.Vector3; sun: THREE.Vector3; ms: number }
/** the same as plain numbers, for the site's build to ship: sun and open sky of each cell, `n` cells a side */
export interface DayCells { n: number; data: Uint8Array }
const sunOf = (): THREE.Vector3 => { const rad = Math.PI / 180, { bearing, elev } = PLAN.sun; return new THREE.Vector3(Math.sin(bearing * rad) * Math.cos(elev * rad), Math.sin(elev * rad), -Math.cos(bearing * rad) * Math.cos(elev * rad)); };
export function dayCells(built: Iterable<string> = [], cell = 5): DayCells {
  const drop = takenBy(built).drop, n = Math.round(CUBE / cell), at = (i: number, j: number, k: number): number => (k * n + j) * n + i;
  const sun = sunOf();
  const sunlit = new Float32Array(n * n * n), open = new Float32Array(n * n * n), air = new Uint8Array(n * n * n);
  // (column by column: only the few boxes that stand over a column are asked about each cell in it)
  const overCol = (b: Box3, x: number, z: number): boolean => x >= lo(b, 0) && x <= hi(b, 0) && z >= lo(b, 2) && z <= hi(b, 2), up = (b: Box3, y: number): boolean => y >= lo(b, 1) && y <= hi(b, 1);
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) {
    const x = -HALF + (i + 0.5) * cell, z = -HALF + (k + 0.5) * cell;
    const holes = OPENINGS.filter((o) => overCol(o.box, x, z)), kept = MASS.filter((b) => b.keep && overCol(b.box, x, z)), rooms = DISTRICTS.filter((d) => overCol(d.box, x, z)), blocks = MASS.filter((b) => !b.keep && !drop.includes(b.id) && overCol(b.box, x, z));
    for (let j = 0; j < n; j++) {
      const y = (j + 0.5) * cell, room = rooms.find((d) => up(d.box, y));
      const full = holes.some((o) => up(o.box, y)) ? false : kept.some((b) => up(b.box, y)) ? true : room ? !!room.light?.open && !room.light.open.some((b) => inside(b, x, y, z)) : blocks.some((b) => up(b.box, y));
      air[at(i, j, k)] = full ? 0 : 1;
    }
  }
  // one layer up towards the sun is this far across, in cells
  const dx = sun.x / sun.y, dz = sun.z / sun.y, read = (a: Float32Array, x: number, j: number, z: number): number => {
    if (j >= n || x < 0 || z < 0 || x > n - 1 || z > n - 1) return 1;
    const i0 = Math.floor(x), k0 = Math.floor(z), fx = x - i0, fz = z - k0, i1 = Math.min(n - 1, i0 + 1), k1 = Math.min(n - 1, k0 + 1);
    return (a[at(i0, j, k0)] * (1 - fx) + a[at(i1, j, k0)] * fx) * (1 - fz) + (a[at(i0, j, k1)] * (1 - fx) + a[at(i1, j, k1)] * fx) * fz;
  };
  for (let j = n - 1; j >= 0; j--) for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) {
    const c = at(i, j, k);
    if (!air[c]) continue;
    sunlit[c] = read(sunlit, i + dx, j + 1, k + dz);
    // open sky: straight up, and a little from the cells beside, so shade is deepest far under a roof
    open[c] = j === n - 1 ? 1 : 0.6 * read(open, i, j + 1, k) + 0.1 * (read(open, i - 1, j + 1, k) + read(open, i + 1, j + 1, k) + read(open, i, j + 1, k - 1) + read(open, i, j + 1, k + 1)) * 0.985;
  }
  const data = new Uint8Array(n * n * n * 2);
  for (let c = 0; c < n * n * n; c++) { data[c * 2] = Math.round(sunlit[c] * 255); data[c * 2 + 1] = Math.round(Math.min(1, open[c]) * 255); }
  return { n, data };
}
export function dayOf({ n, data }: DayCells, t0 = performance.now()): Day {
  const grid = new THREE.Data3DTexture(data as Uint8Array<ArrayBuffer>, n, n, n);
  grid.format = THREE.RGFormat; grid.type = THREE.UnsignedByteType; grid.minFilter = grid.magFilter = THREE.LinearFilter; grid.unpackAlignment = 1; grid.needsUpdate = true;
  return { grid, min: new THREE.Vector3(-HALF, 0, -HALF), size: new THREE.Vector3(CUBE, CUBE, CUBE), sun: sunOf(), ms: performance.now() - t0 };
}

export class Massing {
  readonly group = new THREE.Group();
  readonly counts = { draws: 0, triangles: 0, walls: 0, marks: 0 };
  readonly day: Day;
  /** what far things fade to: the page's sky near the horizon */
  readonly haze = uniform(new THREE.Color(0xc4d6e6));

  /** `cells`: the day, worked out before; without it, it is worked out here */
  constructor(o: { built?: Iterable<string>; cells?: DayCells } = {}) {
    const { walls, marks } = massing(new Set(o.built ?? [])), day = (this.day = dayOf(o.cells ?? dayCells(o.built)));
    const unit = new THREE.BoxGeometry(1, 1, 1), round = new THREE.CylinderGeometry(0.5, 0.5, 1, 20), mat = new THREE.Matrix4(), col = new THREE.Color(), one = new THREE.Vector3();
    const tint = attribute('tint', 'vec3'), p = positionWorld, n = normalWorld, far = p.sub(cameraPosition).length();
    // the day at this spot: sun where the grid says it reaches and the face looks at it, sky by how open it is above
    const cell = texture3D(day.grid, p.add(n.mul(3)).sub(uniform(day.min)).div(uniform(day.size)), float(0)), facing = max(dot(n, uniform(day.sun)), 0);
    const lightOn = vec3(1.05, 0.98, 0.86).mul(cell.r.mul(facing)).add(vec3(0.36, 0.42, 0.54).mul(cell.g.mul(n.y.mul(0.35).add(0.65)))).add(vec3(0.1, 0.09, 0.075).mul(cell.r)).add(vec3(0.1, 0.115, 0.14)) // (never black: across the canyon from a sunny terrace it has to read as a house in shade)
      // (what hangs over the open city is lit from below by the sunny deck: its underside is never a black lid)
      .add(vec3(0.4, 0.38, 0.34).mul(max(n.y.negate(), 0)).add(vec3(0.13, 0.145, 0.17)).mul(step(DECK + 1, p.y)));
    // (only the undercity is dark: over the deck nothing is so far under a roof that its windows are lit by day)
    const dim = float(1).sub(smoothstep(0.02, 0.35, cell.g.add(cell.r))).mul(float(1).sub(step(DECK + 1, p.y)));
    const fade = (c: any, reach: number, most: number): any => mix(c, this.haze, smoothstep(120, reach, far).mul(most));
    // concrete with a grid of dark windows; where it is dark, some of them are lit in the District's own light
    const wall = new THREE.MeshBasicNodeMaterial(), u = mix(p.x, p.z, step(0.5, abs(n.x))), pane0 = vec2(floor(u.div(3.2)), floor(p.y.div(3.5))), f = vec2(fract(u.div(3.2)), fract(p.y.div(3.5)));
    const chance = fract(sin(dot(pane0, vec2(12.9898, 78.233))).mul(43758.5453));
    const pane = step(0.22, f.x).mul(step(f.x, 0.78)).mul(step(0.3, f.y)).mul(step(f.y, 0.74)).mul(float(1).sub(abs(n.y)));
    // (a pale block keeps its own colour and has glass for windows: the Spire is white in the sun, never a stone block)
    const own = smoothstep(0.6, 0.75, min(tint.r, min(tint.g, tint.b)));
    const body = mix(mix(vec3(0.56, 0.54, 0.5), tint, own.mul(0.8).add(0.12)), mix(vec3(0.1, 0.12, 0.15), vec3(0.5, 0.66, 0.8), own), pane.mul(0.8)).mul(chance.mul(0.12).add(0.94));
    // (and it stands in the open sky whatever hangs over it: it is never dark enough for lit windows)
    const shown = mix(lightOn, max(lightOn, vec3(0.6, 0.64, 0.7)), own);
    wall.colorNode = fade(body.mul(shown).add(tint.mul(pane).mul(step(0.62, chance)).mul(dim).mul(0.9).mul(float(1).sub(own))), 1500, 0.6); wall.fog = false;
    const lit = new THREE.MeshBasicNodeMaterial();
    lit.colorNode = fade(tint.mul(lightOn.mul(0.75).add(dim.mul(0.8)).add(0.12)), 1800, 0.4); lit.fog = false;
    const add = (shape: THREE.BufferGeometry, material: THREE.Material, count: number, each: (i: number) => void): void => {
      if (!count) return;
      const geo = shape.clone(), tints = new Float32Array(count * 3), mesh = new THREE.InstancedMesh(geo, material, count);
      for (let i = 0; i < count; i++) { each(i); mesh.setMatrixAt(i, mat); col.toArray(tints, i * 3); }
      geo.setAttribute('tint', new THREE.InstancedBufferAttribute(tints, 3));
      mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
      this.group.add(mesh); this.counts.draws++; this.counts.triangles += count * (geo.index!.count / 3);
    };
    add(unit, wall, walls.length, (i) => {
      const w = walls[i];
      if (w.basis) mat.makeBasis(new THREE.Vector3(...w.basis[0]), new THREE.Vector3(...w.basis[1]), new THREE.Vector3(...w.basis[2])); else mat.identity();
      mat.scale(one.set(...w.size)).setPosition(...w.at); col.set(w.tint);
    });
    const boxes = marks.filter((k) => !k.drum), drums = marks.filter((k) => k.drum), turn = new THREE.Matrix4();
    add(unit, lit, boxes.length, (i) => { const k = boxes[i]; mat.makeScale(...k.size).setPosition(...k.at); col.set(k.hex); });
    add(round, lit, drums.length, (i) => {
      const k = drums[i];
      if (k.axis === 'x') turn.makeRotationZ(Math.PI / 2); else if (k.axis === 'z') turn.makeRotationX(Math.PI / 2); else turn.identity();
      // (a drum's size is across, thick, across; turned, its thickness lies along the axis named)
      mat.copy(turn).multiply(new THREE.Matrix4().makeScale(k.size[0], k.size[1], k.size[2])).setPosition(...k.at); col.set(k.hex);
    });
    this.counts.walls = walls.length; this.counts.marks = marks.length; this.group.name = 'massing';
    // (a hair low, so that no hand-built floor lies in the plane of the plain deck)
    this.group.position.y = -0.06;
  }
}
