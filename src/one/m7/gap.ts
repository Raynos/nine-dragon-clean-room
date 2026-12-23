// Where the Red Door stood: the hill it left, at dawn. The hill is the recording's own (src/fall/red-door/heap.ts), so it is the one he saw come down, and
// so is this place's frame: x to the right along the front that was, z out of the hill towards him, y 0 the street. The front wall stood at z 6.7.
//
// There is a way in under it (6.75 to 8.75 both ways), with two slabs over it (slabs.ts). It goes down for four metres and is dark there: what lies behind
// that is a place of its own (inside.ts). The hill's ground is triangles: `ground()` puts them into the game's world, once, before anybody stands on it.
import { farRoofs } from './far-lamp';
import { drawSquare, LAID, POST } from './waiting';
import { Group, Quaternion } from 'three/webgpu';
import type { BuildPlace, Game, Mark, PlaceParts } from '../../../pages/one/types';
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { type Mound, passage, type Step, steps, surface } from '../../fall/mound';
import H from '../../fall/red-door/heap.json';
import { drawHeap, heapTop } from '../../fall/red-door/heap';
import { block } from '../../kit/grey';
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import type { P3 } from '../../look/towers/clothe';
import { ACROSS, airAt, around, carried, dressed, sloping } from '../../look/terrace/city';
import { laid, painted, type Put } from '../../look/terrace/furnish';
import { BLOCK } from '../m6/ground';
import { frameUp, STANDS } from './set';
import { slabs } from './slabs';
import { broken, things } from './strewn';

/** the hill as the falls keep it, in this place's own frame (the way and the way in as in the recording) */
export const HILL: Mound = { x: 0, z: 0, turn: 180, base: 0, ...H, way: { u: -5, from: -16.6, to: -8.4, wide: 1.8 }, mouth: { u0: -8.75, u1: -6.75, v0: -8.75, v1: -6.75, deep: 4, fall: 0.7, high: 2.2 } };
/** the front wall stood here; mission 6 measures its street from it */
export const WALL = 6.7;
/** the way in: its middle, where it begins and where its roof does, and how high its floor is at z */
export const IN = { x: 7.75, half: 1, z0: 8.75, z1: 6.75, end: 4.75, floor: (z: number): number => (heapTop(7.75, 8.75) ?? 5.67) - 0.7 * (8.75 - z) } as const;
/** a floor of the house that lies level on the hill: there one can stand and talk */
export const LEDGE = { x0: 0.9, x1: 4, z0: 10, z1: 11.7, y: 4.72 } as const;

const mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + 0.05, z }, facing });
const lo = (b: Solid): V3 => [b.x - b.hx, b.y - b.hy, b.z - b.hz], hi = (b: Solid): V3 => [b.x + b.hx, b.y + b.hy, b.z + b.hz];
const lights = (all: readonly Solid[]): PlaceParts['solids'] => all.map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz }));
const DARK: Paint = { scan: 'concrete-dark', tint: [1.1, 1.05, 1], grime: 0.9 }, OLD: Paint = { scan: 'concrete-stained', tint: [0.95, 0.84, 0.72], grime: 0.8 }, BRICK: Paint = { scan: 'tile-brown', tint: [1.1, 0.72, 0.58], grime: 0.8 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.6, 0.42, 0.34], grime: 0.8 }, PAVE: Paint = { scan: 'paving-granite', grime: 0.6 }, TILE: Paint = { scan: 'tile-worn', tint: [0.8, 0.95, 0.9], grime: 0.8 };
const EARTH: Paint = { scan: 'concrete-dark', tint: [1.35, 1.16, 0.98], grime: 1 };
const WARM = [1, 0.74, 0.42] as const;

const HILLS = new WeakSet<Game>();
/** The hill's ground, once for each game. Its points lie as they are drawn (heap.ts: up to a quarter of a metre off), so that nobody's feet sink in */
export function ground(game: Game): void {
  if (HILLS.has(game)) return; HILLS.add(game); const { verts, idx } = surface(HILL); let n = 0;
  H.h.forEach((h, j) => { if (h === null) return; const i = j % H.nu, k = Math.floor(j / H.nu), x = verts[n * 3], z = verts[n * 3 + 2], hole = [x, z].every((o) => o > 6.74 && o < 8.76); if (h > 30 && !hole) verts[n * 3 + 1] += (hash2(i * 7 + 3, k * 13 + 5) - 0.5) * 0.5; n++; });
  game.fight.phys.addStatic([], { verts, idx }); game.fight.phys.step();
}

/** a box that lies aslant, as the falls give it */
const slanted = (b: Step, tone: Solid['tone'] = 'floor'): Solid => ({ x: b.x, y: b.y, z: b.z, hx: b.hx, hy: b.hy, hz: b.hz, rot: b.q, tone });
function drawSlanted(s: Shape, b: Step, paint: Paint, off = 0): void {
  const q = new Quaternion(b.q.x, b.q.y, b.q.z, b.q.w); s.at([b.x, b.y, b.z], 0, () => s.box([-b.hx - off, -b.hy, -b.hz - off], [b.hx + off, b.hy, b.hz + off], paint, { bevel: 0.02 }), q);
}

/** Next door's wall, bare since last evening: eighteen floors of other people's rooms, each with the paper and the paint of whoever lived there, and here and there a shelf with something on it */
function rooms(s: Shape, x: number, z0: number, z1: number): void {
  const PAPERS: readonly Paint[] = ([['plaster-pink', 1.15, 0.86, 0.76], ['plaster-teal', 0.8, 1.05, 0.95], ['plaster-mossy', 1.1, 1.05, 0.8], ['concrete-plain', 1.25, 1.1, 0.82], ['tile-white', 0.85, 0.95, 0.95], ['plaster-pink', 1, 0.62, 0.5], ['plaster-teal', 0.62, 0.8, 1.05]] as const).map(([scan, a, b, c]) => ({ scan, tint: [a, b, c], grime: 0.6 }));
  const deep = (z1 - z0) / 5; for (let f = 0; f < 18; f++) for (let i = 0; i < 5; i++) {
    const y = f * BLOCK.floor, a = z0 + i * deep, d = hash2(f * 5 + i, 71), p = PAPERS[Math.floor(d * 7)]; s.box([x - 0.05, y + 0.1, a + 0.07], [x, y + BLOCK.floor - 0.08, a + deep - 0.07], p);
    // (the floor that was there: its broken edge stands out of the wall)
    for (let k = 0; k < 5; k++) { const out = 0.1 + 0.45 * hash2(f * 31 + i * 5 + k, 3) ** 2; s.box([x - out, y - 0.12, a + (k * deep) / 5], [x, y + 0.1, a + ((k + 1) * deep) / 5], k % 2 ? OLD : DARK); }
    const c = a + deep * (0.3 + 0.4 * hash2(f, i + 9)); if (d < 0.22) { s.box([x - 0.26, y + 1.3, c - 0.4], [x, y + 1.34, c + 0.4], { scan: 'wood-planks', tint: [0.8, 0.6, 0.45] }); s.tube([[x - 0.13, y + 1.34, c], [x - 0.13, y + 1.52, c]], 0.09, { scan: 'metal-sheet', tint: [0.9, 0.85, 0.75] }, 10, true); }
    else if (d < 0.42) { s.box([x - 0.07, y + 1.35, c - 0.18], [x - 0.05, y + 1.85, c + 0.18], { scan: 'plain', tint: [0.75, 0.7, 0.6] }); s.box([x - 0.075, y + 1.6, c - 0.16], [x - 0.07, y + 1.83, c + 0.16], { scan: 'plain', tint: [0.6, 0.08, 0.05] }); }
    else if (d > 0.86) s.tube([[x - 0.06, y + 0.1, c], [x - 0.06, y + 2.6, c]], 0.035, IRON, 6);
  }
}

/** what they carried out, along the parapet */
const SAVED: readonly Put[] = ([
  ['sofa', [-10.6, 0, 20.1], 176], ['house-chest', [-8.8, 0, 20.3], 190], ['bird-cages', [-12.6, 0, 20.4], 170], ['quilt', [-9.6, 0, 18.9], 25], ['rice-cooker', [-8.1, 0, 19.4], 210], ['camp-bed', [9.9, 0, 20.1], 3], ['cabinet', [14.6, 0, 20.4], 165], ['radio', [14.95, 1.07, 20.4], 170], ['house-chest', [11, 0, 18.4], 60], ['wardrobe', [12.6, 0, 20.7], 184], ['fan', [13.6, 0, 20.1], 200],
  // (the lanterns they dug by, all night)
  ['paper-lamp', [1.6, 0, 11.6], 30, 1.2], ['paper-lamp', [-3.4, 0, 11.9], 75, 1.2],
] as const).map(([name, [x, y, z], turn, size]): Put => [name, [x, y, z + WALL], turn, size]);

const hill = (night: boolean): BuildPlace => async () => {
  const s = new Shape(), city = new Shape(), up = steps(HILL), into = passage(HILL), all: [Solid, Paint][] = [];
  all.push([block(-26, 26, -2, 0, -14 + WALL, 22 + WALL, 'floor'), PAVE], [block(-26, 26, 0, 1.1, 21.6 + WALL, 22 + WALL), OLD], [block(-32, -16, 0, 41, -16 + WALL, 2 + WALL), { ...OLD, tint: [0.8, 0.86, 0.84] }], [block(16, 34, 0, 57, -17 + WALL, 1 + WALL), { scan: 'concrete-boards', tint: [1.05, 0.88, 0.76], grime: 0.7 }], [block(-40, 40, 0, 13, -24 + WALL, -17 + WALL), { scan: 'rock-dark', tint: [1.6, 1.6, 1.7], grime: 0.6 }]);
  for (const [b, p] of all) s.box(lo(b), hi(b), p);
  // (one ground for all of it: with the two paints of the falls it lay there like a chessboard)
  drawHeap(s, { dark: EARTH, old: EARTH, brick: BRICK, iron: IRON }, 160, true); broken(s); rooms(s, 16, -10, 7.6);
  // the way up: they have laid treads, and the lowest are worn already; the way in, whose end nobody sees
  up.forEach((b, i) => drawSlanted(s, b, i % 4 === 1 ? { scan: 'wood-planks', tint: [0.8, 0.62, 0.46], grime: 0.7 } : OLD, 0.03)); into.forEach((b, i) => drawSlanted(s, b, i === into.length - 1 ? { scan: 'plain', tint: [0.004, 0.004, 0.005] } : i < 2 ? DARK : i % 3 ? OLD : BRICK));
  // the floor of somebody's kitchen, tiles and all, level on the hill
  const { x0, x1, z0, z1, y } = LEDGE, ledge = block(x0, x1, y - 0.24, y, z0, z1, 'floor'); s.box(lo(ledge), hi(ledge), OLD, { top: TILE, bevel: 0.03 }); for (const x of [x0 + 0.3, x1 - 0.3]) s.box([x - 0.14, 2.6, z1 - 0.5], [x + 0.14, y - 0.24, z1 - 0.2], BRICK);
  // the lamps of the night, still on (none between x -1 and 5: the lens goes along there with him to the red door, and upright a post fills the picture)
  for (const x of [-9, 6.4, 12.5]) { const z = 20.5 + WALL; s.box([x - 0.05, 0, z - 0.05], [x + 0.05, 3.4, z + 0.05], IRON); s.box([x - 0.14, 3.3, z - 0.2], [x + 0.14, 3.55, z + 0.1], { scan: 'plain', tint: [1, 0.75, 0.45], glow: 0.7 }); s.lamp({ at: [x, 3.2, z - 0.1], colour: WARM, power: 10, reach: 9, kind: 'lamp' }); }
  // the lights they dug by: two lanterns at the foot, and two lamps on poles up on the hill
  for (const [x, z] of [[1.6, 18.3], [-3.4, 18.6]] as const) s.lamp({ at: [x, 0.55, z], colour: WARM, power: 9, reach: 6, kind: 'lamp' });
  for (const [x, z, to] of [[-2.6, 12.6, 1], [10.6, 10.6, -1]] as const) { const y0 = heapTop(x, z) ?? 3; for (const a of [0, 2.1, 4.2]) s.tube([[x + 0.4 * Math.cos(a), y0 - 0.1, z + 0.4 * Math.sin(a)], [x, y0 + 1, z]], 0.02, IRON, 5); s.tube([[x, y0 + 0.9, z], [x, y0 + 2.3, z]], 0.024, IRON, 6); s.box([x - 0.2, y0 + 2.2, z - 0.1], [x + 0.2, y0 + 2.45, z + 0.1], IRON, { bevel: 0.02 }); s.box([x + to * 0.02 - 0.16, y0 + 2.17, z - 0.08], [x + to * 0.02 + 0.16, y0 + 2.2, z + 0.08], { scan: 'plain', tint: [1, 0.78, 0.45], glow: 1 }); s.lamp({ at: [x + to * 0.3, y0 + 1.95, z + 0.2], colour: WARM, power: 26, reach: 9, kind: 'lamp' }); }
  s.lamp({ at: [IN.x, IN.floor(7.4) + 1.7, 7.4], colour: [1, 0.86, 0.66], power: 5, reach: 5, kind: 'lamp' });
  drawSquare(s, IRON);
  const held = carried(BLOCK.down + 1.5), round = new Group(), clock = night ? 21.2 : 5.3, seen = [-10, -4, 0, 5, 10]; city.at([0, 0, WALL - BLOCK.front], 0, () => around(city, -BLOCK.down, painted() ? sloping(held) : held));
  if (painted()) {
    const a = airAt(clock, 0.16, 0.5, SUN), old = dressed(seen.map((x): P3 => [x, 1.7, 15 + BLOCK.front]), a, -BLOCK.down, held, { y: 0, x: 26, z0: BLOCK.front - 14, z1: BLOCK.front + 22 }), far = dressed(seen.map((x): P3 => [x, 1.7, 15]), a, 0, [...ACROSS]); old.position.z = WALL - BLOCK.front; far.position.z = WALL; round.add(old, far);
  } else around(city, 0, [...ACROSS]);
  // what stops the light: the hill in squares of two metres, each a little under the lowest of its corners, for its triangles are too fine for that. (By the height of its middle alone, its two sides lay inside, where no morning sun reached them)
  const stairs = Array.from({ length: 13 * 14 }, (_, n): Solid | null => { const x = -13 + 2 * (n % 13), z = 16 - 2 * Math.floor(n / 13), h = Math.min(...[0, 1, 2].flatMap((a) => [0, 1, 2].map((b) => heapTop(x + a, z - b) ?? 0))) - 0.4; return h < 0.3 || (x + 2 > IN.x - 1.2 && x < IN.x + 1.2 && z > IN.end - 0.5 && z - 2 < IN.z0 + 0.5) ? null : block(x, x + 2, -1, h, z - 2, z); }).filter((b) => b !== null);
  const mid = (z0 + z1) / 2;
  return {
    look: { shapes: { gap: s, city }, movers: [...slabs.movers(), ...(night ? frameUp(s) : [])] }, things: [...await laid(SAVED), ...await laid(LAID), ...await things(), round, ...(night && painted() ? [farRoofs()] : [])], ground: { solids: [...all.map(([b]) => b), POST, ...(night ? STANDS : []), ledge, ...up.map((b) => slanted(b)), ...into.map((b, i) => slanted(b, i < 1 ? 'floor' : 'wall'))] }, solids: lights([...all.map(([b]) => b), ...stairs]), lamps: s.lamps, lights: { clock, open: 5, bearing: SUN },
    marks: {
      start: mark(-4.6, 0, 14.6 + WALL, Math.PI - 0.5), fong: mark(2.1, y, mid - 0.1, 0.35), yun: mark(3.3, y, mid - 0.35, 0.1), talk: mark(2.9, y, z1 - 0.35, Math.PI), mouth: mark(IN.x, heapTop(IN.x, 10) ?? 4.7, 10, Math.PI),
      slab: mark(6.05, heapTop(6.05, 8.2) ?? 6.1, 8.2, Math.PI / 2), foot: mark(5, 0, 17.6, Math.PI), top: mark(0, heapTop(0, -2) ?? 9.6, -2, 0), screen: mark(-13, 0, 24, Math.PI / 2), line: mark(-2, 0, 21, 0), out: mark(IN.x - 1.8, heapTop(5.9, 10.2) ?? 4.6, 10.2, 0), 'kang-door': mark(0, 0, 23.6, Math.PI), evening: mark(2.6, 0, 25.4, Math.PI + 0.55), table: mark(0, 0, 20.6, Math.PI), fei: mark(-5.5, 0, 24, 0.9),
    }, box: { min: { x: -14, y: -0.5, z: 16.5 }, max: { x: 14, y: 2, z: 28 } },
  };
};
/** the sun of that morning: low, and from the side (degrees of the compass). The hour is so early that the lamps of the night still burn */
const SUN = 128;
/** the hill at dawn; and the same evening, with the door in its frame before it */
export const gap = hill(false), evening = hill(true);
