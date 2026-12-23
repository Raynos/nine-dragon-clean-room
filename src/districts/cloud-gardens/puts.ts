// Where what comes from the art sets stands in the first garden, and where one bumps into it: tables only, so that the worker that draws the shapes needs none of the
// pictures. Metres of the city; `turn` in degrees, 0 looks to +z, 90 to the rock, -90 over the valley.
import type { FindsName } from '../../look/catalogue/finds';
import type { FrontsName } from '../../look/catalogue/fronts';
import type { GardenName } from '../../look/catalogue/garden';
import type { HangingVillageName } from '../../look/catalogue/hanging-village';
import type { PondName } from '../../look/catalogue/pond';
import type { SquareName } from '../../look/catalogue/square';
import { TEA, TOP, Y } from './where';

type Put<K> = readonly [name: K, x: number, z: number, turn: number, /** half its width along x and z where one bumps into it, and its height; none: one walks over it */ stop?: readonly [number, number, number]];
const MID = (TEA.z0 + TEA.z1) / 2;
export const SQUARE_PUTS: readonly Put<SquareName>[] = [['scholar-stone', 219.4, -119, 170, [.8, .4, 2.1]], ['scholar-stone', 210.9, -128.2, 60, [.55, .75, 2.1]], ['carp-bench', 208.1, -138, -90, [.34, .95, .5]], ['carp-bench', 208.1, -131.5, -90, [.34, .95, .5]], ['stone-planter', 226.2, -141.2, 0, [.4, .4, 1]], ['stone-planter', 208.2, -119.4, 0, [.4, .4, 1]], ['kumquat-jar', 226.2, MID - 2.9, -90, [.34, .34, .9]], ['kumquat-jar', 226.2, MID + 2.9, -90, [.34, .34, .9]]];
export const FINDS_PUTS: readonly Put<FindsName>[] = [['lotus-bowl', 222.6, -121.7, 0, [.34, .34, .7]], ['telescope', 207.2, -134.8, -90, [.3, .3, 1.3]]];
export const WORK_PUTS: readonly Put<HangingVillageName>[] = [['wheelbarrow', 227.6, -142.45, 10, [.6, .4, .55]], ['buckets', 226.2, -139.7, 0, [.17, .17, .35]], ['buckets', 213, -116.55, 25, [.17, .17, .35]], ['carry-basket', 207.35, -116.7, 40, [.28, .28, .5]]];
/** the gardeners' own, each where somebody has just used it; `up`: how high over the garden it stands or hangs */
export const GARDEN_PUTS: readonly (readonly [...put: Required<Put<GardenName>>, up: number] | readonly [GardenName, number, number, number, undefined, number])[] = [
  // round the smallest pine, at the long hedge, on the north lawn
  ['garden-ladder', 217.1, -138.5, 40, [.45, .45, 2.2], 0], ['shears-lying', 220.5, -138.7, 70, undefined, 0], ['clippings-basket', 226.5, -137.7, 20, [.3, .28, .5], 0], ['mower', 213.9, -139.3, 160, [.35, .5, .9], 0], ['watering-can', 223.3, -121.65, 30, undefined, 0],
  // against the balustrade in the south, by the gardeners' door in the north
  ['twig-broom', 216.7, -142.82, 0, undefined, 0], ['rake-hoe', 218.5, -142.9, 0, undefined, 0], ['pole-buckets', 209.5, -116.45, 4, [.8, .2, .4], 0], ['coat-pegs', 213.5, -116.1, 180, undefined, 1.1], ['tray-stand', 217.6, -116.38, 180, [.88, .35, 1.4], 0],
  // the bird's owner by his stand; a burner before the blind arch; peonies
  ['bird-stand', 226.2, -120, -90, [.2, .25, 1.7], 0], ['incense-burner', 227.55, -119.5, -90, [.26, .28, .85], 0], ['peony-pot', 226.5, -122.75, 0, [.28, .28, .8], 0], ['peony-pot', 231.7, -142.6, 90, [.28, .28, .8], 0],
  // tea on the upper landing, clear of both leaps
  ['tea-table', 228.75, -121.95, 0, [.45, .3, .5], TOP - Y], ['drum-stool', 229.6, -121.8, 0, [.19, .19, .48], TOP - Y], ['drum-stool', 228.7, -121.2, 0, [.19, .19, .48], TOP - Y],
];
/** One flower bed, about 2 m long: what grows in it, from its middle. No two beds are turned alike */
const BED: readonly (readonly [PondName, number, number])[] = [['azalea', -.62, .02], ['azalea', .2, .14], ['azalea', .86, -.1], ['azalea-small', -.2, -.36], ['azalea-small', .55, .46], ['azalea-small', -1.08, .26], ['azalea-small', 1.3, .2], ['azalea-small', .42, -.4]];
/** the beds' middles and turns: three on each side of the path, the rest along the hedge and the white wall, all clear of the yard where the students practise */
const BEDS: readonly (readonly [x: number, z: number, turn: number])[] = [[214.6, -120.65, 4], [220.4, -120.6, 184], [223.4, -118.1, 100], [212.3, -127, 178], [216.9, -126.95, -3], [221.4, -127, 186], [223.75, -139.3, 82], [210.3, -119.5, 92], [220.9, -117.85, 176]];
/** one brushes through them: they stop nobody */
export const POND_PUTS: readonly Put<PondName>[] = BEDS.flatMap(([x, z, turn], b) => BED.map(([n, u, v], i): Put<PondName> => { const c = Math.cos(turn * Math.PI / 180), q = Math.sin(turn * Math.PI / 180); return [n, x + u * c + v * q, z - u * q + v * c, (b * 67 + i * 101) % 360, undefined]; }));
export const FRONT: readonly [FrontsName, number, number, number] = ['teahouse-front', TEA.x0 - .02, MID, -90];
export const STOPS = [...SQUARE_PUTS, ...FINDS_PUTS, ...WORK_PUTS, ...GARDEN_PUTS].flatMap(([, x, z, , stop, up = 0]) => (stop ? [{ x, y: Y + up + stop[2] / 2, z, hx: stop[0], hy: stop[2] / 2, hz: stop[1] }] : []));
