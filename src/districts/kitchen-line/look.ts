// What Kitchen Line looks like: the street kit's fronts on the city's own blocks (plan.ts), the homes over the gate, a cooks' yard where the walk is
// widest, tables round the railway's pier, and the kitchens' own stoves, woks and boilers from the art catalogue.
import * as THREE from 'three/webgpu';
import { openKitchen, type KitchenName } from '../../look/catalogue/kitchen-line';
import type { Block } from '../../look/kit/block';
import { Green } from '../../look/green/green';
import type { Paint, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { streetLook } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import bodies from './bodies.json';
import { FOOT } from './card';
import { Passing } from './train';
import { PLAN, TOPS } from './plan';

const RAD = Math.PI / 180;
const WALL: Paint = { scan: 'concrete-dark', tint: [0.8, 0.78, 0.74], wet: 0.4, grime: 0.8 }, STAINED: Paint = { scan: 'concrete-stained', tint: [0.66, 0.62, 0.56], wet: 0.35, grime: 0.9 }, ROOF: Paint = { scan: 'concrete-stained', tint: [0.62, 0.6, 0.57], wet: 0.7, grime: 0.9 }, RUST: Paint = { scan: 'metal-flaking', tint: [0.6, 0.22, 0.14], wet: 0.4, grime: 0.7 }, GROUND: Paint = { scan: 'paving-slabs', tint: [0.6, 0.58, 0.55], wet: 0.8, grime: 0.8 };
type V2 = readonly [number, number];
/** a stall: the middle of its back on the ground, and which way its cook looks (degrees, 0: +z) */
interface Stand { x: number; z: number; turn: number; wide: number; cooks: readonly KitchenName[] }
/** the plinth of the railway's pier: its middle, and half its width. The railway's legs are still being redrawn: the tables round it hang on these numbers alone */
const PIER = { x: -179, z: 6.9, half: 3.25 } as const;
/** The yard lies between the walk and the cliff's houses, and has the walk on its valley side; the pier's plinth stands in the square, two metres high */
const YARD = 62, STANDS: readonly Stand[] = [
  { x: -164.6, z: -34.6, turn: YARD - 12, wide: 3, cooks: ['wok-rail', 'boiler'] }, { x: -166.9, z: -30.6, turn: YARD, wide: 3.2, cooks: ['steamer', 'steamer'] }, { x: -168.8, z: -26.4, turn: YARD, wide: 3, cooks: ['boiler', 'steamer'] }, { x: -170.7, z: -22.2, turn: YARD + 4, wide: 2.8, cooks: ['wok-rack'] },
  { x: PIER.x, z: PIER.z - PIER.half - 0.1, turn: 180, wide: 3.4, cooks: ['boiler', 'steamer'] }, { x: PIER.x - PIER.half - 0.1, z: PIER.z, turn: -90, wide: 3, cooks: ['steamer'] }, { x: PIER.x, z: PIER.z + PIER.half + 0.1, turn: 0, wide: 3.4, cooks: ['boiler', 'boiler'] },
];
/** and those on the roofs, all with their backs to the wind: where, turned how, and a number for their looks */
const ROOFS = [[-168.8, -8.2, 0, 101], [-157.4, -8.4, 0, 108], [-168.4, 7.4, 180, 115]] as const;
/** from a stall's own frame to the city: `a` along it, `out` before it */
const at = (s: Stand, a: number, out: number, up = 0): V3 => { const t = s.turn * RAD; return [s.x + Math.cos(t) * a + Math.sin(t) * out, FOOT + up, s.z - Math.sin(t) * a + Math.cos(t) * out]; };

/** The city's own great walls again, in the street's concrete: the arcade, eighteen metres to a storey, with homes built into it */
function again(b: Block): void {
  for (const [what, x, y, z, l, h, w, yaw, half = 0, straight = 0, rise = 0] of bodies.rows as unknown as number[][]) {
    const hx = l! / 2, hy = h! / 2, hz = w! / 2, paint = what === 1 ? ROOF : hy > 6 ? STAINED : WALL;
    b.walls.at([x!, y!, z!], yaw!, () => {
      if (what !== 3) { b.walls.box([-hx, -hy, -hz], [hx, hy, hz], paint, { bevel: Math.min(0.05, hx / 4, hy / 4, hz / 4) }); return; }
      const N = 10, under = (u: number): number => Math.min(hy, -hy + straight + rise * Math.sqrt(Math.max(0, 1 - (u / half) ** 2)));
      if (half < hx) for (const s of [-1, 1]) b.walls.box([s < 0 ? -hx : half, -hy, -hz], [s < 0 ? -half : hx, hy, hz], STAINED);
      for (let i = 0; i < N; i++) { const u0 = -half + 2 * half * i / N, u1 = -half + 2 * half * (i + 1) / N, a = under(u0), c = under(u1); b.walls.quad([u0, a, hz], [u1, c, hz], [u1, hy, hz], [u0, hy, hz], STAINED, { u0 }); b.walls.quad([u1, c, -hz], [u0, a, -hz], [u0, hy, -hz], [u1, hy, -hz], STAINED, { u0 }); b.walls.quad([u0, a, -hz], [u1, c, -hz], [u1, c, hz], [u0, a, hz], STAINED); }
    });
    // (a home in the arcade looks out over the yard)
    if (what === 2 && y! < 280) { const t = yaw! * RAD, ax = [Math.cos(t), -Math.sin(t)] as const, out = [Math.sin(t), Math.cos(t)] as const, sides = [[ax, out, hx, hz], [out, ax, hz, hx]].flatMap(([a, o, ha, ho]) => [1, -1].map((s) => ({ a: a as V2, o: [(o as V2)[0] * s, (o as V2)[1] * s] as V2, ha: ha as number, ho: ho as number }))), f = sides.reduce((p, q) => (q.o[0] > p.o[0] ? q : p)), mid = [x! + f.o[0] * (f.ho + 0.04), z! + f.o[1] * (f.ho + 0.04)] as const, along = [f.o[1], -f.o[0]] as const; if (f.ha > 2) facade(b, { left: [mid[0] - along[0] * f.ha, mid[1] - along[1] * f.ha], right: [mid[0] + along[0] * f.ha, mid[1] + along[1] * f.ha], from: y! - hy, top: y! + hy, seed: Math.round(-x! * 10) }); }
  }
  for (const [px, pz, turn, high] of [[-179 + 1.7, -8.3, 90, 16], [-179, -8.3 - 1.7, 180, 16]] as const) b.draw('pipes', [px, 252, pz], turn, { seed: turn, high });
  b.draw('climber', [-175.72, 252, -8.9], 90, { seed: 12, wide: 2.6, high: 1.4 }); b.draw('sign', [-177.3, 256.8, -7.4], 90, { seed: 14, high: 2.2, open: true });
}

function also(b: Block): void {
  again(b);
  // the blocks' own bodies, behind their fronts, with a roof one can look down on
  const core = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): void => { b.walls.box([x0, y0, z0], [x1, y1 - 0.21, z1], WALL, { skip: 'Yy' }); b.walls.box([x0 - 1.4, y1 - 0.2, z0 - 1.4], [x1 + 1.4, y1 + 0.02, z1 + 1.4], ROOF, { skip: 'y' }); };
  core(-161.2, -152.5, -16.3, -6.3, FOOT - 0.9, TOPS.low); core(-171.4, -164.1, 6, 16.6, FOOT - 0.1, TOPS.low); core(-172.8, -164.4, -17.7, -6.3, TOPS.homes, TOPS.low);
  core(-195, -187.7, 4.9, 16.6, FOOT - 0.1, TOPS.high); core(-195, -187.7, -18, -6.3, FOOT - 0.1, TOPS.high);
  for (const [x, z, y] of [[-157, -12, TOPS.low], [-168.6, 10, TOPS.low], [-168.6, -12, TOPS.low], [-190.5, 10, TOPS.high], [-190.5, -12, TOPS.high]] as const) { b.draw('cistern', [x - 2, y, z + 2], 0, { seed: Math.round(-x) }); b.draw('aerial', [x + 2.4, y, z - 3], 0, { seed: Math.round(-x) + 1 }); }
  // the cooks on the low roofs, right under the rails: from here the bowls go up to a train that has stopped
  for (const [x, z, turn, seed] of ROOFS) { const y = TOPS.low + 0.02; b.draw('stall', [x, y, z], turn, { seed, wide: 3, bare: true, out: 1.05 }); b.draw('awning', [x, y + 2.9, z], turn, { seed, wide: 3.6, reach: 2.3 }); b.walls.lamp({ at: [x + Math.sin(turn * RAD) * 0.9, y + 2.1, z + Math.cos(turn * RAD) * 0.9], colour: [1, 0.66, 0.34], power: 26, reach: 8, kind: 'lamp' }); b.draw('gas', [x + 2.1, y, z], turn, { seed }); b.draw('crates', [x - 2.2, y, z], turn + 8, { seed }); }
  for (const [i, [a, c]] of ([[[-171.6, 272.4, -7], [-171.6, 272.2, 6]], [[-166, 272.6, -7], [-159.6, 272.3, -7]], [[-164.8, 272.4, 5.4], [-154, 272.6, -6.6]]] as const).entries()) b.draw('lanterns', [...a], 0, { seed: 70 + i, to: [c[0] - a[0], c[1] - a[1], c[2] - a[2]], open: true });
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
  // paving wherever one can go beside the walk itself: the yard, the square, the lanes
  const floor = (x0: number, z0: number, x1: number, z1: number, y = FOOT - 0.012): void => { b.walls.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], GROUND); };
  floor(-186, -6, -161.5, 4.6); floor(-187.7, 4.6, -171.4, 23); floor(-196, -6, -186, 4.6); floor(-187.7, -18, -172.4, -6); floor(-161.5, -6, -150, 4.6); floor(-164, -20.5, -152.5, -16.3);
  b.walls.quad([-184.4, FOOT - 0.014, -15.4], [-166.4, FOOT - 0.014, -17.6], [-153.6, FOOT - 0.014, -36.4], [-175.6, FOOT - 0.014, -41.5], GROUND);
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
  // the cooks
  for (const [i, s] of STANDS.entries()) {
    const seed = 60 + i * 7; b.draw('stall', at(s, 0, 0), s.turn, { seed, wide: s.wide, bare: true, out: 1.05 }); b.draw('awning', at(s, 0, -0.25, 2.9), s.turn, { seed, wide: s.wide + 0.7, reach: 2.3 });
    b.walls.lamp({ at: at(s, 0, 0.9, 2.1), colour: [1, 0.66, 0.34], power: 26, reach: 8, kind: 'lamp' });
    b.draw('gas', at(s, s.wide / 2 + 0.3, 0.3), s.turn, { seed }); b.draw(i % 2 ? 'crates' : 'basket', at(s, -s.wide / 2 - 0.45, 0.45), s.turn + 10, { seed });
  }
  for (const [x, z, turn] of [[-159.2, -21.9, -118], [-154.6, -29.3, -125], [-186.2, 19.4, 130]] as const) b.draw('lampPost', [x, FOOT, z], turn, { seed: 3, open: true });
  for (const [name, x, z, turn, seed] of [['cart', -162, -36.4, 40, 2], ['cart', -188.2, -1.2, 80, 5], ['crates', -172.2, 1.6, 0, 4], ['crates', -174.6, -19.8, 20, 7], ['pot', -161.9, -19.2, 0, 3], ['pot', -152, -19.2, 0, 6], ['carton', -188.6, 3.4, 30, 9], ['gas', -164.6, 3.7, 0, 8]] as const) b.draw(name, [x, FOOT, z], turn, { seed });
}

export async function load(_asked: Asked): Promise<Looks> {
  const { look, things, solids, lamps } = streetLook(PLAN, also), all = [...things];
  if (typeof document !== 'undefined') {
    const props = await openKitchen(), g = new Green();
    for (const s of STANDS) s.cooks.forEach((name, i) => { const n = s.cooks.length, a = (i - (n - 1) / 2) * (s.wide / n), rail = name === 'wok-rail'; g.at(at(s, a, rail ? 0.1 : 0.5, rail ? 1.5 : 0.76), s.turn, () => props.put(g, name, { dirt: 0.6 })); });
    for (const [x, z, turn] of ROOFS) for (const [a, name] of [[-0.8, 'boiler'], [0.7, 'steamer']] as const) g.at([x + Math.cos(turn * RAD) * a + Math.sin(turn * RAD) * 0.5, TOPS.low + 0.78, z - Math.sin(turn * RAD) * a + Math.cos(turn * RAD) * 0.5], turn, () => props.put(g, name, { dirt: 0.6 }));
    for (const s of STANDS.filter((_, i) => i % 2 === 0)) g.at(at(s, s.wide / 2 + 0.9, 0.5), s.turn + 20, () => props.put(g, 'barrel-stove', { dirt: 0.7 }));
    const m: THREE.Mesh = props.mesh(g); m.castShadow = m.receiveShadow = true; all.push(m);
  }
  // (the city's own walls are solid already: only what stands on the ground is added)
  const stalls = STANDS.map((s) => { const [x, , z] = at(s, 0, 0.5), h = s.turn * RAD / 2; return { x, y: FOOT + 0.5, z, hx: s.wide / 2, hy: 0.5, hz: 0.5, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }; });
  // and the cooks' houses, which the city doesn't have
  const houses = PLAN.fronts.filter((f) => f.id.startsWith('cooks')).map((f) => { const dx = f.right[0] - f.left[0], dz = f.right[1] - f.left[1], l = Math.hypot(dx, dz), h = Math.atan2(-dz, dx) / 2, o = [dz / l, -dx / l] as const; return { x: (f.left[0] + f.right[0]) / 2 + o[0] * 1, y: (FOOT + f.top) / 2, z: (f.left[1] + f.right[1]) / 2 + o[1] * 1, hx: l / 2, hy: (f.top - FOOT) / 2, hz: 1, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, tone: 'wall' as const }; });
  // (the gate's east wall stands 1.1 m further in than in the city's file of 910b377b: so it is drawn since then)
  const gate = { x: -165.12, y: FOOT + 2.5, z: -10.4, hx: 4.6, hy: 2.6, hz: 0.68, rot: { x: 0, y: Math.sin(65 * RAD / 2), z: 0, w: Math.cos(65 * RAD / 2) }, tone: 'wall' as const };
  const train = new Passing(); all.push(train.group);
  return { look, things: all, solids, lamps, ground: { solids: [...stalls, ...houses, gate] }, draw: (dt) => train.step(dt), end: () => train.end() };
}
