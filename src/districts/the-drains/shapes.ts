// What is drawn and solid of the Drains, for the shapes' worker: the rooms (src/dungeons/drains/look.ts, in metres of their own, turned into the rock here), and in the street the floor round the hole,
// the open hatch and a rail round it.
import type { Solid } from '../../core/place';
import { build } from '../../dungeons/drains/look';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { city, turnOf } from '../black-streets/where';
import { BAY, DRAINS, HOLE, TURN, turned } from './where';

const IRON: Paint = { scan: 'metal-flaking', tint: [0.62, 0.5, 0.42], wet: 0.8, grime: 0.7 }, STONE: Paint = { scan: 'paving-granite', tint: [0.6, 0.62, 0.68], wet: 0.95, grime: 0.6 }, T = turnOf(BAY), RAIL = 1;
/** the slab round the hole, in the arch's frame: x from, to, z from, to */
const SLAB = [[1.95, HOLE.x - HOLE.half, -4.2, 1.05], [HOLE.x + HOLE.half, 6.05, -4.2, 1.05], [HOLE.x - HOLE.half, HOLE.x + HOLE.half, HOLE.z1, 1.05], [HOLE.x - HOLE.half, HOLE.x + HOLE.half, -4.2, HOLE.z0]] as const;
/** the rail: along both sides and the back of the hole */
const x0 = HOLE.x - HOLE.half - 0.06, x1 = HOLE.x + HOLE.half + 0.06, RAILS = [[x0, HOLE.z1 - 0.2, x0, HOLE.z0], [x0, HOLE.z0 - 0.04, x1, HOLE.z0 - 0.04], [x1, HOLE.z0, x1, HOLE.z1 - 0.2]] as const;
const boxed = (tone: Solid['tone'], a: number, b: number, y0: number, y1: number, c: number, d: number): Solid => { const [x, y, z] = city(BAY, (a + b) / 2, (c + d) / 2, (y0 + y1) / 2), t = T * Math.PI / 360; return { tone, x, y, z, hx: Math.abs(b - a) / 2, hy: (y1 - y0) / 2, hz: Math.abs(d - c) / 2, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
export const ground = (): Solid[] => [
  ...build().ground.solids.map(turned), ...SLAB.slice(0, 3).map(([a, b, c, d]) => boxed('floor', a, b, -0.3, 0, c, d)),
  /* (behind the hole slab, rail and the top of the stair's roof are one, a metre deep: whoever came down caught an edge over his head there, and hung) */ boxed('wall', HOLE.x - HOLE.half, HOLE.x + HOLE.half, -0.06, RAIL + 0.05, -5, HOLE.z0),
  ...RAILS.filter((_, i) => i !== 1).map(([a, c, b, d]) => boxed('wall', Math.min(a, b) - 0.04, Math.max(a, b) + 0.04, 0, RAIL + 0.05, Math.min(c, d) - 0.04, Math.max(c, d) + 0.04)),
];
/** the street's end of it: a frame round the hole, both leaves laid back against the rail, the rail, a lamp on its corner */
function hatch(s: Shape): void {
  s.at(city(BAY, 0, 0), T, () => {
    const w = HOLE.half, { x, z0, z1 } = HOLE; for (const e of [-1, 1]) s.box([x + e * w - 0.07, -0.3, z0], [x + e * w + 0.07, 0.035, z1], IRON, { bevel: 0.008 }); for (const z of [z0, z1]) s.box([x - w, z === z0 ? -0.07 : -0.3, z - 0.07], [x + w, 0.035, z + 0.07], IRON, { bevel: 0.008 });
    for (const e of [-1, 1]) { const at = x + e * (w + 0.16); s.box([at - 0.03, 0.04, z0 + 0.3], [at + 0.03, 0.94, z1 - 0.35], IRON, { bevel: 0.008 }); for (let z = z0 + 0.5; z < z1 - 0.4; z += 0.24) s.box([at - 0.05, 0.08, z - 0.02], [at + 0.05, 0.9, z + 0.02], { ...IRON, tint: [0.3, 0.26, 0.23] }, { bevel: 0.006 }); }
    for (const [a, c, b, d] of RAILS) { const n = Math.max(1, Math.round(Math.hypot(b - a, d - c) / 0.95)), at = (k: number, y: number): V3 => [a + (b - a) * k, y, c + (d - c) * k]; s.tube([at(0, RAIL), at(1, RAIL)], 0.026, IRON, 7, true); s.tube([at(0, 0.5), at(1, 0.5)], 0.016, IRON, 6); for (let i = 0; i <= n; i++) s.tube([at(i / n, 0), at(i / n, RAIL)], 0.022, IRON, 6, true); }
    s.tube([[x1, RAIL, z0], [x1, 1.75, z0], [x1 - 0.2, 1.85, z0]], 0.02, IRON, 6); s.box([x1 - 0.27, 1.62, z0 - 0.07], [x1 - 0.13, 1.84, z0 + 0.07], { scan: 'plain', tint: [1, 0.62, 0.3], glow: 0.8 }, { bevel: 0.03 }); s.lamp({ at: [x1 - 0.2, 1.6, z0 + 0.2], colour: [1, 0.62, 0.3], power: 16, reach: 8, kind: 'lamp' });
    for (const [a, b, c, d] of SLAB) s.quad([a, 0.013, d], [b, 0.013, d], [b, 0.013, c], [a, 0.013, c], STONE, { normal: [0, 1, 0], uv: [[a, d], [b, d], [b, c], [a, c]] });
  });
}
export const shapes: Shapes = () => {
  const s = new Shape(), rooms = build(s, [DRAINS.at.x, DRAINS.at.y, DRAINS.at.z], TURN); hatch(s);
  const light = rooms.solids.map((b) => ({ ...b, ...DRAINS.to(b.x, b.y, b.z), yaw: DRAINS.out }));
  return { look: { shapes: { 'the-drains': s }, lens: rooms.lens?.map(turned) }, prints: [], lamps: s.lamps, solids: light, ground: { solids: ground() } } as ReturnType<Shapes>;
};
