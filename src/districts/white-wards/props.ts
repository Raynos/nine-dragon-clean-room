// What stands in the rooms and on the walk of the White Wards out of the art set (src/look/catalogue/white-wards.ts): beds, machines, benches, the
// dentist's chair. All of it is one mesh; the bellows are one more for each floor they stand on, because they grow and shrink with the breath.
import * as THREE from 'three/webgpu';
import { BELLOWS, openWhiteWards, type WhiteWardsName } from '../../look/catalogue/white-wards';
import { Green } from '../../look/green/green';
import { BEDS } from './beds';
import { aside, on, turnOf } from './where';

/** in a bay's own metres; `turn` 0 has its front out to the hollow */
type Put = readonly [name: WhiteWardsName, x: number, y: number, z: number, turn: number];
/** the machine stands at the head, on the bed's right hand */ const BESIDE = [-0.62, 0.8] as const;
const FLOOR = 0.03;
const cabinets = (z: number, xs: readonly number[]): Put[] => xs.map((x) => ['bottle-cabinet', x, FLOOR, z, 0]);
const PUTS: Readonly<Record<number, readonly Put[]>> = {
  [-1]: [['queue-bench', 1.7, 0, 0.5, -14], ['wheelchair', -2.2, 0, 0.7, 30]],
  2: [...cabinets(-3.98, [-1.7, -0.88, -0.06, 0.76, 1.58]), ['counter-scale', 0.7, 0.99, -1.3, 170], ['basin-jug', -1.5, 0.99, -1.32, 10]],
  3: [['battery-rack', -2.1, 0, 0.36, 0], ['drip-stand', -0.05, FLOOR, -1.5, 0], ['instrument-trolley', 1.5, FLOOR, -4.9, -30], ['bottle-cabinet', aside(-2.2) - 0.24, FLOOR, -2.2, -82.5], ['bottle-cabinet', aside(-3.1) - 0.24, FLOOR, -3.1, -82.5]],
  4: [['drip-stand', -0.05, FLOOR, -3.4, 0], ['cloth-screen', 1.2, FLOOR, -4.6, -25], ['steriliser', aside(-2.4) - 0.34, FLOOR, -2.4, -82.5], ['folded-sheets', 0.9, FLOOR, -5.9, 0]],
  5: [['queue-bench', -1.6, 0, 0.62, 0], ['queue-bench', aside(-1.6) - 0.3, FLOOR, -1.55, -82.5], ['queue-bench', aside(-4.6) - 0.3, FLOOR, -4.75, -82.5], ['wheelchair', -0.2, FLOOR, -5.0, -20]],
  8: [['bottle-cabinet', -1.85, FLOOR, -4.16, 0], ['bottle-cabinet', -1.0, FLOOR, -4.16, 0], ['basin-jug', 1.75, 0.5, -3.3, -80]],
  9: [['dentist-chair', -0.65, FLOOR, -2.3, 24], ['exam-lamp', -1.55, FLOOR, -3.05, 0], ['instrument-trolley', -1.75, FLOOR, -1.75, 70], ['steriliser', -1.75, FLOOR, -4.4, 0], ['bottle-cabinet', 0.35, FLOOR, -4.56, 0], ['bottle-cabinet', 1.2, FLOOR, -4.56, 0]],
  11: [['laundry-bin', -2.35, 0, 0.42, 20]],
  12: [['ward-trolley', -2.4, FLOOR, -4.7, 82], ['laundry-bin', 2.35, FLOOR, -5.4, -80], ['laundry-bin', 2.3, FLOOR, -4.6, -96], ['folded-sheets', 2.4, 0.9, -5.4, -80], ['wheelchair', -0.7, FLOOR, -5.6, 25], ['cloth-screen', 0.9, FLOOR, -5.85, 0]],
};
export interface Props { things: THREE.Object3D[]; /** how full the bellows are, 0 to 1 */ breathes(k: number): void }
export async function props(): Promise<Props> {
  const set = await openWhiteWards(), g = new Green(), things: THREE.Object3D[] = [], bellows: THREE.Object3D[] = [];
  const inBay = (to: Green, bay: number, draw: () => void, y?: number): void => { const [x, h, z] = on(bay, 0, 0, 0); to.at([x, y ?? h, z], turnOf(bay), draw); };
  for (const [bay, all] of Object.entries(PUTS)) inBay(g, Number(bay), () => { for (const [name, x, y, z, turn] of all) g.at([x, y, z], turn, () => { set.put(g, name); }); });
  for (const bay of new Set(BEDS.map((b) => b.bay))) {
    const mine = BEDS.filter((b) => b.bay === bay), up = new Green(), foot = on(bay, 0, FLOOR + BELLOWS[1], 0)[1];
    inBay(g, bay, () => { for (const b of mine) g.at([b.x, FLOOR, b.z], b.turn, () => { set.put(g, 'ward-bed'); g.at([BESIDE[0], 0, BESIDE[1]], 90, () => { set.put(g, 'breath-machine'); if (b.still) g.at([0.42, 0.72, 0.1], 0, () => { set.put(g, 'hand-bag'); }); }); }); });
    inBay(up, bay, () => { for (const b of mine) up.at([b.x, 0, b.z], b.turn, () => up.at([BESIDE[0], 0, BESIDE[1]], 90, () => up.at([BELLOWS[0], 0, BELLOWS[2]], 0, () => { set.put(up, 'breath-bellows'); }))); }, 0);
    const m = set.mesh(up); m.position.y = foot; m.scale.y = 0.35; m.castShadow = false; things.push(m); if (!mine.every((b) => b.still)) bellows.push(m);
  }
  const m = set.mesh(g); m.castShadow = false; things.push(m);
  return { things, breathes(k) { for (const b of bellows) b.scale.y = 0.35 + 0.65 * k; } };
}
