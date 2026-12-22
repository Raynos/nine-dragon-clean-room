// What the night market has besides mission 1's hall: a trader's table by the way in, a corner to play in and a quiet walk along the light well, both
// passages with their shops, and one gap in the northern row from which one looks out over the gorge. Only the stall he fell through is still a heap.
import * as THREE from 'three/webgpu';
import type { Solid } from '../core/place';
import { HALL } from '../kit/wreck-hall';
import { openLane, type LaneName } from '../look/catalogue/lane';
import { layLuggage, type LaidPiece } from '../look/catalogue/luggage';
import { openNightMarket, type NightMarketName } from '../look/catalogue/night-market';
import { LAID, STANDS, marketProps } from '../look/catalogue/market-props';
import { Green } from '../look/green/green';
import { Block, type Ask, type PartName } from '../look/kit/block';
import { TABLE } from '../look/market/hall';
import { marketBetween } from '../look/market/market';
import type { NightMarket } from '../look/market/place';
import { printed, type PrintName } from '../look/market/prints';
import { uniform } from '../look/tsl';
import type { Lamp, V3 } from '../look/parts/shape';

/** by their numbers in the hall's list, from 1: the heap under the sign; the gap to look out of; the trader's place */
export const HEAP = 1, GAP = 8, TRADER = 9;
const RAD = Math.PI / 180, WARM: Lamp['colour'] = [1, 0.66, 0.34], COLD: Lamp['colour'] = [0.75, 0.95, 1];
const IRON = { scan: 'plain', tint: [0.03, 0.032, 0.035], wet: 0.8 } as const;

/** out of the art branch: what stands along the quiet walk and in the passages. `turn` 0 looks south, 90 east */
const THINGS: readonly { name: LaneName; at: V3; turn: number; paint?: string; solid?: readonly [hx: number, high: number, hz: number] }[] = [
  // the walk along the light well, its things against the shops' backs
  { name: 'altar', at: [1.5, 0, 13.36], turn: 0, solid: [0.32, 0.9, 0.21] }, { name: 'kumquat-pot', at: [0.75, 0, 13.5], turn: 20, solid: [0.3, 1, 0.3] }, { name: 'kumquat-pot', at: [2.2, 0, 13.5], turn: 200, solid: [0.3, 1, 0.3] },
  { name: 'bicycle', at: [8.1, 0, 13.45], turn: 4, solid: [0.9, 1, 0.2] }, { name: 'letter-boxes', at: [10.2, 1.25, 13.12], turn: 0 }, { name: 'meter', at: [11.2, 1.5, 13.12], turn: 0 }, { name: 'freight-crate', at: [12, 0, 13.45], turn: 6, solid: [0.35, 0.8, 0.24] }, { name: 'jar-crate', at: [12, 0.41, 13.45], turn: -8 },
  { name: 'camellia-pot', at: [13.4, 0, 14.4], turn: 0, solid: [0.3, 1, 0.3] }, 
  // the passage to the east hall, and its shop
  { name: 'awning', at: [22.68, 2.62, 10], turn: -90, paint: 'ochre' }, { name: 'kumquat-pot', at: [22.3, 0, 8.75], turn: 0, solid: [0.3, 1, 0.3] }, { name: 'letter-boxes', at: [16.2, 1.25, 8.32], turn: 0 },
  // the two in the west
  { name: 'awning', at: [-13.68, 2.62, 10], turn: 90 }, { name: 'tea-plaque', at: [-9.2, 2.5, 8.32], turn: 0 }, { name: 'meter', at: [-7.2, 1.5, 8.32], turn: 0 }, { name: 'camellia-pot', at: [-13.3, 0, 8.8], turn: 0, solid: [0.3, 1, 0.3] },
  { name: 'awning', at: [-15.68, 2.62, 0], turn: 90, paint: 'grey' }, { name: 'wheel-sign', at: [-11.4, 2.5, 1.68], turn: 180 },
];
/** what one comes to look at: kites and lanterns by the way to the stair street, goldfish by the tea, masks, birds and a shadow play in the east */
const SHOWS: readonly { name: NightMarketName; at: V3; turn: number; paint?: string; solid?: readonly [hx: number, high: number, hz: number] }[] = [
  { name: 'kite-stall', at: [-9.9, 0, -1.22], turn: 0, solid: [1.3, 2, 0.4] }, { name: 'night-sign', at: [-6.2, 2.75, 1.69], turn: 180, paint: 'red' }, { name: 'snack-lantern', at: [-14.2, 2.2, -1.69], turn: 0 },
  { name: 'goldfish', at: [-9.6, 0, 8.76], turn: 0, solid: [0.7, 1.5, 0.38] }, { name: 'lantern-rack', at: [-6.9, 0, 11.4], turn: 180, solid: [0.7, 2, 0.24] }, { name: 'night-sign', at: [-5.3, 2.75, 8.32], turn: 0, paint: 'green' }, { name: 'snack-lantern', at: [-12.4, 2.2, 8.32], turn: 0 },
  { name: 'snack-lantern', at: [-7.4, 2.3, -1.69], turn: 0 }, { name: 'snack-lantern', at: [-12.4, 2.3, 1.69], turn: 180 }, { name: 'snack-lantern', at: [-9.2, 2.3, 11.69], turn: 180 }, { name: 'snack-lantern', at: [16.6, 2.3, 11.69], turn: 180 }, { name: 'sand-pail', at: [15.2, 0, 11.4], turn: 180 }, { name: 'sand-pail', at: [15.6, 0, 11.42], turn: 160 },
  { name: 'mask-cabinet', at: [17.9, 0, 8.5], turn: 0, solid: [0.66, 2.1, 0.17] }, { name: 'masks', at: [17.9, 0.225, 8.5], turn: 0 }, { name: 'shadow-screen', at: [18.2, 0, 11.45], turn: 180, solid: [1.04, 1.8, 0.2] }, { name: 'bird-cages', at: [20.6, 0, 11.25], turn: 180, solid: [0.47, 1.6, 0.38] }, { name: 'night-sign', at: [15.6, 2.75, 8.32], turn: 0 }, { name: 'snack-lantern', at: [20.6, 2.2, 8.32], turn: 0 },
  { name: 'snack-lantern', at: [-0.6, 2.2, 13.1], turn: 0 }, { name: 'snack-lantern', at: [5.4, 2.2, 13.1], turn: 0 }, { name: 'lantern-rack', at: [-1.2, 0, 13.4], turn: 0, solid: [0.7, 2, 0.24] },
];
/** the light of what glows, on the floor and the walls round it. (Hung high: lower, each stood as a star in the shop's pane at the end) */
const GLOWS: readonly Lamp[] = [
  { at: [-6.2, 2.2, 0.9], colour: [1, 0.2, 0.22], power: 40, reach: 7, kind: 'sign' }, { at: [-9.9, 2.5, 0.2], colour: WARM, power: 95, reach: 8, kind: 'lamp' }, { at: [-7.2, 1.6, 10.7], colour: [1, 0.5, 0.2], power: 60, reach: 7, kind: 'lamp' }, { at: [-9.6, 3, 9.6], colour: [0.5, 0.9, 1], power: 60, reach: 7, kind: 'lamp' },
  { at: [17.9, 3, 9.9], colour: WARM, power: 95, reach: 8, kind: 'lamp' }, { at: [18.2, 1.2, 10.8], colour: [1, 0.72, 0.4], power: 35, reach: 5, kind: 'lamp' }, { at: [20.6, 3, 10.3], colour: WARM, power: 60, reach: 6, kind: 'lamp' }, { at: [-1.2, 1.4, 14.1], colour: [1, 0.5, 0.2], power: 18, reach: 5, kind: 'lamp' },
];
/** the trader's table, seen from the aisle: x along it to his left, z towards the buyer from its back */
const WARES: readonly { name: LaidPiece['name']; at: readonly [x: number, y: number, z: number]; turn: number; paint?: string }[] = [
  { name: 'suitcase', at: [-0.82, 0, 0.36], turn: 4, paint: 'brown' }, { name: 'valise', at: [-0.8, 0.193, 0.36], turn: -7, paint: 'black' }, { name: 'satchel', at: [-0.8, 0, 0.76], turn: 8, paint: 'brown' }, { name: 'long-case', at: [0.1, 0, 0.27], turn: 0 }, { name: 'kitbag', at: [-0.22, 0, 0.72], turn: -12, paint: 'olive' },
  { name: 'shoulder-bag', at: [0.36, 0, 0.72], turn: 6, paint: 'oxblood' }, { name: 'cane-case', at: [0.9, 0, 0.32], turn: -5, paint: 'dark' }, { name: 'bundle', at: [0.88, 0.215, 0.32], turn: 14, paint: 'red' }, { name: 'parcels', at: [0.88, 0, 0.75], turn: -10 },
];
/** painted boards: on the red ones over the passages' shops, and by the corner where they play */
const BOARDS: readonly { name: PrintName; at: V3; turn: number; big?: number }[] = [
  { name: 'buns', at: [22.7, 2.36, 11.45], turn: -90 }, { name: 'tea', at: [-13.7, 2.3, 11.35], turn: 90 }, { name: 'noodles', at: [-15.7, 1.9, 1.5], turn: 90, big: 1.2 }, { name: 'knives', at: [-6.4, 1.75, -1.68], turn: 0 }, { name: 'snacks', at: [-2.12, 2.1, 12.6], turn: -90 }, { name: 'fish', at: [15.4, 1.9, 11.68], turn: 180 },
];

const box = (x: number, z: number, hx: number, high: number, hz: number, y = 0): Solid => ({ tone: 'wall', x, y: y + high / 2, z, hx, hy: high / 2, hz });

export async function dressed(): Promise<NightMarket> {
  const m = await marketBetween(), { look, states, ground, solids, lamps } = m, b = Object.assign(new Block(), { goods: look.goods, awnings: look.awnings, leaves: look.green, washing: look.cloth }), s = b.walls;
  const put = (part: PartName, x: number, z: number, turn = 0, o: Partial<Ask> = {}, y = 0): void => b.draw(part, [x, y, z], turn, { seed: Math.round(Math.abs(x * 31 + z * 57)) + 1, ...o });
  // the stalls are whole again, but for the heap; two are gone altogether
  for (const [i, q] of HALL.stalls.entries()) { const n = i + 1; if (n === GAP || n === TRADER) { states.add(`stall ${n}`, 'gone', () => {}); states.show(`stall ${n}`, 'gone'); if (n === GAP) continue; } else states.show(`stall ${n}`, n === HEAP ? 'broken' : 'whole'); ground.solids.push(box(q.at.x, q.at.z, q.hx, n === HEAP ? 0.6 : 1, q.hz)); }
  states.show('roof west', 'up', true); states.show('roof east', 'up', true); states.show('tank', 'whole'); m.grille(true, true);
  // the trader's table: its back is on the south side
  const { at: his } = HALL.stalls[TRADER - 1], back = his.z + TABLE.deep / 2; put('stall', his.x, back, 180, { seed: 96, wide: TABLE.wide, out: TABLE.deep + 0.1, bare: true });
  // the corner to play in: a wire over the table; and lamps on brackets along the walk, for whoever goes there
  s.tube([[-4.9, 3.5, 13.3], [-3.5, 3.38, 13.3], [-2.1, 3.5, 13.3]], 0.014, IRON, 5); lamps.push({ at: [-3.55, 1.75, 13.3], colour: WARM, power: 26, reach: 5, kind: 'lamp' });
  for (const [x, cold] of [[1.5, 0], [8.8, 0], [12.4, 1]] as const) { s.tube([[x, 3.1, 13.1], [x, 3.25, 13.35], [x, 3.2, 13.75], [x, 3.02, 13.8]], 0.018, IRON, 6); s.box([x - 0.16, 2.92, 13.64], [x + 0.16, 3.02, 13.96], { scan: 'plain', tint: [0.03, 0.1, 0.07], wet: 0.9 }, { bevel: 0.03 }); s.box([x - 0.05, 2.86, 13.75], [x + 0.05, 2.92, 13.85], { scan: 'plain', tint: cold ? [0.8, 0.95, 1] : [1, 0.74, 0.42], glow: 0.8 }); lamps.push({ at: [x, 2.7, 13.8], colour: cold ? COLD : WARM, power: 30, reach: 8, kind: 'lamp' }); }
  // (the lamp by the western passage burns the white tiles beside it out, seen from this darker side)
  for (const [i, l] of lamps.entries()) if (Math.hypot(l.at[0] + 3.5, l.at[2] - 10.6) < 0.3) lamps[i] = { ...l, power: l.power * 0.35 };
  for (const [x, z, t] of [[13.55, 12.4, 90]] as const) put('crates', x, z, t);
  (look.shapes as Record<string, typeof s>).peace = s; m.lamps.push(...s.lamps, ...GLOWS);

  // (the lens stays out from between the cloths on their line in the lane, and out of the trader's wares)
  m.lens.push(box(4.5, 9.2, 1.9, 2, 0.1, 1.1));

  const lane = await openLane(), g = new Green();
  for (const { name, at, turn, paint, solid } of THINGS) { g.at(at, turn, () => lane.put(g, name, { near: 1, ...(paint ? { paint } : {}) })); if (solid) ground.solids.push({ ...box(at[0], at[2], solid[0], solid[1], solid[2], at[1]) }); }
  const night = await openNightMarket(), n = new Green();
  for (const { name, at, turn, paint, solid } of SHOWS) { n.at(at, turn, () => night.put(n, name, { near: 1, ...(paint ? { paint } : {}) })); if (solid) ground.solids.push(box(at[0], at[2], ...solid)); }
  const wares = await layLuggage(WARES.map(({ at: [x, y, z], turn, ...w }) => ({ ...w, at: [his.x - x, 0.75 + y, back - z] as V3, turn: turn + 180 })));
  const prints = [...m.prints, ...BOARDS.map(({ name, at, turn, big = 1 }) => ({ name, at: new THREE.Matrix4().makeRotationY(turn * RAD).scale(new THREE.Vector3(big, big, big)).setPosition(...at) }))];
  const power = uniform(1), [signs, props] = await Promise.all([printed(prints, power), marketProps(STANDS, LAID)]); states.takes(props.kept);
  ground.solids.push(...props.solids.map(({ yaw, ...q }): Solid => ({ tone: 'wall', ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }))); solids.push(...props.solids);
  const things: THREE.Object3D[] = [signs, props.mesh, lane.mesh(g), night.mesh(n), wares.mesh];
  return Object.assign(m, { things, draw(_dt: number, light: { readonly lit?: number }) { power.value = light.lit ?? 1; } });
}
