// The long tables' shapes: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still on the square
// (src/zone/city/shapes.ts). The things out of the catalogues, the mirror in the paving and the zone are in look.ts.
import { PROPS, type PropFacts } from '../../look/catalogue/catalogue';
import { STATION } from '../../look/catalogue/station';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { streetShapes } from '../../look/street/look';
import type { Solid } from '../../core/place';
import { edge } from '../../zone/city/edges';
import type { Shapes } from '../../zone/city/shapes';
import { Paving, railSolid, RUST, WALL } from '../kitchen-line/again';
import { beside, FOOT, TERRACE, WALK } from './card';
import { FRONTS, NOTCH, PLAN } from './plan';
import { CARTS, EDGE, out, RIM, ROWS, SEATS, STANDS, TABLES } from './where';

const DEG = 180 / Math.PI;
/** the bulbs' enamel */
const SHADE: Paint = { scan: 'metal-green', tint: [0.9, 1, 0.9], grime: 0.6, wet: 0.5 };
const CORNER = [[-191.7, 23.2], [-188, 16.8]] as const;

function also(b: Block): void {
  // the houses' sides and backs, which one sees between them
  for (const [i, f] of FRONTS.entries()) { const dx = f.right[0] - f.left[0], dz = f.right[1] - f.left[1], l = Math.hypot(dx, dz), o = [dz / l * 3.6, -dx / l * 3.6] as const, L = [f.left[0] + o[0], f.left[1] + o[1]] as const, R = [f.right[0] + o[0], f.right[1] + o[1]] as const; facade(b, { left: f.right, right: R, from: FOOT, top: f.top, seed: 300 + i }); facade(b, { left: L, right: f.left, from: FOOT, top: f.top, seed: 320 + i }); }
  // the corner house: it closes the gap to the tall block by the square, so that nobody looks past it at bare rock
  facade(b, { left: CORNER[0], right: CORNER[1], from: FOOT, top: FOOT + 9.2, seed: 341 }); b.walls.lamp({ at: [-187.4, FOOT + 3, 21.4], colour: [1, 0.7, 0.4], power: 30, reach: 10, kind: 'lamp' });
  b.draw('climber', [-189.4, FOOT, 19.2], 52, { seed: 21, wide: 2.2, high: 3.4 }); b.draw('crates', [-187.9, FOOT, 18.2], 52, { seed: 22 });
  // light that reaches the ground: before the houses, and between the rows
  for (const s of [5, 12.5]) { const p = beside(s, -3.4); b.walls.lamp({ at: [p.x, FOOT + 2.9, p.z], colour: [1, 0.7, 0.4], power: 34, reach: 11, kind: 'lamp' }); }
  for (const s of ROWS) for (const o of [9, 15]) { const p = beside(s + 5, o); b.walls.lamp({ at: [p.x, TERRACE + 3.6, p.z], colour: [1, 0.72, 0.42], power: 34, reach: 11, kind: 'lamp' }); }
  // the cooks
  for (const s of STANDS) {
    b.draw('stall', s.at, s.turn, { seed: s.seed, wide: s.wide, bare: true, out: 1.05 }); b.draw('awning', out(s, 0, -0.25, 2.9), s.turn, { seed: s.seed, wide: s.wide + 0.7, reach: 2.3 }); b.walls.lamp({ at: out(s, 0, 0.9, 2.1), colour: [1, 0.66, 0.34], power: 36, reach: 8, kind: 'lamp' });
    // (two bulbs under each awning that glow by themselves: from West Market, too far for the lamp, the stalls looked switched off)
    for (const x of [-0.8, 0.8]) { const p = (y: number): V3 => out(s, x, 0.75, y); b.walls.tube([p(2.75), p(2.42)], 0.012, RUST, 4); b.walls.tube([p(2.42), p(2.34)], 0.15, SHADE, 10, true); b.walls.tube([p(2.24), p(2.34)], 0.055, { scan: 'plain', tint: [1, 0.74, 0.42], glow: 0.9 }, 7, true); }
    b.draw(s.seed % 2 ? 'gas' : 'crates', out(s, s.wide / 2 + 0.35, 0.3), s.turn, { seed: s.seed }); if (s.seed % 3 === 0) b.draw('basket', out(s, -s.wide / 2 - 0.45, 0.45), s.turn, { seed: s.seed });
  }
  // lanterns over each row, from post to post
  for (const [i, s] of [10, 19, 29, 41.6, 49, 59].entries()) {
    const m = beside(s, 6.2), e = beside(s, EDGE), top = FOOT + 5.2; for (const p of [m, e]) b.walls.tube([[p.x, TERRACE, p.z], [p.x, top + 0.1, p.z]], 0.06, RUST, 6, true);
    b.draw('lanterns', [m.x, top, m.z], 0, { seed: 90 + i, to: [e.x - m.x, 0, e.z - m.z], open: true });
  }
  for (const [s, o, turn] of [[3, 5, -90], [22, 5, -90], [42, 5, -90], [60, 5, -90]] as const) { const p = beside(s, o); b.draw('lampPost', [p.x, FOOT, p.z], p.turn * DEG + turn, { seed: s, open: true }); }
  for (const [name, s, o, seed] of [['cart', 60.5, 8, 2], ['cart', 61, 14.6, 5], ['crates', 61, 17.8, 4], ['pot', 0.4, 5.4, 3], ['pot', 12.2, 6.4, 6]] as const) { const p = beside(s, o); b.draw(name, [p.x, o > 5.6 ? TERRACE : FOOT, p.z], p.turn * DEG + 90, { seed }); }
  // a low wall at the terrace's edge, wide enough to sit on
  for (const { x, z, long, turn } of rim()) b.walls.at([x, TERRACE, z], turn * DEG, () => b.walls.box([-long / 2 - 0.1, 0, -0.22], [long / 2 + 0.1, 0.52, 0.22], WALL, { bevel: 0.04 }));
}

/** its pieces: the middle, how long, how it is turned; `deg`: the way out over the drop */
const rim = (): { x: number; z: number; long: number; turn: number; deg: number }[] => RIM.slice(1).map((q, i) => { const p = RIM[i]!, dx = q[0] - p[0], dz = q[1] - p[1]; return { x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, long: Math.hypot(dx, dz), turn: Math.atan2(-dz, dx), deg: Math.atan2(dz, -dx) * DEG }; });
/** (it begins at his feet, on the outer side of the wall: he may stand on that) */
const held = (): Solid[] => [...rim().map(({ x, z, long, deg }) => edge([x + Math.sin(deg / DEG) * 0.2, TERRACE, z + Math.cos(deg / DEG) * 0.2, long / 2 + 0.2, 8.5, deg])), (() => { const { left: [ax, az], right: [bx, bz] } = NOTCH, l = Math.hypot(bx - ax, bz - az); return edge([(ax + bx) / 2, FOOT + 1.1, (az + bz) / 2, l / 2, 8, Math.atan2(bz - az, -(bx - ax)) * DEG]); })()];

export const shapes: Shapes = () => {
  const { look, solids, lamps, prints } = streetShapes(PLAN, also), floor = new Paving(), way = [[-183.4, 18], ...WALK.slice(0, 3)] as const;
  look.wet = floor.shape; /* (6 mm under the other street's paving, which it runs in under: at one height the two fought for every pixel) */ floor.strip(way, 5.7, 5.6, FOOT - 0.006); /* and along the terrace what lies between West Market's railing, 3.8 m from the walk's middle, and the tables: the road itself is his */ floor.strip(WALK.slice(2, 8), 4.1, -3.8, FOOT); floor.strip(WALK.slice(2, 8), 5.7, -4.1, TERRACE + 0.02); floor.quad([[-192.5, 25], [-184, 25], [-184, 16], [-192.5, 16]], FOOT - 0.006); for (let s = 0; s < 63; s += 7) { const e = s + 7, c = ([[s, 5.6], [s, EDGE + 1], [e, EDGE + 1], [e, 5.6]] as const).map(([a, o]) => { const p = beside(a, o); return [p.x, p.z] as const; }); floor.quad([...c].reverse(), TERRACE + 0.02); }
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, turn: number): { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot: { x: number; y: number; z: number; w: number }; tone: 'wall' } => ({ x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) }, tone: 'wall' });
  const loose = ([[CARTS, PROPS], [SEATS, STATION]] as const).flatMap(([all, facts]) => all.map(([name, s, o, turn]) => { const p = beside(s, o), [wide, high, deep] = (facts as Readonly<Record<string, PropFacts>>)[name]!.size; return box(p.x, TERRACE + high! / 2, p.z, wide! / 2, high! / 2, deep! / 2, p.turn + turn / DEG); }));
  const own = [ ...loose, ...rim().map(({ x, z, long, turn }) => box(x, TERRACE + 0.26, z, long / 2 + 0.1, 0.26, 0.22, turn)),
    box(-191.2, FOOT + 4.6, 19.2, 3.7, 4.6, 1.3, Math.atan2(6.4, 3.7)),
    ...STANDS.map((s) => { const [x, , z] = out(s, 0, 0.5); return box(x, TERRACE + 0.5, z, s.wide / 2, 0.5, 0.5, s.turn / DEG); }), ...TABLES.map((q) => box(q.x, TERRACE + 0.4, q.z, 0.36, 0.4, 0.36, 0)),
    ...FRONTS.map((f) => { const dx = f.right[0] - f.left[0], dz = f.right[1] - f.left[1], l = Math.hypot(dx, dz); return box((f.left[0] + f.right[0]) / 2 + dz / l * 1.8, (FOOT + f.top) / 2, (f.left[1] + f.right[1]) / 2 - dx / l * 1.8, l / 2, (f.top - FOOT) / 2, 1.8, Math.atan2(-dz, dx)); }),
  ];
  return { look, lamps, prints, solids, ground: { solids: [...floor.solids, railSolid(NOTCH, FOOT), ...own, ...held()] } };
};
