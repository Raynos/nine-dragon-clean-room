// Where everything of the last street stands (mission 9), in the winding gate's own metres (where.ts), y up: for whoever builds it, lights it or plays on it. The street itself, its
// gate and the stair behind it are the city's; measured on its own pieces: fifteen steps down to a landing, and beside them the next flight, that goes back under the street.
import type { Vec } from '../../core/hook';
import { GATE } from '../../districts/riverside-street/where';
import { fromGate } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), DOWN = -2.55, FACE = Math.PI / 2;
export const STREET = {
  /** the gate, half its opening, and the post one winds at */ gate: 0, open: GATE.open, high: GATE.high, post: V(GATE.open + 0.65, 0, 0.36),
  /** the first step, and the landing */ top: -0.6, foot: V(0, DOWN, -4.3), /** the landing's middle */ landing: V(1.2, DOWN, -6.6),
  /** the steel comes down there across the head of the second flight: its middle, half as wide, and how high it stands open */ steel: V(2.82, DOWN, -4.45), wide: 1.3, tall: 2.3,
  /** her door, as he stands before it, and where he comes out; the turn of whoever does */ door: fromGate(-1.1, -4.5), house: fromGate(-1.1, -3.3), out: -96 * Math.PI / 180,
  /** where the family sits, against the wall on the way to the gate; the father stands before it */ father: V(-6.9, 0, 1.5), family: V(-5.6, 0, 0.6),
  /** from here on he is before the gate, and her collectors come (x, m); and who is beaten begins again here, his face to it */ near: -5.2, again: V(-5.6, 0, 2.3), facing: FACE,
  /** her tables on their sides across the way to the gate, from the wall as far as z (m) */ tables: { x: -7.6, from: -1.5, to: 3.3, high: 0.86, thick: 0.42 },
} as const;
/** the way from her door to the gate, round the corner of her house */
export const WAY: readonly Vec[] = [fromGate(3, -1.5), fromGate(5, -3.6), V(-7.6, 0, 2.3), V(-1.2, 0, 2.3)];
/** where he comes into the street, and the way he faces */ export const COMES = { at: fromGate(-6.4, -1.1), facing: 0 } as const;
/** how high the ground is there, for whoever stands at about that height: the street, the stair, the landing, and the flight that goes on under the street */
export function groundAt(x: number, z: number, y = 0): number {
  const { foot, top, steel } = STREET; if (y < -1.2 && x > 1.4 && z > steel.z) return foot.y + Math.max(-1, (steel.z - z) / 3.7) * -foot.y;
  return z > top ? 0 : z < foot.z ? foot.y : ((top - z) / (top - foot.z)) * foot.y;
}
