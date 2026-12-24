// What people have put on the bridge, out of the art sets: what is made here for the show, and what those need who come to see it. `q` is metres off the
// middle line, plus towards the square; the turn is in degrees, 0 looks towards the square.
import * as THREE from 'three/webgpu';
import { PROPS, openProps } from '../../look/catalogue/catalogue';
import { LANE_PROPS, openLane } from '../../look/catalogue/lane';
import { STREET, THEATRE, openStreet, openTheatre } from '../../look/catalogue/red-door';
import { HANGING_VILLAGE, openHangingVillage } from '../../look/catalogue/hanging-village';
import { BRIDGE, openBridge } from '../../look/catalogue/bridge';
import { STAGE, openStage } from '../../look/catalogue/stage';
import { POSTERS, openPosters } from '../../look/catalogue/posters';
import { WEST_MARKET, openWestMarket } from '../../look/catalogue/west-market';
import type { Props } from '../../look/catalogue/catalogue';
import { Green } from '../../look/green/green';
import { LOFT_HANDS } from './loft-where';
import { DECK, MID } from './where';

export type Hand = readonly [name: string, x: number, q: number, turn: number, up?: number];
const N = 180, E = 90, W = -90;
export const HANDS: readonly Hand[] = [
  // the gap: what has to be tied down stands at the kerbs in the lee, seats look at the drop
  ['market-bench', -47.4, 8.7, 0], ['market-bench', -37.2, -8.6, N], ['spotlight', -43.5, -6.2, 65], ['mask-red', -33.74, -7.1, W, 1], ['mask-pale', -33.74, -6.15, W, 1.04], ['mask-jade', -33.74, -5.2, W, 1.02],
  // old bills over the lanterns' roof, and on the bare steel on the other side of the cloth
  ['masks-wall', -33.74, -6.05, W, 3.2], ['masks-column', -33.74, 5.05, W, 1.05], ['mask-demon', -33.74, 6.75, W, 1.5], ['mask-monkey', -33.74, 6.7, W, 3.1], ['rope-coils', -36.4, 7.9, 10],
  // the stage hands' corner of it: the cloth is being touched up, a flat is being mended, and the wind machine has a rest up here
  ['paint-pots', -41.35, -1.1, W], ['stage-weights', -41.1, -3.2, W], ['joiner-trestles', -46.6, -7.5, 24], ['wind-machine', -45.7, 8.7, 200], ['net-bundle', -47, -9.1, 12], ['wig-heads', -13.85, -3.3, 0],
  // beside the trader's cart: a lion of paper that looks like bronze
  ['paper-lion', -38.75, -7.35, E],
  // Mr Tong's one coat, on a nail in his half of the house (home.ts)
  ['coat', -52.15, 9.27, N, 1.78],
  // a break at the table, out of the way before the steel
  ['round-table', -35.7, 5.6, 0], ['stool', -35.7, 4.75, 0], ['stool', -35.7, 6.45, 0],
  // under the first frames: the show's bill, clothes on the way to the actors, a drum
  ['costume-rail', -31, 3.05, 2], ['poster-stand', -28, 3.2, W], ['drum', -26.6, -3.1, 0], ['masks', -23.9, -3.55, 0, .7], ['costume-chest', -20.2, 3.2, N], ['costume-chest', -19.2, 3.15, 172], ['crowns', -17.4, -3.3, 0], ['red-stool', -15, 2.9, 0], ['red-stool', -14.2, 3, 30], ['make-up-mirror', -12.7, -3.2, 0],
  // the window: seats for those who look down at the square
  ['market-bench', -9.4, 7.7, 0], ['market-bench', -3.2, 7.7, 0], ['red-stool', -6.2, 7.6, 0], ['tea-cart', -9.6, 5.1, N],
  ['shadow-screen', 3.6, -3.2, 0], ['folding-screen', 8.2, 3.2, N], ['folding-screen', 9.6, 3.1, 176], ['pipa', 13.6, -3.1, 0], ['erhus', 14.6, -3.1, 10], ['red-robe', 19.4, -3.7, 0, 1], ['blue-robe', 20.4, -3.7, 0, 1], ['costume-rail', 24.6, 3.1, N], ['round-table', 28.4, 2.7, 0], ['stool', 27.6, 2.7, 0], ['stool', 29.2, 2.7, 0], ['spotlight', 32.2, -3.3, E],
  // the yard in the west: hens and pigeons, a pump, the neighbours' shrine, chairs that look down
  ['street-shrine', -90.45, -5.1, E], ['hen-coop', -90.3, -8.1, E], ['pigeon-loft', -81.5, -7.6, W], ['hand-pump', -81.4, -4.3, W], ['buckets', -82.1, -5.1, 0], ['buckets', -81.5, -5.4, 40], ['firewood', -90.7, -6.9, E], ['weighed-tarp', -88, -4.4, 8], ['cane-chair', -89.35, -9.2, N], ['cane-chair', -88.5, -9.15, 168], ['camellia-pot', -90.6, -3.7, 0], ['kumquat-pot', -90.55, -9.3, 0],
  // the net crew's side of the street: what they haul lies along the yard's front, with the way in between. In a fight nobody hangs on it
  ['net-bundle', -89.2, -3.95, 8], ['fish-basket', -88.1, -3.8, 20], ['net-bundle', -82.7, -3.95, 174], ['rope-coils', -83.9, -3.8, 60], ['fish-basket', -81.7, -3.75, 0],
  // the street in the west
  ...LOFT_HANDS,
  ['bicycle', -96.6, 2.92, 0], ['kumquat-pot', -91, 2.85, 0], ['cane-chair', -82.6, 2.9, N], ['cane-chair', -76.6, -2.9, 10], ['camellia-pot', -75.2, -2.85, 0], ['carry-basket', -73.6, 2.85, 0],
];
const SOFT = new Set(['cane-chair', 'net-bundle', 'fish-basket', 'coat', 'weighed-tarp', 'buckets', 'carry-basket', 'poster-stand', 'rope-coils', 'red-robe', 'blue-robe', 'pipa', 'erhus', 'masks', 'stool', 'red-stool', 'mask-red', 'mask-pale', 'mask-jade', 'masks-wall', 'masks-column', 'mask-demon', 'mask-monkey', 'mask-halves', 'mask-old', 'masks-scraps', 'paint-pots', 'stage-weights']);
const SIZES = { ...PROPS, ...WEST_MARKET, ...LANE_PROPS, ...STREET, ...THEATRE, ...HANGING_VILLAGE, ...POSTERS, ...BRIDGE, ...STAGE } as unknown as Readonly<Record<string, { size: readonly number[] }>>;
export const handStops = (all: readonly Hand[] = HANDS): { at: [number, number, number]; half: [number, number, number]; turn: number }[] => all.filter(([n]) => !SOFT.has(n)).map(([n, x, q, turn, up = 0]) => { const [w = 1, h = 1, d = 1] = SIZES[n]!.size; return { at: [x, DECK + up, MID + q], half: [w / 2, h / 2, d / 2], turn }; });
/** one mesh for each set and each 32 m; a pause after every few pieces */
export async function hands(all: readonly Hand[] = HANDS): Promise<THREE.Mesh[]> {
  const out: THREE.Mesh[] = []; let since = performance.now(); const breath = async (): Promise<void> => { if (performance.now() - since > 5) { await new Promise((r) => { setTimeout(r, 16); }); since = performance.now(); } };
  for (const [facts, open] of [[WEST_MARKET, openWestMarket], [LANE_PROPS, openLane], [PROPS, openProps], [STREET, openStreet], [THEATRE, openTheatre], [HANGING_VILLAGE, openHangingVillage], [POSTERS, openPosters], [BRIDGE, openBridge], [STAGE, openStage]] as const) {
    const tiles = new Map<number, Hand[]>(); for (const h of all) if (h[0] in facts) { const k = Math.floor(h[1] / 32); tiles.set(k, [...(tiles.get(k) ?? []), h]); } if (!tiles.size) continue;
    const props = await (open as () => Promise<unknown>)() as Props<string>; for (const mine of tiles.values()) { const g = new Green(); for (const [n, x, q, turn, up = 0] of mine) { g.at([x, DECK + .015 + up, MID + q], turn, () => { props.put(g, n); }); await breath(); } const m = props.mesh(g); m.castShadow = false; m.receiveShadow = true; out.push(m); await breath(); }
  }
  return out;
}
