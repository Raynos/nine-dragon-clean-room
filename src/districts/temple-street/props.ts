// What stands in the hollow out of the street's own set (src/look/catalogue/temple-street.ts): in the two workshops, at the burial door and against the columns.
import type * as THREE from 'three/webgpu';
import { FLAMES, openTempleStreet, type TempleStreetName } from '../../look/catalogue/temple-street';
import { openYard, type YardName } from '../../look/catalogue/yard';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/parts/shape';
import { ASH_BOX, RACK } from './stands';
import { BURIAL, HOUSES, TURN } from './where';

type Put = readonly [name: TempleStreetName, at: V3, turn: number];
/** in the hollow: q, height, s. A thing turned by 90 has its back to the rock */
const HOLLOW: readonly Put[] = [
  ['candle-rack', RACK, 90], ['ash-box', ASH_BOX, 90], ['ash-sack', [-7.5, 0.03, 19.85], 60], ['ash-sack', [-7.0, 0.03, 20.2], 200], ['offering-house', [-8.4, 0.03, 12.5], 100], ['paper-horse', [-8.2, 0.03, 16.75], 60], ['gold-basket', [-7.5, 0.03, 12.95], 0], ['paper-money', [-7.7, 0.03, 16.1], 75], ['straw-broom', [1.62, 0.03, 10.6], 90], ['gold-basket', [-6.95, 0.03, 18.7], 20], ['gold-basket', [-7.45, 0.03, 17.95], 70], ['paper-money', [-6.85, 0.03, 18.1], 30],
  // for whoever was buried today
  ['flower-bank', [-9.55, 0.03, BURIAL.s - 1.9], 90], ['flower-bank', [-9.55, 0.03, BURIAL.s + 1.9], 90], ['wreath', [-10.1, 1.75, BURIAL.s - 1.62], 90], ['wreath', [-10.1, 1.75, BURIAL.s + 1.62], 90], ['oil-lamp', [-9.95, 0.1, BURIAL.s - 0.75], 40], ['oil-lamp', [-9.95, 0.1, BURIAL.s + 0.75], 130], ['chrysanthemums', [-0.95, 0.03, 14.6], 20], ['chrysanthemums', [0.7, 0.03, 16.4], 200],
];
/** in a workshop: x along its front, height, and how far before (+) or behind (-) it */
const GOLD: readonly Put[] = [['beating-block', [-0.25, 0.02, -0.9], 0], ['beating-hammer', [-0.2, 0.735, -0.85], 35], ['beating-hammer', [0.42, 0.02, -0.55], 110], ['leaf-books', [1.2, 0.87, -0.6], 8], ['leaf-books', [1.3, 0.87, -1.0], 80], ['gold-basket', [1.25, 0.03, 0.55], 0], ['paper-money', [-1.5, 0.03, -1.3], 20], ['paper-robe', [-0.9, 2.75, -2.2], 0], ['paper-lantern', [1.15, 2.85, -0.7], 0]];
const MAKER: readonly Put[] = [['coil-bench', [-0.75, 0.02, -1.0], 0], ['stick-rack', [2.18 + 0.32, 0.03, -2.6], 90], ['coil-small', [-0.1, 2.75, 0.5], 0], ['coil-small-half', [0.45, 2.8, -0.5], 70],
  ...[0, 1, 2, 3, 4].map((r): Put => ['coil-tray', [1.03, 0.48 + r * 0.42, -1.25], r * 50])];

const PAPER: readonly Put[] = [['offering-half', [-0.75, 0.84, -1.95], 0], ['paper-money', [0.55, 0.84, -1.75], 15], ['table-house', [1.25, 0.84, -1.95], -20], ['offering-house', [-1.35, 0.03, 0.62], 12], ['paper-horse', [1.45, 0.03, 0.72], -70], ['paper-robe', [0.75, 2.8, -0.5], 0], ['paper-lantern', [-1.35, 2.85, -0.55], 0], ['paper-lantern', [-0.75, 2.85, -0.85], 30], ['offering-car', [0.2, 0.03, -0.75], 25], ['gold-basket', [0.75, 0.03, 0.75], 0]];
const COFFINS: readonly Put[] = [['coffin', [0.55, 0.42, -1.9], 0], ['trestle-bench', [0.55, 0.02, -0.75], 0], ['wood-shavings', [0.2, 0.03, 0.45], 40], ['wood-shavings', [-0.7, 0.03, -0.3], 200], ['chisel-rack', [-0.95, 1.2, -2.42], 0], ['saw-stand', [0.9, 0.92, -0.75], 0], ['wreath', [1.3, 1.9, -2.5], 0], ['joiner-trolley', [1.5, 0.03, 0.85], 80]];
/** against the houses' sides and in the empty bays between them: hollow metres again */
const SIDES: readonly Put[] = [['stick-rack', [-7.6, 0.03, 20.86], 180], ['paper-burner', [-8.6, 0.03, 31.2], 90], ['ash-sack', [-7.7, 0.03, 30.4], 20], ['ash-sack', [-7.5, 0.03, 32.1], 140], ['step-altar', [-9.6, 0.03, 29.4], 90], ['incense-table', [-7.3, 0.03, 28.75], 90], ['candle-stand', [-9.7, 0.03, 32.4], 90], ['altar-table', [-9.7, 0.03, 35.95], 90], ['bronze-urn', [-9.7, 0.88, 35.95], 90], ['offering-house', [-8.2, 0.03, 36.7], 60], ['offering-car', [-7.2, 0.03, 36.3], 115], ['paper-money', [-7.9, 0.03, 35.3], 80],
  ['flower-bank', [-9.9, 0.03, 44.6], 90], ['wreath', [-9.8, 1.1, 44.6], 90], ['coffin', [-7.9, 0.38, 45.05], 0], ['chrysanthemums', [-5.4, 0.03, 42.4], 0], ['brazier', [2.5, 0.03, 22.9], 0], ['straw-broom', [-1.98, 0.03, 34.6], -90], ['chrysanthemums', [0.3, 0.03, 23.3], 0], ['offering-frame', [0.3, 0.03, 39.4], 95], ['gold-basket', [0.8, 0.03, 40.2], 0]];

/** The second set, for where incense and candles are made: hollow metres. In the court it keeps to the rock's side, for a story is played by the rail (one/stories/temple-street) */
const YARD: readonly (readonly [name: YardName, at: V3, turn: number])[] = [
  ['pasting-table', [-5.2, 0.03, -1.2], 180], ['drying-rack', [-6.2, 0.03, -3.6], 0], ['bundle-cart', [-3.6, 0.03, 0.05], 90],
  ['candle-bench', [-0.95, 0.03, -24.5], -90], ['wax-crate', [-0.95, 0.03, -23.2], -90], /* (against the last pier: before the house to let a stair of people eat, one/stories/temple-street/dead-on-paper.ts) */ ['candle-shelf', [-2.62, 0.03, -28.9], -90],
  // the porters set the coffin down before the joiner's; and the bell that is struck once for each, at the rail
  ['coffin-bier', [-7.9, 0.03, 45.05], 0], ['bell-frame', [6.02, 0.03, 9.3], -90],
];

export async function props(): Promise<THREE.Object3D[]> {
  const [set, yard] = await Promise.all([openTempleStreet(), openYard()]), g = new Green(), y = new Green(), all = (list: readonly Put[]): void => { for (const [name, at, turn] of list) g.at(at, turn, () => { set.put(g, name); }); };
  g.at([0, 0, 0], TURN, () => { all([...HOLLOW, ...SIDES, ['candle-flames', [RACK[0] + FLAMES[2], RACK[1] + FLAMES[1], RACK[2] - FLAMES[0]], 90]]); for (const [i, h] of HOUSES.entries()) g.at([h.front, 0, h.s], 90, () => all([...[GOLD, MAKER, PAPER, COFFINS][i]!, ...[-1, 1].map((k): Put => ['paper-lantern-white', [k * (h.half - 0.14), 3.12, 0.5], k * 40])])); });
  y.at([0, 0, 0], TURN, () => { for (const [name, at, turn] of YARD) y.at(at, turn, () => { yard.put(y, name); }); });
  return [set.mesh(g), yard.mesh(y)];
}
