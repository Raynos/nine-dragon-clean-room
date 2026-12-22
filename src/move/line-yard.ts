// The grey ground of the cable-car page: two station towers 640 m apart, the car between them, an escalator up to its roof
// and a train that runs beside the line with hook points on it. Boxes with metres on them and nobody's look.
import type { Vec } from '../core/hook';
import type { BoxCol } from '../core/physics';
import type { PlaceGeo, Solid } from '../core/place';
import { Rides, type CarShape, type RideSpec } from '../core/rides';
import type { Physics } from '../core/physics';
import { cableLine, CABLE_CAR, CarHooks } from './cars';
import type { Belt, CatchGeo } from './catches';

const { hx, hz, roof } = CABLE_CAR, UP = 60, END = 320, SIDE = 16;
const TRAIN: CarShape = { boxes: [{ x: 0, y: 1.4, z: 0, hx: 1.6, hy: 1.4, hz: 9 }], doors: [], hx: 1.6, hz: 9, roof: 2.8 };

export function buildLineYard(): { geo: PlaceGeo; catches: CatchGeo; specs: RideSpec[]; start: Vec; boxes: ReadonlyMap<string, BoxCol[]> } {
  const solids: Solid[] = [{ tone: 'floor', x: 0, y: -0.5, z: 0, hx: 160, hy: 0.5, hz: 480 }], belts: Belt[] = [];
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall') => solids.push({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
  for (const s of [-1, 1]) {
    const z = s * END, gap = hx + 0.35;
    // the lower platform at the car's floor, the upper one at its roof: he walks on to either
    box(-gap - 12, -gap, 0, UP, z - 18, z + 12); box(-gap - 12, -gap - 7, UP, UP + roof, z - 12, z + 12);
    box(-gap - 7, -gap, UP + roof - 0.3, UP + roof, z - 5, z + 1, 'floor');
    // the escalator between them
    const a: Vec = { x: -gap - 3.5, y: UP, z: z - 11.2 }, b: Vec = { x: -gap - 3.5, y: UP + roof, z: z - 5 }, run = b.z - a.z, l = Math.hypot(run, roof), t = -Math.atan2(roof, run);
    solids.push({ tone: 'pass', x: a.x, y: (a.y + b.y) / 2 - 0.2 * Math.cos(t), z: (a.z + b.z) / 2 - 0.2 * Math.sin(t), hx: 1.1, hy: 0.2, hz: l / 2, rot: { x: Math.sin(t / 2), y: 0, z: 0, w: Math.cos(t / 2) } });
    belts.push({ id: `stair${s}`, a, b, half: 1.1 });
  }
  // pylons beside the line, to see how fast it goes; and one the train goes round
  for (let z = -240; z <= 240; z += 60) box(hx + 2.4, hx + 3.2, 0, UP + 12, z - 0.4, z + 0.4);
  const specs = [
    cableLine('cable', [{ x: 0, y: UP, z: -END - 40 }, { x: 0, y: UP, z: END + 40 }], [{ id: 'south', at: { x: 0, y: UP, z: -END } }, { id: 'north', at: { x: 0, y: UP, z: END } }]),
    { id: 'train', kind: 'rail', corners: [{ x: SIDE, y: UP - 1, z: -470 }, { x: SIDE, y: UP - 1, z: 470 }], loop: false, stops: [{ id: 's', at: { x: SIDE, y: UP - 1, z: -430 } }, { id: 'n', at: { x: SIDE, y: UP - 1, z: 430 } }], car: TRAIN, cars: 3, pitch: 18.6 } satisfies RideSpec,
  ];
  return { geo: { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }, catches: { belts }, specs, start: { x: -hx - 0.35 - 3.5, y: UP + 0.05, z: -END - 15 }, boxes: new Map([['cable', cableLine('', [], []).car.boxes], ['train', TRAIN.boxes]]) };
}
/** the rides of it, with a ring on every car of the train and one on the cable car's roof */
export function lineRides(phys: Physics, specs: readonly RideSpec[]): { rides: Rides; hooks: CarHooks } {
  const rides = new Rides(phys, specs), hooks = new CarHooks();
  hooks.add(rides.get('train'), [0, 1, 2].map((car) => ({ id: `train-${car}`, car, at: { x: 0, y: 4.6, z: 0 }, land: { x: 0, y: 2.8, z: 0 } })));
  hooks.add(rides.get('cable'), [-1, 1].map((s) => ({ id: `cable-${s}`, car: 0, at: { x: 0, y: roof + 1.8, z: s * (hz - 2) }, land: { x: 0, y: roof, z: s * (hz - 2) } })));
  return { rides, hooks };
}
