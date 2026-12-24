// What stands in the rooms and on the walk of the White Wards out of the art set (src/look/catalogue/white-wards.ts): beds, machines, benches, the
// dentist's chair. All of it is one mesh; the bellows are one more for each floor they stand on, because they grow and shrink with the breath.
import * as THREE from 'three/webgpu';
import { BELLOWS, openWhiteWards, type WhiteWardsName } from '../../look/catalogue/white-wards';
import { Green } from '../../look/green/green';
import { BEDS, liftOf, machineOf } from './beds';
import { FAN_AXIS, FAN_BLADES, PUMP_BELLOWS, openPump, type PumpName } from '../../look/catalogue/pump';
import { PUMPS } from './below';
import { CABINET } from './room';
import { RAD, aside, on, turnOf } from './where';

/** in a bay's own metres; `turn` 0 has its front out to the hollow */
type Put = readonly [name: WhiteWardsName, x: number, y: number, z: number, turn: number];
const FLOOR = 0.03;
const cabinets = (z: number, xs: readonly number[]): Put[] => xs.map((x) => ['bottle-cabinet', x, FLOOR, z, 0]);
const PUTS: Readonly<Record<number, readonly Put[]>> = {
  [-1]: [['wheelchair', -2.2, 0, 0.7, 30]],
  2: [...cabinets(-3.98, [-1.7, -0.88, -0.06, 0.76, 1.58]), ['counter-scale', 0.1, 0.99, -0.35, 170]],
  3: [['battery-rack', -2.1, 0, 0.36, 0], ['drip-stand', -0.5, FLOOR, -2.05, 0], ['instrument-trolley', 1.5, FLOOR, -4.9, -30], ['bottle-cabinet', aside(-2.2) - 0.24, FLOOR, -2.2, -82.5], ['bottle-cabinet', aside(-3.1) - 0.24, FLOOR, -3.1, -82.5]],
  4: [['drip-stand', -0.6, FLOOR, -3.85, 0], ['cloth-screen', 1.45, FLOOR, -5.3, -12], ['steriliser', aside(-2.4) - 0.34, FLOOR, -2.4, -82.5], ['folded-sheets', 0.9, FLOOR, -5.5, 0]],
  5: [['queue-bench', -1.6, 0, 0.62, 0], ['queue-bench', aside(-1.6) - 0.3, FLOOR, -1.55, -82.5], ['queue-bench', aside(-4.6) - 0.3, FLOOR, -4.75, -82.5], ['wheelchair', -0.2, FLOOR, -5.0, -20]],
  8: [['bottle-cabinet', -1.85, FLOOR, -4.16, 0], ['bottle-cabinet', -1.0, FLOOR, -4.16, 0], ['basin-jug', 1.75, 0.5, -3.3, -80]],
  9: [['dentist-chair', -0.65, FLOOR, -2.3, 24], ['exam-lamp', -1.55, FLOOR, -3.05, 0], ['instrument-trolley', -1.75, FLOOR, -1.75, 70], ['steriliser', -1.75, FLOOR, -4.4, 0], ['bottle-cabinet', 0.35, FLOOR, -4.56, 0], ['bottle-cabinet', 1.2, FLOOR, -4.56, 0]],
  11: [['laundry-bin', -2.35, 0, 0.42, 20]],
  12: [['ward-trolley', -2.4, FLOOR, -4.7, 82], ['laundry-bin', 2.35, FLOOR, -5.4, -80], ['laundry-bin', 2.3, FLOOR, -4.6, -96], ['folded-sheets', 2.4, 0.9, -5.4, -80], ['wheelchair', -0.7, FLOOR, -5.25, 25], ['cloth-screen', 0.9, FLOOR, -5.6, 0]],
};
/** the turn below */
const UNDER: Readonly<Record<number, readonly Put[]>> = {
  [-11]: [['wig-stand', -2.05, 0.96, 0.02, 14], ['wig-stand', -1.7, 0.96, 0.02, -8]], [-10]: [['ward-trolley', -1.95, FLOOR, -1.6, 82]],
  // (and at the upper end of the first street, by the rail: a bed that waits to be wheeled in. Not in mission 14's own street)
  13: [['ward-bed', -1.35, 0, 3.72, 0], ['folded-sheets', -0.75, 0.7, 3.72, 80]],
  [-7]: [['wheelchair', -2.75, 0, 0.75, 35]], [-4]: [['laundry-bin', -2.35, 0, 0.42, 20], ['laundry-bin', -3.0, 0, 0.5, -12], ['folded-sheets', -3.0, 0.9, 0.5, -12]], [-2]: [['queue-bench', -1.0, 0, 0.55, 0]],
};
/** and out of the pumps' own set: `fan` hangs in the back wall, and in the room that the crew is at it has no blades any more */
const FANS = [{ bay: -9, x: 0, y: 2.5, z: -5.88 }, { bay: -10, x: 0, y: 2.5, z: -5.88, empty: true }], WORKS: Readonly<Record<number, readonly (readonly [name: PumpName, x: number, y: number, z: number, turn: number])[]>> = {
  [-10]: [['copper-loot', 0.1, FLOOR, -3.05, 12], ['pressure-board', aside(-1.7) - 0.14, 1.15, -1.7, -82.5]], [-9]: [['pressure-board', -aside(-1.7) + 0.14, 1.15, -1.7, 82.5], ['air-bottles', aside(-1.7) - 0.27, FLOOR, -1.7, -82.5]],
  [-7]: [['limb-rack', -1.15, 0.95, -4.4, 0], ['limb-rack', 0.8, 0.95, -4.4, 0], ['limb-bench', aside(-3) - 0.4, FLOOR, -3, -82.5]],
};
export interface Props { things: THREE.Object3D[]; /** how full the bellows are, 0 to 1 */ breathes(k: number): void; /** the fan in the hall below */ turns(dt: number): void }
export async function props({ first = false }: { first?: boolean } = {}): Promise<Props> {
  const set = await openWhiteWards(), g = new Green(), things: THREE.Object3D[] = [], bellows: THREE.Object3D[] = []; let fan: THREE.Object3D | null = null;
  const inBay = (to: Green, bay: number, draw: () => void, y?: number): void => { const [x, h, z] = on(bay, 0, 0, 0); to.at([x, y ?? h, z], turnOf(bay), draw); };
  for (const [bay, all] of Object.entries(first ? PUTS : { ...UNDER, ...PUTS })) inBay(g, Number(bay), () => { for (const [name, x, y, z, turn] of all) g.at([x, y === FLOOR ? y + liftOf(Number(bay)) : y, z], turn, () => { set.put(g, name); }); });
  for (const bay of new Set(BEDS.map((b) => b.bay))) {
    const mine = BEDS.filter((b) => b.bay === bay), up = new Green(), still = mine.every((b) => b.still), foot = on(bay, 0, FLOOR + (still ? BELLOWS[1] : CABINET) + liftOf(bay), 0)[1];
    inBay(g, bay, () => { for (const b of mine) g.at([b.x, FLOOR + liftOf(bay), b.z], b.turn, () => { set.put(g, 'ward-bed'); g.at(machineOf(b).at, machineOf(b).turn, () => { if (!b.still) return; /* (the others' are cabinets: room.ts) */ set.put(g, 'breath-machine'); g.at([0.42, 0.72, 0.1], 0, () => { set.put(g, 'hand-bag'); }); }); }); });
    inBay(up, bay, () => { for (const b of mine) up.at([b.x, 0, b.z], b.turn, () => up.at(machineOf(b).at, machineOf(b).turn, () => up.at(b.still ? [BELLOWS[0], 0, BELLOWS[2]] : [0, 0, 0], 0, () => { set.put(up, 'breath-bellows'); }))); }, 0);
    const m = set.mesh(up); m.position.y = foot; m.scale.y = 0.35; m.castShadow = false; things.push(m); if (!still) bellows.push(m);
  }
  // the great pumps breathe with the small ones
  if (!first) {
    const own = await openPump(), still = new Green(), blades = new Green(), bag = new Green(), dirt = 0.3; own.put(bag, 'pump-bellows', { dirt }); blades.at([0, -FAN_BLADES, 0], 0, () => { own.put(blades, 'fan-blades', { dirt }); }); const like = own.mesh(bag), turning = own.mesh(blades);
    for (const p of PUMPS) { inBay(still, p.bay, () => still.at([p.x, FLOOR, p.z], 0, () => { own.put(still, 'pump-frame', { dirt }); })); const b = new THREE.Mesh(like.geometry, like.material); b.position.set(...on(p.bay, p.x, FLOOR + PUMP_BELLOWS[1], p.z)); b.rotation.y = turnOf(p.bay) * RAD; b.scale.y = 0.35; b.castShadow = false; things.push(b); if (!p.still) bellows.push(b); }
    for (const [bay, all] of Object.entries(WORKS)) inBay(still, Number(bay), () => { for (const [name, x, y, z, turn] of all) still.at([x, y, z], turn, () => { own.put(still, name, { dirt }); }); });
    for (const f of FANS) { inBay(still, f.bay, () => still.at([f.x, f.y, f.z], 0, () => { own.put(still, 'fan-ring', { dirt }); })); if (f.empty) continue; turning.position.set(...on(f.bay, f.x, f.y + FAN_AXIS[1], f.z + FAN_AXIS[2])); turning.rotation.set(0, turnOf(f.bay) * RAD, 0); turning.castShadow = false; things.push(turning); fan = turning; }
    const m = own.mesh(still); m.castShadow = false; things.push(m);
  }
  const m = set.mesh(g); m.castShadow = false; things.push(m);
  return { things, breathes(k) { for (const b of bellows) b.scale.y = 0.35 + 0.65 * k; }, turns(dt) { fan?.rotateZ(dt * 0.9); } };
}
