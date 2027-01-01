// Red Door's terrace for whoever has finished mission 6: the theatre is gone, and the heap it left lies in its place, the same one he saw come down
// (src/fall/red-door/heap.ts). They have been digging since. Along the rail they cleared the way through and hold the heap back with boards; at the south
// end treads lead up it. Two work lamps, lanterns, dust that still rises, and people who search (`searchers`).
//
// The heap's frame: x to the right along the wall that was, z out from it to the rail, y 0 the paving. x = s - 11, z = q + 7.01 (where.ts).
// He walks on the very triangles that are drawn: `begin` puts them into the game's world and takes them out again.
import { Euler, Quaternion } from 'three/webgpu';
import type { Extra, Game, Mark } from '../../../pages/one/types';
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { type Mound, steps } from '../../fall/mound';
import { drawHeap, heapTop as whole, sloped } from '../../fall/red-door/heap';
import H from '../../fall/red-door/heap.json';
import type { Block } from '../../look/kit/block';
import { bakeNoise } from '../../look/noise';
import { type Lamp, type Paint, Shape, type V3 } from '../../look/parts/shape';
import { type Steam, steamMesh } from '../../look/parts/steam';
import { ALONG, spot } from '../../look/street/where';
import type { People } from '../../zone/people';

const WET = 0.6, DARK: Paint = { scan: 'concrete-dark', tint: [1.1, 1.05, 1], grime: 0.9, wet: WET }, OLD: Paint = { scan: 'concrete-stained', tint: [0.95, 0.84, 0.72], grime: 0.8, wet: WET }, BRICK: Paint = { scan: 'tile-brown', tint: [1.1, 0.72, 0.58], grime: 0.8, wet: WET }, IRON: Paint = { scan: 'metal-flaking', tint: [0.6, 0.42, 0.34], grime: 0.8, wet: WET };
const WOOD: Paint = { scan: 'wood-planks', tint: [0.8, 0.62, 0.46], grime: 0.7, wet: 0.4 }, TIN: Paint = { scan: 'metal-sheet', tint: [0.42, 0.12, 0.09], wet: 0.8, grime: 0.8 }, RED: Paint = { scan: 'wood-planks', tint: [1.5, 0.09, 0.06], wet: 0.4, grime: 0.4 }, LIT: Paint = { scan: 'plain', tint: [1, 0.86, 0.62], glow: 1 }, SHEET: Paint = { scan: 'plaster-mossy', tint: [0.36, 0.42, 0.34], wet: 0.35, grime: 0.8 };
const PAPERS: readonly Paint[] = ([['plaster-pink', 1.15, 0.86, 0.76], ['plaster-teal', 0.8, 1.05, 0.95], ['plaster-mossy', 1.1, 1.05, 0.8], ['concrete-plain', 1.25, 1.1, 0.82], ['tile-white', 0.85, 0.95, 0.95], ['plaster-pink', 1, 0.62, 0.5], ['plaster-teal', 0.62, 0.8, 1.05]] as const).map(([scan, a, b, c]) => ({ scan, tint: [a, b, c], grime: 0.6 }));

/** Leave the old playbill stands and a turning lane between the
 *  shoring and rail. Before the deeper cut, two gaps in this strip
 *  sent the route to the theatre back through the mask yard. */
const CUTS = [{ x0: 5.75, x1: 11.75, z: 12.8 }, { x0: -2.25, x1: 5.75, z: 11.4 }, { x0: -10.25, x1: -2.25, z: 10.15 }, { x0: -26, x1: -10.25, z: 9.75 }] as const;
const till = (x: number): number => CUTS.find((c) => x > c.x0 && x < c.x1)?.z ?? Infinity;
/** The way they cleared to the lane, which has no other way out: from the rail along the next house's slanting wall (from x -19.05, z 4.57 to x -16, z -9.39), and the
 *  lane itself, that begins behind the theatre and runs off to the north. How far a place is from it (m), below 0 in it */
const LANE_WAY = 2.9, wallAt = (z: number): number => -19.05 + (Math.min(4.57, Math.max(-9.39, z)) - 4.57) * (-3.05 / 13.96);
const room = (x: number, z: number): number => { const side = x - wallAt(z) - LANE_WAY, back = z - (-8.2 + (x + 10.2) * 0.2045), from = x + 9.5; return Math.min(side, from < 0 || back < 0 ? Math.max(from, back) : Math.hypot(from, back)); };
const heapTop = (x: number, z: number): number | null => { const h = whole(x, z), free = room(x, z); return h === null || free < 0 ? null : Math.min(h, sloped(free)); };
/** the treads up it, and the places where boards lie level: on the slope, on the top, and behind that */
const TREADS = { x: 13.5, from: 16, to: 0, wide: 1.5 } as const, BOARDS = [{ x: 9, z: 9.8, y: 5.35, wide: 2.6, deep: 1.7 }, { x: 3, z: -2.5, y: 10.05, wide: 3.2, deep: 2.2 }, /* whoever digs up there has his own: the lens goes round the middle one, 4 m behind the hero */ { x: -0.9, z: -5.6, y: 9.7, wide: 1.7, deep: 1.4 }] as const;
// The warning lamps follow the shoring. Left on the old line they
// stood in the middle of the newly cleared path.
const LANTERNS = [[8.3, CUTS[0].z + .38], [2.25, CUTS[1].z + .38], [-6.4, CUTS[2].z + .38], [12.4, 10.6], [12.4, 4.6], [-15, 10.1], [-16.9, 6.2], [-15.6, -0.4], [-14.2, -6.8]] as const;

const spotOf = (x: number, z: number): { x: number; z: number } => { const [a, , b] = spot(x + 11, z - 7.01); return { x: a, z: b }; };
/** the heap in the city's own metres */
const HILL: Mound = { ...spotOf(0, 0), turn: 132.8125, base: ALONG.foot, ...H, way: { u: -TREADS.x, from: -TREADS.from, to: -TREADS.to, wide: TREADS.wide } };
const TURN = (ALONG.turn * Math.PI) / 180, ROT = { x: 0, y: Math.sin(TURN / 2), z: 0, w: Math.cos(TURN / 2) };
const city = (x: number, y: number, z: number): V3 => [spotOf(x, z).x, ALONG.foot + y, spotOf(x, z).z], vec = (x: number, y: number, z: number): { x: number; y: number; z: number } => { const [a, b, c] = city(x, y, z); return { x: a, y: b, z: c }; };
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone']): Solid => ({ ...vec((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: ROT, tone });
/** looking out to the rail, up the heap, and to the north */
const OUT = Math.atan2(ALONG.out[0], ALONG.out[1]), IN = OUT + Math.PI, NORTH = Math.atan2(ALONG.u[0], ALONG.u[1]) + Math.PI;

/** for the card: at the treads' foot, and on the boards at the top */
export const spots: Readonly<Record<'heap-foot' | 'heap-top', Mark>> = { 'heap-foot': { at: vec(TREADS.x, 0.05, 16.4), facing: IN }, 'heap-top': { at: vec(BOARDS[1].x, BOARDS[1].y + 0.05, BOARDS[1].z), facing: OUT } };

const top = BOARDS[1].y, low = BOARDS[0].y;
/** who searches, and who waits. They stand where it is level: on the boards, the cleared way and the paving */
export const searchers: People = {
  // (kept free for mission 7: x 16.5, z 14.2; a line of people from x 14 to 19.5 at z 18; a screen at x 19.6, z 15.5)
  stands: [
    // (nobody and no lamp within 4.5 m of the top's middle: they hid him from the lens)
    { id: 'digs-top', at: vec(BOARDS[2].x, BOARDS[2].y, BOARDS[2].z), facing: NORTH + Math.PI, does: 'sack', voice: 'porter', dry: true },
    { id: 'calls-top', at: vec(12.2, 0, 17.3), facing: IN + 0.5, does: 'point', voice: 'shop', dry: true },
    { id: 'digs-low', at: vec(8.4, low, 9.5), facing: IN, does: 'crate', voice: 'tiles', dry: true },
    { id: 'listens', at: vec(9.7, low, 10), facing: NORTH + 0.4, does: 'listen', voice: 'bun', dry: true },
    { id: 'foreman', at: vec(15.4, 0, 16.2), facing: IN - 0.5, does: 'point', voice: 'porter', dry: true },
    { id: 'waits', at: vec(18.1, 0, 13.4), facing: NORTH + 0.5, does: 'fold', voice: 'granny' },
    { id: 'waits-too', at: vec(18.85, 0, 12.75), facing: NORTH + 0.3, does: 'behind', voice: 'bun' },
  ],
  rounds: [
    { id: 'carries', along: [vec(12.6, 0, 16.2), vec(6, 0, 15.8), vec(1, 0, 14.1), vec(-6, 0, 12.6), vec(-13, 0, 11)], carries: 'sack', voice: 'porter', pace: 1, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 7 }], dry: true },
    { id: 'brings', along: [vec(16.3, 0, 15), vec(13.4, 0, 16.6), vec(8, 0, 15.9)], carries: 'crate', voice: 'skewer', pace: 0.9, stops: [{ at: 0, secs: 10 }, { at: 2, secs: 6, does: 'hip' }], dry: true },
  ],
};

/** Next door's wall, bare since that evening, floor over floor of other people's rooms, each with its own paper. As mission 7 shows it (src/one/m7/gap.ts) */
function rooms(s: Shape, x: number, z0: number, z1: number, floors: number): void {
  const deep = (z1 - z0) / 3; for (let f = 0; f < floors; f++) for (let i = 0; i < 3; i++) {
    const y = 0.7 + f * 2.74, a = z0 + i * deep, d = hash2(f * 5 + i, 71); s.box([x - 0.06, y + 0.1, a + 0.07], [x, y + 2.66, a + deep - 0.07], PAPERS[Math.floor(d * 7)]!);
    for (let k = 0; k < 4; k++) { const out = 0.12 + 0.5 * hash2(f * 31 + i * 5 + k, 3) ** 2; s.box([x - out, y - 0.12, a + (k * deep) / 4], [x, y + 0.1, a + ((k + 1) * deep) / 4], k % 2 ? OLD : DARK); }
    const c = a + deep * (0.3 + 0.4 * hash2(f, i + 9)); if (d < 0.22) s.box([x - 0.26, y + 1.3, c - 0.4], [x, y + 1.34, c + 0.4], WOOD); else if (d > 0.8) s.tube([[x - 0.09, y + 0.1, c], [x - 0.09, y + 2.6, c]], 0.035, IRON, 6);
  }
}

/** a lamp to dig by: two heads on a post, turned to where they dig; `aim`: the middle of its light */
function workLamp(s: Shape, x: number, y: number, z: number, turn: number, aim: V3): void {
  s.at([x, y, z], turn, () => {
    for (const [a, b] of [[-0.4, 0.3], [0.4, 0.3], [0, -0.45]] as const) s.tube([[a, 0, b], [0, 1.1, 0]], 0.02, IRON, 6, true); s.tube([[0, 1, 0], [0, 2.5, 0]], 0.026, IRON, 6, true);
    for (const a of [-0.24, 0.24]) { s.box([a - 0.17, 2.4, -0.12], [a + 0.17, 2.64, 0.08], IRON, { bevel: 0.02 }); s.box([a - 0.14, 2.43, -0.135], [a + 0.14, 2.61, -0.118], LIT); }
  });
  s.lamp({ at: aim, colour: [1, 0.88, 0.68], power: 70, reach: 16, kind: 'lamp' });
}

/** a sheet over what they found, with bricks on its corners */
function sheet(s: Shape, x: number, z: number, w: number, d: number, yaw: number, high: number): void {
  s.at([x, Math.max(0, heapTop(x, z) ?? 0), z], yaw, () => {
    // (rounded over what lies under it, with long folds down to its edge: small faces and even heights, or it looks like folded paper)
    const n = 18, at = (i: number, k: number): V3 => { const u = (i / n) * 2 - 1, v = (k / n) * 2 - 1, r = Math.min(1, Math.hypot(u, v * 0.92)), lump = Math.cos((r * Math.PI) / 2) ** 0.8, fold = Math.sin(Math.atan2(v, u) * 7 + x) * 0.05 * r * (1 - r * 0.6); return [(u * w) / 2, 0.014 + Math.max(0, high * (lump * (0.86 + 0.14 * Math.sin(u * 4.1 + z)) + fold)), (v * d) / 2]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) s.quad(at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k), SHEET);
    for (const [a, b] of [[-1, 1], [1, 1], [1, -1]] as const) s.box([(a * w) / 2 - 0.1, 0.01, (b * d) / 2 - 0.06], [(a * w) / 2 + 0.1, 0.08, (b * d) / 2 + 0.06], BRICK, { bevel: 0.01 });
  });
}

/** The light they dig by, and lanterns along the cleared way and on the treads. By itself, because the dust wants to know them where nothing of the heap is drawn (the page: that is done in a worker) */
function lights(s: Shape): void {
  workLamp(s, 11.9, 0, 16.2, 150, [9.4, 6.9, 12.4]); workLamp(s, BOARDS[2].x - 0.6, BOARDS[2].y, BOARDS[2].z - 0.45, 238, [2, top + 2.6, -4]); s.lamp({ at: [-9, 7.6, 9], colour: [1, 0.72, 0.46], power: 34, reach: 13, kind: 'lamp' });
  for (const [x, z] of LANTERNS) {
    const h = z > till(x) || room(x, z) < 0 ? 0 : heapTop(x, z) ?? 0, y = h < 0.2 ? 0 : h + 0.12;
    s.tube([[x, y, z], [x, y + 0.3, z]], 0.09, LIT, 8, true); s.tube([[x, y + 0.3, z], [x, y + 0.36, z]], 0.11, IRON, 8, true); s.lamp({ at: [x, y + 0.75, z], colour: [1, 0.6, 0.3], power: 13, reach: 6, kind: 'lamp' });
  }
}

// Make a collider only where the working face actually has a board.
// Keep its front at the outer edge of the posts. The cut through the
// heap, the rail-side route and the gap into the lane must agree.
function* shoring() {
  for (const [n, c] of CUTS.entries()) {
    const x0 = Math.max(c.x0, wallAt(9.75) + LANE_WAY), count = Math.round((c.x1 - x0) / 1.35), wide = (c.x1 - x0) / count;
    for (let i = 0; i < count; i++) {
      const a = x0 + i * wide, h = Math.min(...[a + 0.05, a + wide / 2, a + wide - 0.05].map((x) => heapTop(x, c.z - 0.05) ?? 0)) + 0.15, z = c.z + 0.05, d = hash2(i, n + 5); if (h < 0.5) continue;
      yield { i, a, h, wide, z, d };
    }
  }
}

function heap(s: Shape): void {
  drawHeap(s, { dark: DARK, old: OLD, brick: BRICK, iron: IRON }, 420, false, till, room);
  // the boards that hold it back along the way: posts, planks with gaps, here and there somebody's door or a sheet of tin
  for (const { i, a, h, wide, z, d } of shoring()) {
    s.box([a - 0.06, -0.02, z], [a + 0.06, h + 0.25, z + 0.12], WOOD, { bevel: 0.01 });
    if (d < 0.22) s.box([a + 0.12, 0, z - 0.02], [a + wide - 0.1, Math.min(2.1, h + 0.1), z + 0.04], PAPERS[Math.floor(d * 30)]!, { bevel: 0.01 });
    else if (d < 0.42) s.box([a, 0.04, z - 0.03], [a + wide, h, z], TIN);
    else for (let y = 0.05, k = 0; y < h - 0.1; y += 0.3, k++) s.box([a - 0.04, y, z - 0.03], [a + wide + 0.04, y + 0.2 + 0.07 * hash2(k, i), z + 0.015 * (k % 2)], WOOD, { shift: i * 7 + k });
  }
  // along the way to the lane: posts and planks on a slanting line, with lanterns for whoever goes home there
  for (let i = 0; i < 9; i++) {
    const z0 = 9.6 - i * 2, z1 = z0 - 2, x0 = wallAt(z0) + 2.35, x1 = wallAt(z1) + 2.35, long = Math.hypot(x1 - x0, z1 - z0), yaw = (Math.atan2(z0 - z1, x1 - x0) * 180) / Math.PI;
    s.at([x0, 0, z0], yaw, () => { s.box([-0.06, -0.02, 0], [0.06, 1.5 + 0.2 * hash2(i, 81), 0.12], WOOD, { bevel: 0.01 }); if (hash2(i, 82) < 0.25) s.box([0, 0.04, -0.03], [long, 1.3, 0], TIN); else for (let y = 0.05, k = 0; y < 1.25; y += 0.3, k++) s.box([-0.04, y, -0.03], [long + 0.04, y + 0.2 + 0.07 * hash2(k, i + 40), 0.015 * (k % 2)], WOOD, { shift: i * 5 + k }); });
  }
  // boards that lie level, on trestles
  for (const { x, y, z, wide, deep } of BOARDS) {
    for (let k = 0; k < 7; k++) s.box([x - wide / 2 + (k * wide) / 7 + 0.01, y - 0.06, z - deep / 2 - 0.1 * hash2(k, 4)], [x - wide / 2 + ((k + 1) * wide) / 7 - 0.01, y, z + deep / 2 + 0.1 * hash2(k, 5)], WOOD, { shift: k });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const px = x + a * (wide / 2 - 0.2), pz = z + b * (deep / 2 - 0.2); s.box([px - 0.05, y - 1.6, pz - 0.05], [px + 0.05, y - 0.06, pz + 0.05], WOOD); }
  }
  // posts and beams that stick out of it, with their iron
  for (const [x, z, yaw, tip, long] of [[-3.1, 9.4, 30, 0.75, 2.6], [5.2, 11.6, -50, 1, 2.2], [0.6, 5.2, 10, 0.55, 3], [-8.4, 6, 70, 0.8, 3.2], [7.6, 1.5, -20, 0.5, 3], [-5.8, -2.5, 140, 0.7, 2.8], [10.6, 5.4, 80, 1.15, 2], [-11.4, 1.4, 20, 0.6, 2.6]] as const) s.at([x, heapTop(x, z) ?? 0, z], yaw, () => {
    s.box([-0.2, -long, -0.2], [0.2, long * 0.5, 0.2], OLD, { bevel: 0.03 });
    for (const [a, b] of [[-0.12, -0.12], [0.12, -0.1], [0.1, 0.13]] as const) s.tube([[a, long * 0.5 - 0.05, b], [a * 1.4, long * 0.5 + 0.35, b * 1.2], [a * 3.2, long * 0.5 + 0.6, b * 2.6]], 0.012, IRON, 5, true);
  }, new Quaternion().setFromEuler(new Euler(tip, 0, 0.25)));
  // what one knows it by: half the canopy with its dead bulbs, and a board of the front, its paint and no name on it
  s.at([-1.5, (heapTop(-1.5, 8.6) ?? 0) + 0.42, 8.6], -18, () => {
    s.box([-1.9, -0.09, -1.2], [1.9, 0.09, 1.2], TIN, { bevel: 0.02 }); s.box([-1.96, -0.2, 1.14], [1.96, 0.3, 1.28], RED, { bevel: 0.02 });
    for (let i = 0; i < 14; i++) if (i % 5 !== 3) s.box([-1.8 + i * 0.27 - 0.026, -0.14, 1.28], [-1.8 + i * 0.27 + 0.026, -0.09, 1.33], { scan: 'plain', tint: [0.3, 0.27, 0.22], wet: 0.8 }, { bevel: 0.01 });
  }, new Quaternion().setFromEuler(new Euler(0.72, 0, 0.2)));
  s.at([-7.6, (heapTop(-7.6, 9.6) ?? 0) + 0.3, 9.6], 35, () => s.box([-1.5, -0.47, -0.05], [1.5, 0.47, 0.05], RED, { bevel: 0.02 }), new Quaternion().setFromEuler(new Euler(-0.75, 0, 0.3)));
  sheet(s, 18.2, 12.5, 1.7, 1.1, 8, 0.42); sheet(s, 20, 13, 1.5, 1.2, -12, 0.5);
  rooms(s, 15.98, -0.4, 6.6, 18);
  lights(s);
}

/** the heap's triangles in the city's metres, as they are drawn, every corner once */
export function ground(): { verts: Float32Array; idx: Uint32Array } {
  const s = new Shape(), p: Paint = { scan: 'plain' }, verts: number[] = [], idx: number[] = [], seen = new Map<string, number>();
  s.at(city(0, 0, 0), ALONG.turn, () => drawHeap(s, { dark: p, old: p, brick: p, iron: p }, 0, false, till, room));
  const n = (v: V3): number => { const k = v.map((a) => Math.round(a * 500)).join(); let i = seen.get(k); if (i === undefined) { i = verts.length / 3; seen.set(k, i); verts.push(...v); } return i; };
  s.each((a, b, c) => { const i = n(a), j = n(b), k = n(c); if (i !== j && j !== k && k !== i) idx.push(i, j, k); }); return { verts: Float32Array.from(verts), idx: Uint32Array.from(idx) };
}

/** the inside of the heap in steps of a metre, half a metre under its skin: it stops light and lens; his feet are on the triangles */
const inside = (): Solid[] => Array.from({ length: 24 }, (_, i) => 15 - i).flatMap((z) => CUTS.flatMap(({ x0: a, x1: b }) => {
  const h = Math.min(...[a + 0.3, (a + b) / 2, b - 0.3].flatMap((x) => [heapTop(x, z - 0.95) ?? 0, heapTop(x, z - 0.05) ?? 0])) - 0.5; return h > 0.3 && z <= till((a + b) / 2) ? [box(a, b, 0, h, z - 1, z, 'wall')] : [];
}));

let noise: ReturnType<typeof bakeNoise> | undefined;
/** where it still smokes: from its cracks, slowly, in the light of the lamps beside it */
const DUST: readonly Steam[] = Array.from({ length: 16 }, (_, i): Steam => { const x = -11 + 22 * hash2(i, 61), z = -5 + 15 * hash2(i, 62); return { at: city(x, (heapTop(x, z) ?? 0) + 0.1, z), high: 3.5 + 4 * hash2(i, 63), wide: 1.5 + 1.3 * hash2(i, 64), thick: 0.2 + 0.18 * hash2(i, 65) }; });

/** where the heap's lamps hang, in the city's metres, without drawing it */
export const lamps = (): readonly Lamp[] => { const s = new Shape(); s.at(city(0, 0, 0), ALONG.turn, () => lights(s)); return s.lamps; };

export const fallen = (): { draw(b: Block): void; solids: Solid[]; begin(game: Game): Extra } => {
  const treads = steps(HILL);
  return {
    draw(b) {
      const s = b.walls; s.at(city(0, 0, 0), ALONG.turn, () => heap(s));
      treads.forEach((t, i) => { s.at([t.x, t.y, t.z], 0, () => s.box([-t.hx, -t.hy, -t.hz], [t.hx, t.hy, t.hz], i % 4 === 1 ? OLD : WOOD, { bevel: 0.015, shift: i }), new Quaternion(t.q.x, t.q.y, t.q.z, t.q.w)); });
    },
    solids: [...treads.map(({ q, ...t }): Solid => ({ ...t, rot: q, tone: 'floor' })), ...BOARDS.map(({ x, y, z, wide, deep }) => box(x - wide / 2, x + wide / 2, y - 0.12, y, z - deep / 2, z + deep / 2, 'floor')), ...inside(),
      ...Array.from(shoring(), ({ a, h, wide, z, d }) => box(a, a + wide, 0, d < .22 ? Math.min(2.1, h + .1) : h, z - .03, z + .12, 'wall')),
      // (the theatre's raft was the floor of the way to the lane too, and it is gone with the theatre)
      box(-20, 12, -0.5, 0, -12.6, 9.6, 'floor')],
    begin(game) {
      const { phys } = game.fight, body = phys.addStatic([], ground()), { mesh, time } = steamMesh(DUST, lamps(), (noise ??= bakeNoise())); game.scene.add(mesh);
      return { draw(dt) { time.value += dt * 0.6; }, stop() { phys.world.removeRigidBody(body); game.scene.remove(mesh); mesh.geometry.dispose(); (mesh.material as { dispose(): void }).dispose(); } };
    },
  };
};
