// What the long tables look like: rows of cooks across the terrace, back to back, with round tables between them and lanterns
// over them on posts.
import { openProps, PROPS, type PropFacts, type PropName } from '../../look/catalogue/catalogue';
import { openKitchen, type KitchenName } from '../../look/catalogue/kitchen-line';
import { openStreet } from '../../look/catalogue/red-door';
import { openStation, STATION, type StationName } from '../../look/catalogue/station';
import type { Block } from '../../look/kit/block';
import type { V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { streetLook } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { Paving, RUST, WALL } from '../kitchen-line/again';
import { beside, FOOT, TERRACE, WALK } from './card';
import { Shine } from '../kitchen-line/shine';
import { Stood } from '../kitchen-line/stood';
import { FRONTS, PLAN } from './plan';
import { EDGE, out, ROWS, STANDS, stoolsOf, TABLES } from './where';
import { zone } from './zone';

const DEG = 180 / Math.PI;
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
    b.draw('stall', s.at, s.turn, { seed: s.seed, wide: s.wide, bare: true, out: 1.05 }); b.draw('awning', out(s, 0, -0.25, 2.9), s.turn, { seed: s.seed, wide: s.wide + 0.7, reach: 2.3 }); b.walls.lamp({ at: out(s, 0, 0.9, 2.1), colour: [1, 0.66, 0.34], power: 26, reach: 8, kind: 'lamp' });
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
  for (let s = 0; s < 62; s += 6) { const p = beside(s, EDGE + 0.5), q = beside(s + 5.6, EDGE + 0.5), l = Math.hypot(q.x - p.x, q.z - p.z); b.walls.at([(p.x + q.x) / 2, TERRACE, (p.z + q.z) / 2], Math.atan2(-(q.z - p.z), q.x - p.x) * DEG, () => b.walls.box([-l / 2, 0, -0.22], [l / 2, 0.52, 0.22], WALL, { bevel: 0.04 })); }
}

/** carts, bins, and what one sits on or walks round: name, metres along the walk and to the valley's side, and its turn. All of it is in his way */
const CARTS: readonly (readonly [PropName, number, number, number])[] = [['noodle-cart', 6.5, 12, -90], ['tea-cart', 6.5, 16, -90], ['dumpling-stall', 9.5, 14, 180], ['bin', 11, 6.6, -90], ['bin', 51, 6.6, -90]];
const SEATS: readonly (readonly [StationName, number, number, number])[] = [['station-bench', 3.4, 7, -90], ['station-bench', 5.8, 7, -90], ['news-stand', 1.2, 13, 0], ['platform-cart', 3.5, 11.6, 60], ...[16, 27, 37, 47, 57].map((s, i) => [i % 2 ? 'stone-bench' : 'station-bench', s, EDGE - 0.6, -90] as const)];
export async function load({ phone }: Asked): Promise<Looks> {
  const { look, things, solids, lamps } = streetLook(PLAN, also), all = [...things], floor = new Paving(), stood = new Stood(), way = [[-183.4, 18], ...WALK.slice(0, 3)] as const;
  look.wet = floor.shape; floor.strip(way, 5.7, 5.6, FOOT); /* and along the terrace what lies between West Market's railing, 3.8 m from the walk's middle, and the tables: the road itself is his */ floor.strip(WALK.slice(2, 8), 4.1, -3.8, FOOT); floor.strip(WALK.slice(2, 8), 5.7, -4.1, TERRACE + 0.02); floor.quad([[-192.5, 25], [-184, 25], [-184, 16], [-192.5, 16]], FOOT); for (let s = 0; s < 63; s += 7) { const e = s + 7, c = ([[s, 5.6], [s, EDGE + 1], [e, EDGE + 1], [e, 5.6]] as const).map(([a, o]) => { const p = beside(a, o); return [p.x, p.z] as const; }); floor.quad([...c].reverse(), TERRACE + 0.02); }
  if (typeof document !== 'undefined') {
    const [kitchen, market, street, station] = await Promise.all([openKitchen(), openProps(), openStreet(), openStation()]), row = (along: number): string => `row ${Math.min(4, Math.max(0, Math.floor((along - 9) / 10)))}`;
    for (const s of STANDS) { s.cooks.forEach((name, i) => { const n = s.cooks.length, rail = name === 'wok-rail'; stood.put(row(s.along), kitchen, name, out(s, (i - (n - 1) / 2) * (s.wide / n), rail ? 0.1 : 0.5, rail ? 1.5 : 0.76), s.turn, { dirt: 0.6 }); }); if (s.seed % 2) stood.put(row(s.along), kitchen, 'barrel-stove', out(s, -s.wide / 2 - 0.6, 0.5), s.turn, { dirt: 0.7 }); }
    for (const q of TABLES) { stood.put(row(q.along), street, 'round-table', [q.x, TERRACE + 0.02, q.z], q.seed * 31); for (const [x, z, a] of stoolsOf(q)) stood.put(row(q.along), market, 'stool', [x, TERRACE + 0.02, z], a * DEG); }
    for (const [name, s, o, turn] of CARTS) { const p = beside(s, o); stood.put(row(s), market, name, [p.x, TERRACE + 0.02, p.z], p.turn * DEG + turn); }
    for (const [name, s, o, turn] of SEATS) { const p = beside(s, o); stood.put(row(s), station, name, [p.x, TERRACE + 0.02, p.z], p.turn * DEG + turn); }
    all.push(stood.done());
  }
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, turn: number): { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot: { x: number; y: number; z: number; w: number }; tone: 'wall' } => ({ x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) }, tone: 'wall' });
  const loose = ([[CARTS, PROPS], [SEATS, STATION]] as const).flatMap(([all, facts]) => all.map(([name, s, o, turn]) => { const p = beside(s, o), [wide, high, deep] = (facts as Readonly<Record<string, PropFacts>>)[name]!.size; return box(p.x, TERRACE + high! / 2, p.z, wide! / 2, high! / 2, deep! / 2, p.turn + turn / DEG); }));
  const own = [ ...loose,
    box(-191.2, FOOT + 4.6, 19.2, 3.7, 4.6, 1.3, Math.atan2(6.4, 3.7)),
    ...STANDS.map((s) => { const [x, , z] = out(s, 0, 0.5); return box(x, TERRACE + 0.5, z, s.wide / 2, 0.5, 0.5, s.turn / DEG); }), ...TABLES.map((q) => box(q.x, TERRACE + 0.4, q.z, 0.36, 0.4, 0.36, 0)),
    ...FRONTS.map((f) => { const dx = f.right[0] - f.left[0], dz = f.right[1] - f.left[1], l = Math.hypot(dx, dz); return box((f.left[0] + f.right[0]) / 2 + dz / l * 1.8, (FOOT + f.top) / 2, (f.left[1] + f.right[1]) / 2 - dx / l * 1.8, l / 2, (f.top - FOOT) / 2, 1.8, Math.atan2(-dz, dx)); }),
  ];
  const shine = new Shine(floor.shape, lamps, phone); all.push(shine.mesh);
  return { look, things: all, solids, lamps, zone, ground: { solids: [...floor.solids, ...own] }, draw: (dt, eye) => { shine.draw(dt, eye); stood.see(eye); }, end: () => shine.end() };
}
