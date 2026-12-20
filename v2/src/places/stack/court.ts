// Furnish the temple roof, Clock Yard, Lift Hall and Kite Ledge. The old
// shrine and signal clock stand on the foundations laid in square.ts.
import type { Build, P3 } from '../build';
import { SQUARE_Y as F } from '../../ground/atlas';
import { pendant } from './streets';

// North side of the Bell Porch, facing the racer coming up the tea gallery.
// Leave the running line to the stairs clear along its southern side.
export const BELL: P3 = [0.26, 5, -46.54];

export function court(b: Build) {
  const [x, y, z] = BELL;
  b.box('wood', [x - 1.26, x + 1.26], [F + y, F + y + 3.56], [z - 0.92, z + 0.91], { ghost: true });
  pendant(b, [x - 1.44, y + 3.31, z + 0.72], 'amber', 0.39, 11, 4);
}
