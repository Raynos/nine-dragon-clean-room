// The ten bays over the white door: fronts as the wards have them, and in the one gap that the city left, two bays wide, a bath house with a hot pool and a warm one. In a bay's own metres.
import { ROOMS } from '../../look/parts/panes';
import { neonSign, signBoard } from '../../look/parts/parts';
import type { Paint, Shape } from '../../look/parts/shape';
import { front, type Front, type Kit } from '../white-wards/front';
import { CLOTH, L, W } from '../white-wards/paint';
import { bare } from '../white-wards/room';
import { TOP as SKIN, rail } from '../white-wards/tower';
import { FIRST, HALF, HOMES, LAST, STEP, STREET, on, turnOf } from './where';

export const FRONTS: readonly Front[] = [
  { bay: 14, kind: 'pane', room: ROOMS.herbs, seed: 114 }, { bay: 15, kind: 'shut', seed: 115 }, { bay: 16, kind: 'yard', seed: 116 }, { bay: 17, kind: 'yard', seed: 117 }, { bay: 18, kind: 'door', cloth: CLOTH.straw, seed: 118 },
  { bay: 19, kind: 'pane', cloth: CLOTH.blue, room: ROOMS.goods, seed: 119 }, { bay: 20, kind: 'pane', cloth: CLOTH.rose, room: ROOMS.tailor, seed: 120 }, { bay: 21, kind: 'pane', cloth: CLOTH.straw, room: ROOMS.tea, seed: 121 }, { bay: 22, kind: 'door', cloth: CLOTH.green, seed: 122 }, { bay: 23, kind: 'pane', cloth: CLOTH.white, room: ROOMS.herbs, seed: 123 },
];
const WATER: Paint = { scan: 'plain', tint: [.1, .36, .34], wet: 1, glow: .03 }, CEDAR: Paint = { scan: 'wood-planks', tint: [1.9, 1.3, .8], wet: .5, grime: .3 }, ROOF: Paint = { scan: 'roof-tin', tint: [1.1, 1.2, 1.15], wet: .3, grime: .6 }, STONE = W.high;
/** a pool of tiles, its water a hand under the rim, two steps up to it, wooden buckets on the edge */
export const POOL = { x: 1.95, z0: -5.55, z1: -2.7, high: .82 } as const;
function pool(s: Shape, hot: boolean): void {
  const { x, z0, z1, high } = POOL, r = .28; for (const [a, b, c, d] of [[-x, z0, x, z0 + r], [-x, z1 - r, x, z1], [-x, z0 + r, -x + r, z1 - r], [x - r, z0 + r, x, z1 - r]] as const) { s.box([a, .02, b], [c, high - .06, d], hot ? W.jade : W.tile, { skip: 'y' }); s.box([a - .02, high - .06, b - .02], [c + .02, high, d + .02], CEDAR, { bevel: .015 }); }
  s.quad([-x + r, high - .16, z1 - r], [x - r, high - .16, z1 - r], [x - r, high - .16, z0 + r], [-x + r, high - .16, z0 + r], WATER);
  s.box([-1, .02, z1], [1, .4, z1 + .34], hot ? W.jade : W.tile, { bevel: .02 }); s.box([-1.02, .4, z1], [1.02, .44, z1 + .36], CEDAR, { bevel: .012 });
  for (const [px, pz] of [[-1.5, z1 - .12], [1.35, z1 - .14], [1.72, -3.9]] as const) { s.tube([[px, high, pz], [px, high + .22, pz]], .13, CEDAR, 12, true); s.tube([[px, high + .05, pz], [px, high + .08, pz]], .137, W.iron, 12); s.tube([[px, high + .17, pz], [px, high + .2, pz]], .137, W.iron, 12); }
  // the spout: brass out of the back wall
  s.tube([[0, 1.7, -5.85], [0, 1.7, -5.5], [0, 1.55, -5.38], [0, 1.42, -5.36]], .055, { scan: 'plain', tint: [.62, .42, .16], metal: 1, wet: .6 }, 8); s.tube([[0, 1.42, -5.36], [0, high - .15, -5.3]], .03, WATER, 6);
}
const WITHIN: Readonly<Record<number, (k: Kit) => void>> = {
  16: ({ s, glow }) => { bare(s, glow.cold, { deep: 5.9, high: 4.5, lit: .9 }); pool(s, false); s.at([0, 4.95, .24], 0, () => { signBoard(s, 'peace', { wide: 2.2, tall: .62 }); }); },
  17: ({ s, glow }) => {
    bare(s, glow.cold, { deep: 5.9, high: 4.5, lit: .7, warm: true }); pool(s, true); s.at([0, 4.95, .24], 0, () => { signBoard(s, 'hot-soup', { wide: 2.4, tall: .95, glow: .5, light: L.home }); });
    // whoever takes the coins, and hands out towels
    s.box([-2.35, .03, -1.5], [-1.1, .92, -.9], CEDAR, { bevel: .02 }); s.box([-2.42, .92, -1.56], [-1.04, .97, -.84], W.wood, { bevel: .012 }); for (let i = 0; i < 5; i++) s.box([-2.25, .97 + i * .07, -1.42], [-1.85, 1.03 + i * .07, -1.1], i % 2 ? W.sheet : { scan: 'plain', tint: CLOTH.rose }, { bevel: .02 }); s.lamp({ at: [-1.6, 2.2, -1.1], colour: L.home, power: 9, reach: 5, kind: 'room', inside: true });
  },
};
/** What is solid in the pools' rooms: x from, to, how high, z from, to */
export const ROOM_STANDS: Readonly<Record<number, readonly (readonly [number, number, number, number, number])[]>> = { 16: [[-POOL.x, POOL.x, POOL.high, POOL.z0, POOL.z1], [-2.9, 2.9, 4.5, -6.15, -5.87]], 17: [[-POOL.x, POOL.x, POOL.high, POOL.z0, POOL.z1], [-2.9, 2.9, 4.5, -6.15, -5.87], [-2.42, -1.04, .97, -1.56, -.84]] };
/** Behind the fronts lies a low home, or a room: from the crown one looked down into them from behind. A storey over each, with a tin roof */
export const LOW: readonly number[] = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, ...STREET.filter((b) => HOMES[b]! < SKIN)];
const over = (bay: number): number => HOMES[bay] || (bay === 10 || bay === 11 ? 7.2 : 4.66);
function storey(s: Shape, bay: number): void {
  const from = over(bay) + .02, w = HALF - .02; s.box([-w, from, -6.05], [w, SKIN - .02, -.32], STONE, { skip: 'yZ' }); s.box([-w - .04, SKIN - .02, -6.15], [w + .04, SKIN + .12, .1], ROOF, { bevel: .02 });
  for (const z of [-4.4, -2.2]) s.box([-w, SKIN + .12, z - .04], [w, SKIN + .17, z + .04], W.iron); if (bay % 3 === 0) { s.box([-.9, SKIN + .12, -4.1], [.5, SKIN + .95, -2.7], STONE, { bevel: .02 }); s.tube([[-.2, SKIN + .95, -3.4], [-.2, SKIN + 1.5, -3.4]], .16, W.iron, 9, true); }
}
export function street(k: Kit): void {
  for (const f of FRONTS) front(k, f, false, WITHIN[f.bay]); for (const bay of LOW) k.s.at(on(bay, 0, 0, 0), turnOf(bay), () => { storey(k.s, bay); }); for (let bay = FIRST; bay <= LAST; bay++) rail(k.s, bay);
  // five steps more, from the last bay on to the first home's roof
  for (let i = 0; i < 4; i++) { const [x, y, z] = on(LAST + .5, 0, 0, 0); k.s.at([x, y - STEP / 2, z], turnOf(LAST + .5), () => { k.s.box([-1.9 + i * .38, 0, .1], [.02, STEP * (i + 1) / 5, 4.3], W.step, { bevel: .012 }); }); }
}
