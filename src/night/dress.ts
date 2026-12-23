// What the night market has besides mission 1's hall: a trader's table by the way in, a corner to play in and a quiet walk along the light well, both
// passages with their shops, and one gap in the northern row from which one looks out over the gorge. Only the stall he fell through is still a heap.
import { TRADER, box, hall } from './hall';
import { wayUp } from './way-up';
import card from '../../districts/night-market/place.json';
import { leads, type WayOut } from '../zone/open/ways';
import * as THREE from 'three/webgpu';
import { between } from '../core/breath';
import type { Solid } from '../core/place';
import { HALL } from '../kit/wreck-hall';
import { openLane, type LaneName } from '../look/catalogue/lane';
import { layLuggage, type LaidPiece } from '../look/catalogue/luggage';
import { openNightMarket, type NightMarketName } from '../look/catalogue/night-market';
import { LAID, STANDS, marketProps } from '../look/catalogue/market-props';
import type { Kept } from '../look/market/states';
import { Green } from '../look/green/green';
import { TABLE } from '../look/market/hall';
import { marketBetween } from '../look/market/market';
import type { NightMarket } from '../look/market/place';
import { printed, type Print, type PrintName } from '../look/market/prints';
import { uniform } from '../look/tsl';
import type { Shape, V3 } from '../look/parts/shape';

export { GAP, HEAP, TRADER } from './hall';
const RAD = Math.PI / 180;


/** out of the art branch: what stands along the quiet walk and in the passages. `turn` 0 looks south, 90 east */
const THINGS: readonly { name: LaneName; at: V3; turn: number; paint?: string; solid?: readonly [hx: number, high: number, hz: number] }[] = [
  // on the pillars
  { name: 'meter', at: [5.14, 1.45, 4.75], turn: 90 }, { name: 'letter-boxes', at: [3.86, 1.35, 5.05], turn: -90 }, { name: 'meter', at: [3.86, 1.5, -4.8], turn: -90 },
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
/** the trader's table, seen from the aisle: x along it to his left, z towards the buyer from its back */
const WARES: readonly { name: LaidPiece['name']; at: readonly [x: number, y: number, z: number]; turn: number; paint?: string }[] = [
  { name: 'suitcase', at: [-0.82, 0, 0.36], turn: 4, paint: 'brown' }, { name: 'valise', at: [-0.8, 0.193, 0.36], turn: -7, paint: 'black' }, { name: 'satchel', at: [-0.8, 0, 0.76], turn: 8, paint: 'brown' }, { name: 'long-case', at: [0.1, 0, 0.27], turn: 0 }, { name: 'kitbag', at: [-0.22, 0, 0.72], turn: -12, paint: 'olive' },
  { name: 'shoulder-bag', at: [0.36, 0, 0.72], turn: 6, paint: 'oxblood' }, { name: 'cane-case', at: [0.9, 0, 0.32], turn: -5, paint: 'dark' }, { name: 'bundle', at: [0.88, 0.215, 0.32], turn: 14, paint: 'red' }, { name: 'parcels', at: [0.88, 0, 0.75], turn: -10 },
];
/** painted boards: on the red ones over the passages' shops, and by the corner where they play */
const BOARDS: readonly { name: PrintName; at: V3; turn: number; big?: number }[] = [
  { name: 'tea', at: [4.5, 2.5, 5.645], turn: 0, big: 1.3 }, { name: 'buns', at: [4.5, 2.65, 4.355], turn: 180, big: 1.4 }, { name: 'noodles', at: [5.145, 2.75, 5.1], turn: 90, big: 1.2 },
  { name: 'buns', at: [22.7, 2.36, 11.45], turn: -90 }, { name: 'tea', at: [-13.7, 2.3, 11.35], turn: 90 }, { name: 'noodles', at: [-15.7, 1.9, 1.5], turn: 90, big: 1.2 }, { name: 'knives', at: [-6.4, 1.75, -1.68], turn: 0 }, { name: 'snacks', at: [-2.12, 2.1, 12.6], turn: -90 }, { name: 'fish', at: [15.4, 1.9, 11.68], turn: 180 },
];

/** the noodle cart stands further out than in mission 1, so that somebody can stand behind it, and no stool where he eats; before the fish tank one with nothing on it, for the errand */
export const HERE = [...STANDS.filter((q) => !(q.name === 'stool' && q.at[0] === 9.75) && !(q.name === 'folding-chair' && q.at[0] === 5.1)), { name: 'stool', at: [3.2, 0, 6.42], turn: 10, paint: 'green' } as (typeof STANDS)[number]].map((q) => (q.name === 'noodle-cart' || q.name === 'soup-boiler' ? { ...q, at: [q.at[0], q.at[1], q.at[2] - 0.65] as const } : q));

/** the way to the square, of those in the place's data */
const UP = (card.ways as readonly WayOut[]).find((w) => w.id === card.up.way);

/** What is laid and hung in the hall out of the art catalogue, and its painted signs. `hung`: those of the hall itself, which may still be on their way from the worker. `feet` and `shade`: what of it stops feet, and light.
 *  `kept`: what lies on the stalls, in parts called `stall 5: whole` */
export async function laid(hung: readonly Print[] | Promise<readonly Print[]>): Promise<{ things: THREE.Object3D[]; feet: Solid[]; shade: NightMarket['solids']; kept: Kept; power: { value: number } }> {
  const { at: his } = HALL.stalls[TRADER - 1], back = his.z + TABLE.deep / 2, feet: Solid[] = [];
  const [lane, night, wares, props, painted] = await Promise.all([openLane(), openNightMarket(), layLuggage(WARES.map(({ at: [x, y, z], turn, ...w }) => ({ ...w, at: [his.x - x, 0.75 + y, back - z] as V3, turn: turn + 180 }))), marketProps(HERE, LAID), hung]);
  // (a piece of it in every picture: he walks about on the square meanwhile)
  const g = new Green(), n = new Green(), meshes = await between((function* (): Generator<undefined, THREE.Object3D[]> {
    for (const { name, at, turn, paint, solid } of THINGS) { g.at(at, turn, () => lane.put(g, name, { near: 1, ...(paint ? { paint } : {}) })); if (solid) feet.push(box(at[0], at[2], solid[0], solid[1], solid[2], at[1])); yield; }
    for (const { name, at, turn, paint, solid } of SHOWS) { n.at(at, turn, () => night.put(n, name, { near: 1, ...(paint ? { paint } : {}) })); if (solid) feet.push(box(at[0], at[2], ...solid)); yield; }
    const a = lane.mesh(g); yield; const b = night.mesh(n); yield; return [a, b];
  })());
  // (the board on the lamp post hangs free: from behind it was its own mirror image)
  const backs = painted.filter((q) => q.name === 'hour').map((q) => ({ ...q, at: q.at.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.03)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)) }));
  const prints = [...painted, ...backs, ...BOARDS.map(({ name, at, turn, big = 1 }) => ({ name, at: new THREE.Matrix4().makeRotationY(turn * RAD).scale(new THREE.Vector3(big, big, big)).setPosition(...at) }))];
  const power = uniform(1), signs = await printed(prints, power);
  feet.push(...props.solids.map(({ yaw, ...q }): Solid => ({ tone: 'wall', ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } })));
  return { things: [signs, props.mesh, ...meshes, wares.mesh], feet, shade: props.solids, kept: props.kept, power };
}

/** the market as a place of its own. In the city its shapes come out of a worker (src/districts/night-market/shapes.ts) */
export async function dressed(): Promise<NightMarket> {
  const m = await marketBetween(), signs: THREE.Object3D[] = [], up = UP && leads(UP) ? UP : null; hall(m, { up: up && ((s: Shape) => { signs.push(wayUp(s, up.name, card.up.zh)); }) });
  const { things, feet, shade, kept, power } = await laid(m.prints); m.states.takes(kept); m.ground.solids.push(...feet); m.solids.push(...shade);
  return Object.assign(m, { things: [...signs, ...things], draw(_dt: number, light: { readonly lit?: number }) { power.value = light.lit ?? 1; } });
}
