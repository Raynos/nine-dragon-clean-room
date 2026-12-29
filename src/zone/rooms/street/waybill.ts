import type { Shape } from '../../../look/parts/shape';
import { DARK, PAPER, painted } from '../../../look/things/make';

const blue = painted([.033, .166, .234], { wet: .46, grime: .34 });
const orange = painted([.73, .2, .039], { grime: .56 });

// Readable by the missing corner and the punch count as well as the dye.
export function ticket(s: Shape, x: number, y: number, z: number, n: number) {
  const short = n % 2 !== 0;
  s.quad([x - .093, y, z], [x + .093, y, z], [x + .093, y + .174, z], [x - .093, y + .174, z], PAPER);
  s.quad([x - .093, y + .174, z], [x + .093, y + .174, z],
    [x + (short ? .093 : .041), y + .226, z], [x - (short ? .041 : .093), y + .226, z], PAPER);
  s.box([x - .093, y + .121, z], [x + .093, y + .157, z + .002], short ? orange : blue, { skip: 'z' });
  for (const u of short ? [-.016] : [-.055, .021])
    s.box([x + u, y + .037, z], [x + u + .032, y + .063, z + .002], DARK, { skip: 'z' });
}
