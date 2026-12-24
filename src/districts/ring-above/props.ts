// What stands about over the white door out of the art sets: the wards' own beds, cabinets, benches and bins, and West Market's bins, sacks and jars under the houses on stilts.
import type * as THREE from 'three/webgpu';
import { openWestMarket, type WestMarketName } from '../../look/catalogue/west-market';
import { openWhiteWards, type WhiteWardsName } from '../../look/catalogue/white-wards';
import { Green } from '../../look/green/green';
import { H, on, turnOf } from './where';

/** in a bay's own metres; `turn` 0 has its front to the hollow, 180 out to the city */
type Put<N> = readonly [bay: number, name: N, x: number, y: number, z: number, turn: number];
const WARDS: readonly Put<WhiteWardsName>[] = [
  // the clinic in the open air
  [25, 'ward-bed', -1.95, H + .03, -6.55, 0], [25, 'bottle-cabinet', -.35, H + .03, -6.0, 180], [25, 'bottle-cabinet', .45, H + .03, -6.0, 180], [25, 'instrument-trolley', 1.25, H + .03, -6.6, 180], [25, 'drip-stand', -.75, H + .03, -6.9, 0], [25, 'queue-bench', 0, H + .03, -8.35, 180], [25, 'wheelchair', -2.5, H + .03, -8.1, 150],
  [26, 'queue-bench', -2.3, H, -6.05, 180], [26, 'queue-bench', -.6, H, -6.05, 180], [24, 'queue-rail', -2.6, H, -11.9, 0],
  // the bath house, and who waits before it
  [17, 'laundry-bin', 2.45, .03, -.9, -82], [17, 'folded-sheets', 2.4, .99, -.9, -82], [16, 'queue-bench', -1.3, 0, .55, 0], [18, 'queue-bench', .1, 0, .55, 0], [16, 'laundry-bin', -2.45, .03, -1, 82], [20, 'laundry-bin', -2.9, 0, .5, 10], [22, 'wheelchair', -.4, 0, .75, 30],
  // the linen
  [36, 'laundry-bin', 2.2, H, -6.5, 170], [36, 'laundry-bin', 2.9, H, -6.6, 190], [39, 'laundry-bin', 2.3, H, -6.5, 175], [38, 'ward-trolley', -1, H, -12, 0], [38, 'folded-sheets', -1.2, H + .84, -12, 10], [40, 'queue-bench', .6, H, -11.95, 0], [47, 'queue-bench', -.9, H, -6.3, 180], [46, 'queue-bench', -1, H, -12, 0],
];
const MARKET: readonly Put<WestMarketName>[] = [
  [27, 'jute-sack', -2.7, H, -6.2, 20], [28, 'hanging-balance', 2.3, H, -6.1, 180], [28, 'mushroom-tray', -.9, H + .9, -6.3, 0], [29, 'grain-bins', 2.2, H, -6.25, 180], [30, 'rice-jar', 2.3, H, -6.1, 0], [30, 'rice-jar', 2.8, H, -6.2, 40], [31, 'greens-basket', 2.1, H, -6.1, 0], [31, 'back-basket', 2.8, H, -6.2, 180], [32, 'loading-basket', 2.4, H, -6.3, 90], [33, 'jute-sack', -2.8, H, -6.1, 100], [33, 'hamper', 2.3, H, -6.1, 180],
  [35, 'market-bench', -2, H, -11.9, 0], [35, 'market-bench', .4, H, -11.9, 0], [42, 'rope-coils', 1, H, -6.4, 180], [44, 'platform-scale', 1.1, H, -6.3, 180], [44, 'jute-sack', -2.4, H, -6.2, 0], [44, 'jute-sack', -1.9, H, -6.15, 70], [46, 'loading-basket', 1.6, H, -6.4, 40],
];
/** what stands in his way of them, by its name: half its width and depth, and how high. The rest he steps over or goes round by its bay's things (shapes.ts) */
const BODIES: Readonly<Record<string, readonly [number, number, number]>> = { 'laundry-bin': [.27, .22, .94], 'queue-bench': [.7, .22, .5], wheelchair: [.3, .42, .9], 'ward-trolley': [1.02, .33, .84], 'market-bench': [.66, .18, .45], 'grain-bins': [.78, .4, 1.4], 'rice-jar': [.22, .22, .55], 'loading-basket': [.5, .4, .8], 'platform-scale': [.32, .24, 1], 'hanging-balance': [.18, .24, 1.5], 'jute-sack': [.26, .18, .4], hamper: [.25, .2, .48], 'back-basket': [.24, .24, .56], 'queue-rail': [1, .14, 1.2], 'instrument-trolley': [.28, .22, .95] };
export const bodies = (): { bay: number; x: number; y: number; z: number; turn: number; half: readonly [number, number, number] }[] => [...WARDS, ...MARKET].flatMap(([bay, name, x, y, z, turn]) => { const b = BODIES[name]; return b && y <= H + .1 ? [{ bay, x, y, z, turn, half: b }] : []; });
export async function props(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return []; const [wards, market] = await Promise.all([openWhiteWards(), openWestMarket()]);
  const all = <N,>(set: { put(g: Green, n: N): void; mesh(g: Green): THREE.Mesh }, puts: readonly Put<N>[]): THREE.Mesh => { const g = new Green(); for (const [bay, name, x, y, z, turn] of puts) g.at(on(bay, 0, 0, 0), turnOf(bay), () => { g.at([x, y + .012, z], turn, () => { set.put(g, name); }); }); const m = set.mesh(g); m.receiveShadow = true; return m; };
  return [all(wards as never, WARDS), all(market as never, MARKET)];
}
