// The Drowned Market as the city calls it when he comes near (src/zone/city/district.ts): the foot of the Drum in mission 4's own surfaces,
// and what stands in it (hall.ts). The walls come from the loaded city itself (drum.json, made by tools/zone/drum.py).
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { stall } from '../../one/m4/drum';
import { Set4 } from '../../one/m4/build';
import { P, type Paint } from '../../one/m4/paints';
import { tableLamp } from '../../life/table-look';
import type { Lamp } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { SIDES, bridge } from './bridge';
import { climbs } from './climb';
import { cloths } from './cloths';
import { edges } from './edges';
import { CARDS } from './finds';
import drum from './drum.json';
import { furnish, loose, market, pillars, type Left } from './furnish';
import { hung } from './hung';
import { neon } from './neon';
import { pool } from './pool';
import { home, homes, ring } from './ring';
import { tankFrames, tankGlass } from './tanks';
import { AT, TURN, round } from './where';
import { zone } from './zone';

type Row = readonly (number | readonly number[])[];
const RAD = Math.PI / 180;
/** the city's own walls, pillars, boards and stairs, clothed. They are solid already */
function walls(s: Set4): void {
  const { shape } = s;
  for (const [x, y, z, l, h, w, deg, arch] of drum.boxes as unknown as [number, number, number, number, number, number, number, (readonly number[])?][]) {
    const low = y - h / 2, board = l === 5.4 && h === 1.5, floor = l > 30; if (floor || board && Math.abs(x) < 1) continue;
    const paint: Paint = board ? P.counter : { scan: low < 6 ? 'concrete-stained' : 'concrete-dark', tint: low < 6 ? [0.8, 0.78, 0.72] : [0.6, 0.59, 0.55], grime: 0.85, wet: low < 3 ? 0.6 : 0.25 };
    shape.at([x, y, z], deg, () => {
      if (!arch) { shape.box([-l / 2, -h / 2, -w / 2], [l / 2, h / 2, w / 2], paint, h > 1 && low < 16 ? { bevel: 0.03 } : undefined); return; }
      const [half, tall] = arch as readonly [number, number]; shape.box([-l / 2, -h / 2, -w / 2], [-half, h / 2, w / 2], paint); shape.box([half, -h / 2, -w / 2], [l / 2, h / 2, w / 2], paint); shape.box([-half, -h / 2 + tall, -w / 2], [half, h / 2, w / 2], paint);
    });
    if (board) stall(s, x, y, z, l, h, w, deg);
    // (a wall with an arch shades beside and over its opening: else the evening sun comes through all of it)
    if (arch) {
      const [half, tall] = arch as readonly [number, number], c = Math.cos(deg * RAD), n = Math.sin(deg * RAD), part = (x0: number, x1: number, y0: number, y1: number): void => { const m = (x0 + x1) / 2; s.light.push({ x: x + m * c, y: y + (y0 + y1) / 2, z: z - m * n, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: w / 2, yaw: deg * RAD }); };
      if (l / 2 - half > 0.05) { part(-l / 2, -half, -h / 2, h / 2); part(half, l / 2, -h / 2, h / 2); } if (h - tall > 0.05) part(-half, half, -h / 2 + tall, h / 2);
    } else if (h > 3 && w > 1) s.light.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, yaw: deg * RAD });
  }
  for (const [ax, ay, az, bx, by, bz, n, deep, wide] of drum.flights as unknown as number[][]) {
    const deg = Math.atan2(bx! - ax!, bz! - az!) / RAD, rise = (by! - ay!) / (n! - 1);
    for (let i = 0; i < n!; i++) { const k = i / (n! - 1); shape.at([ax! + (bx! - ax!) * k, ay! + (by! - ay!) * k, az! + (bz! - az!) * k], deg, () => shape.box([-wide! / 2, -rise, -deep! / 2 - 0.02], [wide! / 2, 0, deep! / 2 + 0.02], P.stone)); }
  }
  for (const [ax, ay, az, bx, by, bz, high] of drum.rails as unknown as number[][]) {
    const up = high! / 2 - 0.03; for (const d of [up, 0]) shape.tube([[ax!, ay! + d, az!], [bx!, by! + d, bz!]], 0.022, P.iron);
    for (let k = 0; k <= 4; k++) { const f = k / 4, x = ax! + (bx! - ax!) * f, y = ay! + (by! - ay!) * f, z = az! + (bz! - az!) * f; shape.tube([[x, y - up - 0.05, z], [x, y + up, z]], 0.016, P.iron); }
  }
}
/** low light on the walls behind the ring, so that pillars and stairs stand before something */
function lights({ shape }: Set4): void {
  // (cold light from the shaft over the hall's middle: without it whoever fights there is a black shape before the tanks. It says 'room', so it doesn't lie in the water)
  for (let k = 0; k < 5; k++) { const [x, z] = round(k * 72 + 36, 6.5); shape.lamp({ at: [x, 3.9, z], colour: [.42, .8, 1], power: 40, reach: 11, kind: 'room' }); }
  for (let k = 0; k < 9; k++) { const [x, z] = round(k * 40 + 20, 32); shape.lamp({ at: [x, 2.4, z], colour: k % 3 === 1 ? [0.2, 0.9, 0.82] : k % 3 === 2 ? [1, 0.2, 0.42] : [1, 0.55, 0.28], power: 13, reach: 13, kind: 'lamp' }); } }
/** While the market is held: in every third bay of the wall a shop with somebody's rooms over it, its sill in the water. None near the noodle
 *  bar, the stairs and the flood gates, and none in mission 4, when the lights are cut */
function trade(s: Set4): void {
  for (let k = 2; k < 32; k += 3) {
    const deg = k * 11.25 + 5.625; if ([0, 180, ...ARCHES].some((a) => Math.abs(((deg - a + 540) % 360) - 180) < (a === 180 ? 24 : 11))) continue;
    const [x, z] = round(deg, 30.45), half = (deg * RAD) / 2; s.shape.at([x, 0, z], deg + 180, () => home(s, deg, k % 2 ? 10.2 : 7.2, 60 + k));
    s.solids.push({ x, y: 4, z, hx: 2.1, hy: 4, hz: 0.5, rot: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, tone: 'wall' });
  }
}
/** The three arches in the hall's wall lead to no floor: each has a flood gate of steel, let down to the water */
const ARCHES = [-118.1, -129.4, 61.9];
function gates(s: Set4): void {
  for (const deg of ARCHES) {
    const [x, z] = round(deg, 42.6), half = ((deg + 180) * RAD) / 2, steel: Paint = { ...P.iron, tint: [0.5, 0.42, 0.36], grime: 1, wet: 0.5 };
    s.shape.at([x, 0, z], deg + 180, () => {
      s.shape.box([-2.7, -0.3, -0.08], [2.7, 7, 0.08], steel); for (let k = 0; k < 6; k++) s.shape.box([-2.6, 0.5 + k * 1.15, 0.08], [2.6, 0.68 + k * 1.15, 0.24], P.iron); for (const u of [-2.55, 0, 2.55]) s.shape.box([u - 0.1, -0.3, 0.08], [u + 0.1, 7, 0.2], P.iron);
      s.shape.tube([[-1.2, 6.9, 0.3], [-1.2, 9.6, 0.3]], 0.05, P.iron); s.shape.tube([[1.2, 6.9, 0.3], [1.2, 9.6, 0.3]], 0.05, P.iron); s.shape.lamp({ at: [0, 3.4, 1.4], colour: [1, 0.55, 0.28], power: 5, reach: 6, kind: 'lamp' });
    });
    s.solids.push({ x, y: 3.4, z, hx: 2.7, hy: 3.7, hz: 0.2, rot: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, tone: 'wall' });
  }
}
/** behind the walls, so that no daylight comes through their joints */
function shell(s: Set4): void {
  for (let k = 0; k < 32; k++) {
    const deg = k * 11.25, [x, z] = round(deg, 46.6);
    s.shape.at([x, 0, z], deg, () => s.shape.box([-4.7, -2, -0.1], [4.7, 38, 0.1], P.black)); s.light.push({ x, y: 18.4, z, hx: 4.7, hy: 20.4, hz: 0.1, yaw: deg * RAD });
  }
}
const turned = (b: Solid): Solid => { const q = b.rot ?? { x: 0, y: 0, z: 0, w: 1 }, h = (TURN * RAD) / 2, a = Math.atan2(q.y, q.w) + h; return { ...b, x: b.z, z: -b.x, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }; };
/** what it is made of, in the order of building */
const PARTS: readonly ((s: Set4) => void)[] = [
  (s) => { walls(s); shell(s); gates(s); }, (s) => { market(s, true); pillars(s); neon(s); tankFrames(s); cloths(s); lights(s); }, trade, (s) => { ring(s); bridge(s); edges(s, drum.rails as unknown as number[][], SIDES); }, ...[0, 1, 2, 3].map((k) => (s: Set4) => homes(s, k)), climbs, hung,
];
/** Every part has a shape of its own, with a pause after it: all in one go held the game up for seconds as he came near */
const pause = (): Promise<void> => new Promise((done) => { setTimeout(done, 16); });
/** the lamp over the card table: the look's lamps are told from the hall's middle */
const cards = (): Lamp => { const l = tableLamp(CARDS.spot); return { ...l, at: [l.at[0] - AT.x, l.at[1] - AT.y, l.at[2] - AT.z] }; };
export async function load({ phone }: Asked): Promise<Looks> {
  let left: Left = { tables: [], loads: [] }; const all = new THREE.Group(), sets: Set4[] = []; all.rotation.y = TURN * RAD;
  for (const part of [(s: Set4): void => { left = furnish(s); }, ...PARTS]) { const s = new Set4(); s.shape.at([0, 0, 0], TURN, () => part(s)); sets.push(s); await pause(); }
  all.add(...await loose(left), await tankGlass(), pool(46.5, 0.02, sets.flatMap((s) => s.shape.lamps), AT, phone));
  return { at: AT, look: { shapes: Object.fromEntries(sets.map((s, i) => [`part ${i}`, s.shape])) }, things: [all], lamps: [...sets.flatMap((s) => s.shape.lamps), cards()], solids: sets.flatMap((s) => s.light.map((b) => ({ ...b, x: b.z, z: -b.x, yaw: (b.yaw ?? 0) + TURN * RAD }))), ground: { solids: sets.flatMap((s) => s.solids.map(turned)) }, zone };
}
