// The grounds that the light is tried on: my own cut with streets over streets, and the look rows' lane, which I only light.
import { Shape, type V3 } from '../../src/look/parts/shape';
import { LANE, SPOTS as LANE_SPOTS, lane } from '../../src/look/stand/street';
import { GORGE_BOXES, GORGE_SPOT, gorge } from '../../src/look/stand/gorge';
import type { Turned } from '../../src/look/light/boxes';
import type { Source } from '../../src/look/light/light';
import type { District } from '../../src/look/light/power';
import { CUT, SPOTS as CUT_SPOTS, canyon, districts } from './canyon';

export interface Spot { eye: V3; yaw: number; pitch: number; fov?: number }
export interface Ground {
  shape: Shape; /** the wet floor that a mirror lies on: a mirror leaves out all that wears its own material */ street: Shape; solids: Turned[]; sources: Source[]; districts: District[]; spots: Record<string, Spot>;
  water?: { wide: number; long: number; y: number };
  /** where people light a lamp when the power goes */
  hands?: V3[];
  /** the height of the wet floor that is mirrored for an eye at this height */
  wetAt(y: number): number;
}
type Box = readonly [V3, V3];
const solid = ([a, b]: Box): Turned => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: (b[0] - a[0]) / 2, hy: (b[1] - a[1]) / 2, hz: (b[2] - a[2]) / 2 });

export function cutGround(): Ground {
  const street = new Shape(), c = canyon(street);
  return { ...c, street, districts: districts(), spots: CUT_SPOTS, water: { wide: CUT.wide, long: CUT.long, y: c.water }, wetAt: (y) => { const L = Math.floor(y / CUT.step) * CUT.step; return L <= c.bottom ? c.water : L; } };
}

/** (rough boxes that follow the numbers of `lane`; the look rows are writing the true list) */
export function laneGround(): Ground {
  const shape = new Shape(), street = new Shape(); lane(shape, street);
  const { half, long } = LANE, high = 3.7 + 8 * 2.95, boxes: Box[] = [
    [[-60, -2, -long - 6], [60, -0.05, 12]],
    // (the shops are open and 2.4 m deep: the wall stands behind them, and closes over them)
    [[-half - 14, 0, -long - 6], [-half - 2.4, high, 12]], [[half + 2.4, 0, -long - 6], [half + 14, high, 12]],
    [[-half - 2.4, 3.3, -long - 6], [-half - 0.1, high, 12]], [[half + 0.1, 3.3, -long - 6], [half + 2.4, high, 12]],
    [[-half, 9, -22.3], [half, 12.4, -19.7]], [[-half, 8.3, -35.3], [half, 8.9, -32.7]], [[-half, 14.8, -48.4], [half, 18.2, -45.6]], [[-half, 11.4, -61.5], [half, 12.2, -58.5]], [[-half, 16.8, -75.3], [half, 20.2, -72.7]],
  ];
  const { tower, ...spots } = LANE_SPOTS; void tower;
  return { shape, street, solids: boxes.map(solid), sources: shape.lamps.map((l) => ({ ...l, circuit: 1 })), spots, wetAt: () => 0, districts: [{ id: 'lane', streets: [{ circuit: 1, lo: [-20, -1, -long], hi: [20, high, 12] }] }] };
}

/** on counters, sills and stools down both sides, uneven as people are */
const HANDS: V3[] = [[-4.6, 1.2, -3.4], [4.5, 1.15, -5.2], [-4.3, 1.25, -9.1], [4.7, 1.2, -11.6], [-4.7, 1.1, -14.8], [4.2, 1.3, -17.9], [-4.5, 1.2, -22.4], [4.6, 1.15, -26], [-4.1, 1.25, -31.5], [4.4, 1.2, -36.8], [-4.6, 1.2, -43], [4.5, 1.2, -51], [-1.9, 1.15, -19.5], [2.3, 1.1, -29]];
/** the look rows' deep street, framed like the approved picture 02b */
export function gorgeGround(): Ground {
  // eight streets one behind the other, so that a cut runs down the gorge
  const shape = new Shape(), street = new Shape(), part = (z: number): number => Math.min(7, Math.max(0, Math.floor((6 - z) / 22))); gorge(shape, street);
  return { shape, street, solids: GORGE_BOXES.map(solid), sources: shape.lamps.map((l) => ({ ...l, circuit: 1 + part(l.at[2]) })), spots: { gorge: GORGE_SPOT }, wetAt: () => 0, hands: HANDS, districts: [{ id: 'gorge', streets: Array.from({ length: 8 }, (_, i) => ({ circuit: 8 - i, lo: [-40, -1, i === 0 ? -260 : 6 - 22 * (8 - i)] as const, hi: [40, 130, i === 7 ? 12 : 6 - 22 * (7 - i) - 0.1] as const })) }] };
}
