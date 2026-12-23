// What Kitchen Line looks like: the street kit's fronts on the city's own blocks (plan.ts), the homes over the gate, a cooks' yard where the walk is
// widest, tables round the railway's pier, and the kitchens' own stoves, woks and boilers from the art catalogue.
import { openFronts } from '../../look/catalogue/fronts';
import { openKitchen } from '../../look/catalogue/kitchen-line';
import { openKitchenStreet, type KitchenStreetName } from '../../look/catalogue/kitchen-street';
import type { Block } from '../../look/kit/block';
import type { V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { streetLook } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { again, Paving, ROOF, RUST, STAINED, WALL } from './again';
import bodies from './bodies.json';
import { FOOT } from './card';
import { Shine } from './shine';
import { station, stationSolids, stationThings } from './station';
import { Stood } from './stood';
import { Passing } from './train';
import { PLAN, TOPS } from './plan';
import { at, NORTH, PIER, ROOFS, STANDS, stoolsOf, TABLES } from './where';
import { zone } from './zone';

const RAD = Math.PI / 180;

/** the city's great arcade behind the yard, and the pier by the gate, in the street's concrete */
function walls(b: Block): void {
  again(b, bodies.rows as unknown as number[][], (x, y) => (y > 300 ? [] : x < -180 ? (y < 280 ? [[-165, -30]] : []) : [[-150, -44], [-158, -30]]));
  for (const [px, pz, turn, high] of [[-179 + 1.7, -8.3, 90, 16], [-179, -8.3 - 1.7, 180, 16]] as const) b.draw('pipes', [px, 252, pz], turn, { seed: turn, high });
  b.draw('climber', [-175.72, 252, -8.9], 90, { seed: 12, wide: 2.6, high: 1.4 }); b.draw('sign', [-177.3, 256.8, -7.4], 90, { seed: 14, high: 2.2, open: true });
}

function also(b: Block): void {
  walls(b); station(b);
  // the blocks' own bodies, behind their fronts, with a roof one can look down on
  const core = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): void => { b.walls.box([x0, y0, z0], [x1, y1 - 0.21, z1], WALL, { skip: 'Yy' }); b.walls.box([x0 - 1.4, y1 - 0.2, z0 - 1.4], [x1 + 1.4, y1 + 0.02, z1 + 1.4], ROOF, { skip: 'y' }); };
  core(-161.2, -152.5, -16.3, -6.3, FOOT - 0.9, TOPS.low); core(-171.4, -164.1, 6, 16.6, FOOT - 0.1, TOPS.low); core(-172.8, -164.4, -17.7, -6.3, TOPS.homes, TOPS.low);
  core(-195, -187.7, 4.9, 16.6, FOOT - 0.1, TOPS.high); core(-195, -187.7, -18, -6.3, FOOT - 0.1, TOPS.high);
  for (const [x, z, y] of [[-157, -12, TOPS.low], [-168.6, 10, TOPS.low], [-168.6, -12, TOPS.low], [-190.5, 10, TOPS.high], [-190.5, -12, TOPS.high]] as const) { b.draw('cistern', [x - 2, y, z + 2], 0, { seed: Math.round(-x) }); b.draw('aerial', [x + 2.4, y, z - 3], 0, { seed: Math.round(-x) + 1 }); }
  // the cooks on the low roofs, right under the rails: from here the bowls go up to a train that has stopped
  for (const [x, z, turn, seed] of ROOFS) { const y = TOPS.low + 0.02; b.draw('stall', [x, y, z], turn, { seed, wide: 3, bare: true, out: 1.05 }); b.draw('awning', [x, y + 2.9, z], turn, { seed, wide: 3.6, reach: 2.3 }); b.walls.lamp({ at: [x + Math.sin(turn * RAD) * 0.9, y + 2.1, z + Math.cos(turn * RAD) * 0.9], colour: [1, 0.66, 0.34], power: 26, reach: 8, kind: 'lamp' }); b.draw('gas', [x + 2.1, y, z], turn, { seed }); b.draw('crates', [x - 2.2, y, z], turn + 8, { seed }); }
  for (const [i, [a, c]] of ([[[-171.6, 272.4, -7], [-171.6, 272.2, 6]], [[-166, 272.6, -7], [-159.6, 272.3, -7]], [[-164.8, 272.4, 5.4], [-154, 272.6, -6.6]]] as const).entries()) b.draw('lanterns', [...a], 0, { seed: 70 + i, to: [c[0] - a[0], c[1] - a[1], c[2] - a[2]], open: true });
  for (const dx of [-1, 1]) for (const dz of [0.1, 1.5]) b.walls.tube([[-165.6 + dx, 273, -5.4 + dz], [-165.6 + dx * 0.6, 277.4, -4.7]], 0.02, RUST, 5);
  for (const [x, z] of [[-171.6, -7], [-171.6, 6], [-166, -7], [-159.6, -7], [-164.8, 5.4], [-154, -6.6]] as const) b.walls.tube([[x, TOPS.low, z], [x, 272.7, z]], 0.045, RUST, 6, true);
  // the gate: a beam, a ceiling of ribs, and the two walls' backs
  b.walls.box([-173.1, TOPS.ceiling, -18], [-164.1, TOPS.homes, -6], STAINED); b.walls.box([-175.4, TOPS.ceiling, -18], [-161.8, TOPS.ceiling + 0.7, -6], STAINED); for (let z = -17; z < -6; z += 2.2) b.walls.box([-174.6, TOPS.ceiling - 0.32, z], [-162.6, TOPS.ceiling, z + 0.36], STAINED);
  for (const [x, z, long] of [[-172.95, -14.7, 8.7], [-164.98, -10.34, 9]] as const) b.walls.at([x, FOOT, z], 65, () => b.walls.box([-long / 2, -0.1, -0.32], [long / 2, TOPS.ceiling - FOOT, 0.32], STAINED));
  // the railway's pier: its plinth, and the shaft as far as one looks up from the street, with the pipes that everybody has led along it
  { const { x, z, half } = PIER, top = 252, w = 1.68; b.walls.box([x - half - 0.02, FOOT - 0.1, z - half - 0.02], [x + half + 0.02, top + 0.02, z + half + 0.02], STAINED, { bevel: 0.06 }); b.walls.box([x - w, top, z - w], [x + w, 269.4, z + w], STAINED, { bevel: 0.08 });
    for (const y of [255, 259.5, 264]) b.walls.box([x - w - 0.06, y, z - w - 0.06], [x + w + 0.06, y + 0.45, z + w + 0.06], RUST, { bevel: 0.02 });
    for (const [dx, dz, turn] of [[w + 0.02, 0.6, 90], [-w - 0.02, -0.5, -90], [0.7, w + 0.02, 0], [-0.6, -w - 0.02, 180]] as const) b.draw('pipes', [x + dx, top, z + dz], turn, { seed: Math.round(turn + 200), high: 16 });
    for (const [dx, dz, turn] of [[half + 0.05, 1.4, 90], [1.2, half + 0.05, 0], [-1.6, -half - 0.05, 180]] as const) b.draw('climber', [x + dx, top + 0.02, z + dz], turn, { seed: 5 + Math.round(turn), wide: 2.4, high: 1.3 });
    b.draw('sign', [x + w + 0.02, 256.6, z - 0.6], 90, { seed: 4, high: 2.2, open: true }); b.draw('sign', [x + 0.4, 257.4, z - w - 0.02], 180, { seed: 9, high: 2.2, open: true }); }
  // the homes over the gate, on all sides but the one that touches its neighbour
  facade(b, { left: [-164.1, -18.05], right: [-173.1, -18.05], from: TOPS.homes, top: TOPS.low, seed: 31 }); facade(b, { left: [-173.1, -5.95], right: [-164.1, -5.95], from: TOPS.homes, top: TOPS.low, seed: 32 }); facade(b, { left: [-173.15, -18], right: [-173.15, -6], from: TOPS.homes, top: TOPS.low, seed: 33 });
  // and the blocks' ends, which look on to the lanes between them
  facade(b, { left: [-164.1, 4.55], right: [-173.1, 4.55], from: FOOT, top: TOPS.low, seed: 34 });  facade(b, { left: [-161.55, -18], right: [-161.55, -6], from: FOOT, top: TOPS.low, seed: 37 }); facade(b, { left: [-161.5, -5.95], right: [-152.5, -5.95], from: FOOT, top: TOPS.low, seed: 38 }); facade(b, { left: [-173.1, 16.65], right: [-164.1, 16.65], from: FOOT, top: TOPS.low, seed: 39 }); facade(b, { left: [-195, 16.65], right: [-185.95, 16.65], from: FOOT, top: TOPS.high, seed: 40 });
  facade(b, { left: [-185.95, 4.55], right: [-195, 4.55], from: FOOT, top: TOPS.high, seed: 35 }); facade(b, { left: [-195, -5.95], right: [-185.95, -5.95], from: FOOT, top: TOPS.high, seed: 36 });
  // the gate's beam says where one is, from both sides, and lanterns hang under it
  for (const [z, turn] of [[-18.1, 180], [-5.9, 0]] as const) { b.draw('board', [-168.6, 255.5, z], turn, { seed: 5, wide: 6, high: 1.1, sign: 'restaurant', open: true }); for (const x of [-171.9, -165.3]) b.draw('sign', [x, 255.3, z], turn, { seed: Math.abs(Math.round(x)), high: 1.7, open: true }); }
  for (const [x0, z0, x1, z1] of [[-171.6, -16.6, -164.2, -13.4], [-173.2, -11.6, -165.6, -8.4]] as const) b.draw('lanterns', [x0, 254.7, z0], 0, { seed: 9, to: [x1 - x0, 0, z1 - z0], open: true });
  // over the square and the walk, from house to house
  for (const [i, [a, c]] of ([[[-173.2, 256.4, 8], [-185.9, 257, 7]], [[-173.2, 257.2, 14], [-185.9, 256.4, 15]], [[-173, 256.6, -5.8], [-185.9, 256.2, -8]]] as const).entries()) b.draw('lanterns', [...a], 0, { seed: 20 + i, to: [c[0] - a[0], c[1] - a[1], c[2] - a[2]], open: true });
  for (const [i, [a, c]] of ([[[-173.2, 261, 6], [-185.9, 261.5, 6]], [[-173.2, 264.5, 11], [-185.9, 264, 12]], [[-172, 261.3, 4.4], [-170, 261, -5.8]], [[-190, 262, 4.4], [-190, 262.4, -5.8]], [[-193, 266, 4.4], [-193, 265.6, -5.8]]] as const).entries()) b.draw('line', [...a], 0, { seed: 40 + i, to: [c[0] - a[0], c[1] - a[1], c[2] - a[2]] });
  // round the legs of the high trestle: whoever waits there for the evening's first bowl
  for (const [name, x, z, turn, seed] of [['cart', -156.2, -46.6, 90, 14], ['crates', -153.2, -50, 20, 15], ['pot', -153.4, -48, 0, 16], ['gas', -158.6, -47.2, 0, 17], ['basket', -160.4, -43.6, 0, 18], ['carton', -159.4, -42.4, 30, 19]] as const) b.draw(name, [x, FOOT, z], turn, { seed });
  b.draw('lanterns', [-156, 256, -47.6], 0, { seed: 31, to: [-3, -0.4, 17], open: true });
  // light that reaches the ground: before the shops, in the gate, and in the lane under the rails
  for (const [x, y, z, power] of [[-157, 2.7, -20.2, 34], [-175, 2.7, 8, 34], [-175, 2.7, 13.6, 34], [-184.2, 2.7, 8, 30], [-184.2, 2.7, 13.6, 30], [-184.2, 2.7, -12, 30], [-168.6, 4.4, -14.6, 44], [-169.8, 4.4, -9.4, 44], [-174, 3.4, -3, 34], [-180, 3.4, -1.6, 34], [-162.4, 3.2, -27.4, 34], [-157, 3.2, -31.4, 34], [-152.6, 3.4, -41.6, 38], [-158, 3.2, -40, 34]] as const) b.walls.lamp({ at: [x, FOOT + y, z], colour: [1, 0.7, 0.4], power, reach: 11, kind: 'lamp' });
  // the last of the sky on the tall blocks' sides, which would else stand there black
  for (const [x, y, z] of [[-168.6, 261, 23], [-190.5, 262, 24], [-190.5, 278, 24], [-179, 268, 14], [-171, 262, -30], [-164, 266, -26], [-179, 264, -13], [-160, 264, 1], [-190, 263, 0], [-156, 262, -28]] as const) b.walls.lamp({ at: [x, y, z], colour: [0.86, 0.66, 0.72], power: 85, reach: 24, kind: 'lamp' });
  // (the two shop fronts glow by themselves, but throw no light on the street)
  for (const f of NORTH) b.walls.lamp({ at: [f.x + Math.sin(f.turn * RAD) * 1.5, FOOT + 2.6, f.z + Math.cos(f.turn * RAD) * 1.5], colour: f.name === 'repair-front' ? [1, 0.72, 0.42] : [1, 0.62, 0.7], power: 34, reach: 10, kind: 'lamp' });
  // the cooks
  for (const [i, s] of STANDS.entries()) {
    const seed = 60 + i * 7; b.draw('stall', at(s, 0, 0), s.turn, { seed, wide: s.wide, bare: true, out: 1.05 }); b.draw('awning', at(s, 0, -0.25, 2.9), s.turn, { seed, wide: s.wide + 0.7, reach: 2.3 });
    b.walls.lamp({ at: at(s, 0, 0.9, 2.1), colour: [1, 0.66, 0.34], power: 26, reach: 8, kind: 'lamp' });
    b.draw('gas', at(s, s.wide / 2 + 0.3, 0.3), s.turn, { seed }); b.draw(i % 2 ? 'crates' : 'basket', at(s, -s.wide / 2 - 0.45, 0.45), s.turn + 10, { seed });
  }
  for (const [x, z, turn, seed] of POSTS) b.draw('lampPost', [x, FOOT, z], turn, { seed, open: true });
  for (const [name, x, z, turn, seed] of [['cart', -162, -36.4, 40, 2], ['cart', -188.2, -1.2, 80, 5], ['crates', -172.2, 1.6, 0, 4], ['crates', -174.6, -19.8, 20, 7], ['pot', -161.9, -19.2, 0, 3], ['pot', -152, -19.2, 0, 6], ['carton', -188.6, 3.4, 30, 9], ['gas', -164.6, 3.7, 0, 8]] as const) b.draw(name, [x, FOOT, z], turn, { seed });
}

/** lamp posts: x, z, turn, seed */
const POSTS = [[-149.4, -47.4, 62, 6], [-139.6, -44.8, 200, 6], [-159.2, -21.9, -118, 3], [-154.6, -29.3, -125, 3], [-186.2, 19.4, 130, 3]] as const;
export async function load({ phone }: Asked): Promise<Looks> {
  const { look, things, solids, lamps } = streetLook(PLAN, also), all = [...things], floor = new Paving(), stood = new Stood();
  look.wet = floor.shape; floor.strip(PLAN.way.map((p) => [p.at[0], p.at[2]] as const), 4.4, 4.4, FOOT);
  for (const [x0, z0, x1, z1] of [[-186, -6, -161.5, 4.6], [-187.7, 4.6, -171.4, 23], [-196, -6, -186, 4.6], [-187.7, -18, -172.4, -6], [-161.5, -6, -150, 4.6], [-164, -20.5, -152.5, -16.3]] as const) floor.flat(x0, z0, x1, z1, FOOT);
  floor.quad([[-164, -30], [-150, -36], [-146, -56], [-166, -56]], FOOT); floor.quad([[-150.4, -32.2], [-143.2, -37.2], [-138.5, -46], [-150, -46]], FOOT); /* up to the row at the cliff's foot */ floor.quad([[-146, -54], [-139.5, -64], [-150.6, -70.5], [-161, -55.5]], FOOT); floor.strip([[-144.2, -48.3], [-142.9, -52], [-137.5, -59.3], [-130.5, -65.6]], 4.1, 4.1, FOOT);
  floor.quad([[-184.4, -15.4], [-166.4, -17.6], [-153.6, -36.4], [-175.6, -41.5]], FOOT);
  if (typeof document !== 'undefined') {
    const [props, street, fronts] = await Promise.all([openKitchen(), openKitchenStreet(), openFronts()]); for (const f of NORTH) stood.put('north', fronts, f.name, [f.x, FOOT, f.z], f.turn); all.push(...await stationThings()); const cell = (y: number, z: number): string => (y > 260 ? 'roof' : z < -18 ? 'yard' : 'square'), stand = (name: KitchenStreetName, x: number, y: number, z: number, turn: number, paint?: string): void => stood.put(cell(y, z), street, name, [x, y, z], turn, paint ? { paint } : {});
    for (const s of STANDS) s.cooks.forEach((name, i) => { const n = s.cooks.length, deep = name === 'noodle-stove' ? 0.22 : 0.5, [x, y, z] = at(s, (i - (n - 1) / 2) * (s.wide / n), deep, 0.76); stand(name, x, y, z, s.turn); });
    // behind each cook what he needs, and before him low stools
    for (const [i, s] of STANDS.entries()) { const back = i < 4 ? -1.7 : 0; if (back) { const name = (['prep-counter', 'steamer-shelf', 'warm-cabinet', 'steel-sink'] as const)[i]!, [x, y, z] = at(s, -0.5, back - 0.6); stand(name, x, y, z, s.turn); const [u, v, w] = at(s, 1, back - 0.4); stand(i % 2 ? 'pot-trolley' : 'grocer-rack', u, v, w, s.turn - 8); } for (const [q, a] of [-0.95, 0, 0.95].entries()) { const [x, y, z] = stoolsOf(s, i)[q]!; stand('low-stool', x, y, z, i * 40 + a * 50, (['own', 'blue', 'green'] as const)[(i + Math.round(a)) % 3 || 0]); } }
    // the lift for bowls hangs from the trestle over the roof, a bowl window looks on to the square, and tables stand where the light falls
    stand('bowl-lift', -165.6, 272.4, -5.4, 0); stand('bowl-window', -173.2, FOOT + 1.05, 5.4, -90);
    for (const [x, z] of TABLES) { stand('round-table', x, FOOT, z, x * 20); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; stand('low-stool', x + Math.cos(a) * 0.8, FOOT, z + Math.sin(a) * 0.8, a * 57, (['own', 'blue', 'green'] as const)[i]); } }
    for (const [x, z, turn] of ROOFS) for (const [a, name] of [[-0.8, 'boiler'], [0.7, 'steamer']] as const) stood.put('roof', props, name, [x + Math.cos(turn * RAD) * a + Math.sin(turn * RAD) * 0.5, TOPS.low + 0.78, z - Math.sin(turn * RAD) * a + Math.cos(turn * RAD) * 0.5], turn, { dirt: 0.6 });
    for (const s of STANDS.filter((_, i) => i % 2 === 0)) stood.put(cell(FOOT, s.z), props, 'barrel-stove', at(s, s.wide / 2 + 0.9, 0.5), s.turn + 20, { dirt: 0.7 });
    all.push(stood.done());
  }
  // (the city's own walls are solid already: only what stands on the ground is added)
  const stalls = STANDS.map((s) => { const [x, , z] = at(s, 0, 0.5), h = s.turn * RAD / 2; return { x, y: FOOT + 0.5, z, hx: s.wide / 2, hy: 0.5, hz: 0.5, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }; });
  // (what the cooks have behind them, and the tables)
  for (const s of STANDS.slice(0, 4)) { const [x, , z] = at(s, 0.2, -2.1), h = s.turn * RAD / 2; stalls.push({ x, y: FOOT + 0.6, z, hx: 1.4, hy: 0.6, hz: 0.38, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }); }
  for (const [x, z] of TABLES) stalls.push({ x, y: FOOT + 0.4, z, hx: 0.36, hy: 0.4, hz: 0.36, rot: { x: 0, y: 0, z: 0, w: 1 }, tone: 'wall' as const });
  for (const [x, z] of POSTS) stalls.push({ x, y: FOOT + 1.6, z, hx: 0.14, hy: 1.6, hz: 0.14, rot: { x: 0, y: 0, z: 0, w: 1 }, tone: 'wall' as const });
  // (the cooks on the roofs)
  for (const [x, z, turn] of ROOFS) { const h = turn * RAD / 2; stalls.push({ x: x + Math.sin(turn * RAD) * 0.5, y: TOPS.low + 0.52, z: z + Math.cos(turn * RAD) * 0.5, hx: 1.5, hy: 0.5, hz: 0.5, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }); }
  // and the cooks' houses, which the city doesn't have
  const houses = PLAN.fronts.filter((f) => /^(cooks|north)/.test(f.id)).map((f) => { const dx = f.right[0] - f.left[0], dz = f.right[1] - f.left[1], l = Math.hypot(dx, dz), h = Math.atan2(-dz, dx) / 2, o = [dz / l, -dx / l] as const; return { x: (f.left[0] + f.right[0]) / 2 + o[0] * 1, y: (FOOT + f.top) / 2, z: (f.left[1] + f.right[1]) / 2 + o[1] * 1, hx: l / 2, hy: (f.top - FOOT) / 2, hz: 1, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }; });
  // (the gate's east wall stands 1.1 m further in than in the city's file of 910b377b: so it is drawn since then)
  const gate = { x: -165.12, y: FOOT + 2.5, z: -10.4, hx: 4.6, hy: 2.6, hz: 0.68, rot: { x: 0, y: Math.sin(65 * RAD / 2), z: 0, w: Math.cos(65 * RAD / 2) }, tone: 'wall' as const };
  const north = NORTH.map((f) => { const h = f.turn * RAD / 2; return { x: f.x + Math.sin(h * 2) * 0.17, y: FOOT + 1.8, z: f.z + Math.cos(h * 2) * 0.17, hx: 1.82, hy: 1.8, hz: 0.17, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }; });
  const train = new Passing(), shine = new Shine(floor.shape, lamps, phone); all.push(train.group, shine.mesh);
  return { look, things: all, solids, lamps, zone, ground: { solids: [...floor.solids, ...stalls, ...houses, ...north, gate, ...stationSolids()] }, draw: (dt, eye) => { train.step(dt); shine.draw(dt, eye); stood.see(eye); }, end: () => { train.end(); shine.end(); } };
}
