// Where the things of the art sets stand on the three turns, and which of them are in his way. No picture is asked for here: the worker reads it too (shapes.ts).
import type { HangingVillageName } from '../../look/catalogue/hanging-village';
import village from '../../look/catalogue/hanging-village.json';
import type { WhiteWardsName } from '../../look/catalogue/white-wards';
import wards from '../../look/catalogue/white-wards.json';

export type Name = WhiteWardsName | HangingVillageName;
/** in a bay's own metres; `turn` 0 has its front out to the hollow */
export type Put = readonly [bay: number, name: Name, x: number, y: number, z: number, turn: number];
const wigs = (bay: number): Put[] => [...[-1.55, -1.05, -.5, .05].map((x, i): Put => [bay, 'wig-stand', x, .84, -2.35 + (i % 2) * .12, i * 14 - 20]), ...[.55, 1.15, 1.75].flatMap((y, j) => [-1.7, -.9, -.1, .7, 1.4].filter((_, i) => (i + j + bay) % 4 !== 0).map((x, i): Put => [bay, 'wig-stand', x, y, -5.72, (i * 23 + j * 9) % 40 - 20]))];
export const PUT: readonly Put[] = [
  // they who wash
  [-25, 'laundry-bin', 1.75, 0, -1.5, -84], [-25, 'buckets', -1.9, 0, -1.4, 0], [-26, 'laundry-bin', -1.7, 0, -1.35, 60], [-26, 'laundry-bin', 1.5, 0, -2.4, -90], [-27, 'laundry-bin', -2.35, 0, .45, 12], [-27, 'folded-sheets', -2.35, .9, .45, 12], [-30, 'queue-bench', -1.05, 0, .55, 0], [-31, 'laundry-bin', 1.5, 0, -1.9, -90], [-31, 'carry-basket', 1.45, 0, -3.1, 0], [-33, 'cane-chair', -.55, 0, .5, 14], [-35, 'laundry-bin', .42, 0, .45, 0], [-37, 'carry-basket', -2.5, 0, .55, 0], [-39, 'laundry-bin', 1.7, 0, -1.4, -80], [-39, 'buckets', -.3, 0, -1.25, 30], [-40, 'laundry-bin', 1.5, 0, -2.1, -90], [-42, 'queue-bench', .05, 0, .5, 0], [-43, 'cane-chair', -2.45, 0, .65, 24], [-44, 'laundry-bin', -.35, 0, .45, -8],
  // they who dry and boil
  [-45, 'queue-bench', -.9, 0, .6, 0], [-46, 'carry-basket', -1.7, 0, -1.3, 0], [-46, 'hemp-bale', 1.4, 0, -3, 84], [-47, 'cane-chair', 1.2, 0, -.9, -30], [-47, 'firewood', -.9, 0, -4.9, 0], [-48, 'hemp-bale', -1.8, 0, -2.6, 92], [-48, 'hemp-bale', -1.8, .51, -2.6, 80], [-49, 'carry-basket', -2.45, 0, .6, 0], [-51, 'counter-scale', -1, .87, 0, 180], [-53, 'carry-basket', 1.5, 0, -1.8, 0], [-54, 'hemp-bale', 1.65, 0, -4.4, 90], [-54, 'hemp-bale', 1.65, 0, -3.6, 84], [-54, 'hemp-bale', 1.65, .51, -4.0, 96], [-54, 'carry-basket', -2, 0, -4.6, 0], [-55, 'cane-chair', 1.25, 0, -1.4, -40], [-57, 'firewood', -1, 0, -4.9, 0], [-58, 'carry-basket', -1.7, 0, -1.4, 0], [-59, 'cane-chair', -.55, 0, .5, 10], [-61, 'queue-bench', -.9, 0, .6, 0], [-62, 'buckets', .95, 0, -1.4, 0],
  // they who cut hair and make it
  [-64, 'queue-bench', -.1, 0, .5, 0], [-69, 'cane-chair', -2.3, 0, .55, 8], ...wigs(-72), ...wigs(-77), ...wigs(-84), [-71, 'queue-bench', 1.42, 0, -4.4, -82.5], [-72, 'cane-chair', .9, 0, -2.3, -80], [-73, 'cane-chair', .1, 0, .55, 10], [-76, 'queue-bench', -1.05, 0, .6, 0], [-78, 'laundry-bin', 1.6, 0, -4.9, -80], [-78, 'hemp-bale', -1.95, 0, -4.5, 88], [-78, 'cloth-screen', 1.45, 0, -3.1, -70], [-79, 'queue-bench', 1.42, 0, -4.4, -82.5], [-81, 'queue-bench', .1, 0, .5, 0], [-83, 'basin-jug', 1.3, 0, -2.2, -80], [-85, 'cane-chair', -2.5, 0, .6, 20], [-87, 'carry-basket', .4, 0, .55, 0],
];
/** what he can't walk through: bay, x, y, z, half its width, height and depth, its turn */
const SOFT = new Set<Name>(['folded-sheets', 'wig-stand', 'counter-scale', 'buckets', 'basin-jug', 'carry-basket']), SIZES = { ...village.props, ...wards.props } as unknown as Readonly<Record<string, { size: readonly [number, number, number] }>>;
export const stops = (): { bay: number; at: readonly [number, number, number]; half: readonly [number, number, number]; turn: number }[] => PUT.filter(([, n]) => !SOFT.has(n)).map(([bay, n, x, y, z, turn]) => { const [w, h, d] = SIZES[n]!.size; return { bay, at: [x, y + h / 2, z], half: [w / 2, h / 2, d / 2], turn }; });
