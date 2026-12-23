// Where what comes from the art sets stands in the first garden, and where one bumps into it: tables only, so that the worker that draws the shapes needs none of the
// pictures. Metres of the city; `turn` in degrees, 0 looks to +z, 90 to the rock, -90 over the valley.
import type { FindsName } from '../../look/catalogue/finds';
import type { FrontsName } from '../../look/catalogue/fronts';
import type { HangingVillageName } from '../../look/catalogue/hanging-village';
import type { SquareName } from '../../look/catalogue/square';
import { TEA, Y } from './where';

type Put<K> = readonly [name: K, x: number, z: number, turn: number, /** half its width along x and z where one bumps into it, and its height; none: one walks over it */ stop?: readonly [number, number, number]];
const MID = (TEA.z0 + TEA.z1) / 2;
export const SQUARE_PUTS: readonly Put<SquareName>[] = [['scholar-stone', 219.4, -119, 170, [.8, .4, 2.1]], ['scholar-stone', 210.9, -128.2, 60, [.55, .75, 2.1]], ['carp-bench', 208.1, -138, -90, [.34, .95, .5]], ['carp-bench', 208.1, -131.5, -90, [.34, .95, .5]], ['stone-planter', 226.2, -141.2, 0, [.4, .4, 1]], ['stone-planter', 208.2, -119.4, 0, [.4, .4, 1]], ['kumquat-jar', 226.2, MID - 2.9, -90, [.34, .34, .9]], ['kumquat-jar', 226.2, MID + 2.9, -90, [.34, .34, .9]]];
export const FINDS_PUTS: readonly Put<FindsName>[] = [['lotus-bowl', 222.6, -121.7, 0, [.34, .34, .7]], ['telescope', 207.2, -134.8, -90, [.3, .3, 1.3]]];
export const WORK_PUTS: readonly Put<HangingVillageName>[] = [['wheelbarrow', 227.6, -142.45, 10, [.6, .4, .55]], ['buckets', 226.2, -139.7, 0, [.17, .17, .35]], ['buckets', 213, -116.55, 25, [.17, .17, .35]], ['carry-basket', 206.95, -142.5, 40, [.28, .28, .5]]];
export const FRONT: readonly [FrontsName, number, number, number] = ['teahouse-front', TEA.x0 - .02, MID, -90];
export const STOPS = [...SQUARE_PUTS, ...FINDS_PUTS, ...WORK_PUTS].flatMap(([, x, z, , stop]) => (stop ? [{ x, y: Y + stop[2] / 2, z, hx: stop[0], hy: stop[2] / 2, hz: stop[1] }] : []));
