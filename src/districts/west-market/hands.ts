// What the art catalogue gives this street, each piece where somebody would have put it: s and q as in where.ts, the turn off the view over the
// gorge (0 looks east, 180 at the rock), and how high over the floor. No wheels: nothing that rolls gets up here.
import * as THREE from 'three/webgpu';
import { PROPS, openProps, type PropName, type Props } from '../../look/catalogue/catalogue';
import { LANE_PROPS, openLane, type LaneName } from '../../look/catalogue/lane';
import { openStreet, STREET, type StreetName } from '../../look/catalogue/red-door';
import { WEST_MARKET, openWestMarket, type WestMarketName } from '../../look/catalogue/west-market';
import { Green } from '../../look/green/green';
import { NORTH_GATE } from './stalls';
import { GATE, HALF, east, spot } from './where';

type Name = WestMarketName | LaneName | PropName | StreetName;
export type Hand = readonly [name: Name, s: number, q: number, turn: number, up?: number];
/** a table with tea on it and stools round it */
export const table = (s: number, q: number, seats: readonly number[], pot = true): Hand[] => [['round-table', s, q, seats[0]! * 1.3], ...(pot ? [['teapot', s + .1, q - .08, 40, .8] as Hand] : []), ...seats.map((a): Hand => ['stool', s + Math.cos(a) * .78, q + Math.sin(a) * .78, a * 57])];
export const HANDS: readonly Hand[] = [
  // the gate's two stone guardians look at who comes over the bridge
  ['guardian', -4.75, 2.9, 0], ['guardian', 4.95, 2.9, 0],
  // the first street: an altar by the hoist, the tally of today's loads, tea for who waits
  ['altar', 6.2, -8, 0], ['kumquat-pot', 5.5, -8, 0], ['porters-board', -6.9, -10.6, 20], ['camellia-pot', -18.1, -6.4, 0], ['camellia-pot', 11.8, -6.4, 0], ['jute-sack', .5, -5.6, 30], ['jute-sack', 1.2, -5.4, -20], ['jar-crate', -17.6, -8.6, 80], ['freight-crate', -17.7, -9.6, 88], ['freight-crate', -17.7, -9.6, 92, .41], ['market-bench', 16.2, 3.1, 180], ['market-bench', -26.6, 3.1, 180], ...table(26.2, -5.4, [.4, 2.3, 4.2]),
  // what is weighed and carried
  ['platform-scale', 1.2, -8.7, 20], ['loading-basket', 0, -9.7, 15], ['hamper', 2, -9.4, 0], ['hamper', 1.4, -9.9, 40], ['back-basket', -5.1, -7.4, 30], ['jute-sack', -1.4, -7.6, 60], ['jute-sack', -.9, -7.9, 10], ['rope-coils', 8.6, -10.6, 10], ['market-bench', -16.4, -8.4, 90], ['greens-basket', 21.6, -5.1, 0], ['greens-basket', 22.2, -5.2, 40], ['citrus-crate', 23.4, -5.7, 5], ['rice-jar', -5.4, -13.4, 0], ['rice-jar', -4.8, -13.5, 50], ['rice-tub', -4.2, -13.3, 0], ['fish-basket', 29.4, -7.1, 0], ['fish-basket', 30.2, -7.2, 20], ['mushroom-tray', 37.6, -7.8, 0], ['hanging-balance', -9.9, -13.3, 0],
  // the noodle counter, with the pot and the steamer beside it, and the trader's
  ['tea-counter', 17.3, -5.6, 0], ['steamer', 16.65, -5.7, 10, 1.1], ['soup-boiler', 19.1, -6.3, 0], ['tea-counter', 38, -6, 0], ['rope-coils', 37.4, -6.1, 20, 1.1],
  // the toll at the bridge's end: two crates with a carrying pole on them (dressing.ts), beside the way
  ['freight-crate', -6.1, 2.75, 0], ['freight-crate', -7.9, 2.7, 8],
  // the painted gate, and the yard behind it where loads wait
  ['market-gate', NORTH_GATE.s, 0, -90], ['guardian', 42.2, -3.2, -90], ['hoist', 47, -15.9, 0], ['sling-stand', 51.7, -15.9, 0], ['loading-basket', 41.7, -13.4, 60], ['hamper', 41.6, -12.2, 0], ['hamper', 41.6, -11.5, 30], ['jute-sack', 55.8, -13.4, 0], ['jute-sack', 55.8, -12.8, 70], ['porters-board', 55.8, -11.4, -90], ['freight-crate', 41.6, -10.6, 84], ['freight-crate', 41.6, -10.6, 90, .41], ['freight-crate', 41.6, -9.9, 98],
  // before the houses
  ['tea-counter', 75.4, -6.9, 0], ['market-bench', 72.2, -6.4, 0], ['kumquat-pot', 70.3, -7.6, 0], ['kumquat-pot', 80.6, -7.7, 0], ['altar', 81.2, -8.1, 0], ['grain-bins', 85.8, -7.2, 0], ['rope-coils', 60.4, -7.6, 0], ['rope-coils', 64.8, -7.4, 8], ['back-basket', 63.4, -7.6, 0], ['hamper', 67.2, -7.8, 20], ['fish-basket', 89.6, -7.4, 0], ['rice-jar', 82.6, -7.6, 0], ['rice-jar', 83.2, -7.7, 40], ['lantern-gate', 95.4, -13, 0], ['market-bench', 70.6, 3.1, 180], ['market-bench', 77.9, 3.1, 180], ['citrus-crate', 53.4, 3, 180], ['citrus-crate', 54, 3.1, 170],
];
const SOFT = new Set<string>(['stool', 'teapot', 'folding-chair', 'tied-parcel', 'steamer', 'kumquat-pot', 'camellia-pot', 'freight-crate', 'jar-crate', 'scale', 'soup-boiler', 'altar', 'market-gate', 'lantern-gate', 'hamper', 'back-basket', 'jute-sack', 'rope-coils', 'greens-basket', 'citrus-crate', 'rice-jar', 'rice-tub', 'fish-basket', 'mushroom-tray', 'hanging-balance', 'dried-peel']);
const SIZES = { ...PROPS, ...WEST_MARKET, ...LANE_PROPS, ...STREET } as unknown as Readonly<Record<string, { size: readonly number[] }>>;
const place = ([name, s, q, turn, up = 0]: Hand): { at: [number, number, number]; turn: number } => ({ at: spot(s, q, (q < -HALF ? .03 : .015) + up), turn: name === 'guardian' ? GATE.turn : east(s) + turn });
/** those that stop feet: middle of the foot, half its sizes, turn in degrees */
export const handStops = (all: readonly Hand[] = HANDS): { at: [number, number, number]; half: [number, number, number]; turn: number }[] => all.filter(([n]) => !SOFT.has(n)).map((h) => { const [w = 1, t = 1, d = 1] = SIZES[h[0]]!.size; return { ...place(h), half: [w / 2, t / 2, d / 2] }; });
/** m, the lengths of road that are one mesh each: what is out of view isn't drawn */
const TILE = 32;
/** ms at a time, and then the next picture first */
const AT_ONCE = 5;
/** Meshes, one for each length of road and each set the pieces come from. They are made while he walks: a pause after every few pieces, and none of the
 *  builds is large. They throw no shadow: 260,000 triangles for spots nobody misses */
export async function hands(all: readonly Hand[] = HANDS): Promise<THREE.Mesh[]> {
  const out: THREE.Mesh[] = []; let since = performance.now();
  const breath = async (): Promise<void> => { if (performance.now() - since < AT_ONCE) return; await new Promise((r) => { setTimeout(r, 16); }); since = performance.now(); };
  const from = async (facts: object, open: () => Promise<unknown>): Promise<void> => {
    const tiles = new Map<string, Hand[]>(); for (const h of all) if (h[0] in facts) { const [x, , z] = place(h).at, key = `${Math.floor(x / TILE)} ${Math.floor(z / TILE)}`, mine = tiles.get(key); if (mine) mine.push(h); else tiles.set(key, [h]); }
    if (!tiles.size) return; const props = await open() as Props<string>; since = performance.now();
    for (const mine of tiles.values()) { const g = new Green(); for (const h of mine) { const { at, turn } = place(h); g.at(at, turn, () => { props.put(g, h[0]); }); await breath(); } const m = props.mesh(g); m.castShadow = false; m.receiveShadow = true; out.push(m); await breath(); }
  };
  await from(WEST_MARKET, openWestMarket); await from(LANE_PROPS, openLane); await from(PROPS, openProps); await from(STREET, openStreet); return out;
}
