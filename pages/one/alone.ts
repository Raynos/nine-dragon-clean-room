// The second net under a fight. Whoever ends up where no man can reach him (inside the car, with the fight on its roof) would stand there for ever:
// after so many seconds the beat begins again by itself. The first net is that he comes back where he fell from (src/move/cars.ts).
import type { Vec } from '../../src/core/hook';

/** s, and how far off a man may be and still be at him (m); on a roof he must also be as high as he is, give or take this */
export const ALONE = 20, NEAR = 30, LEVEL = 2.2;

/** says true once he has been alone in a fight for too long. `level`: height parts them (a roof and what is under it) */
export function alone(level: boolean): (dt: number, him: Vec, men: readonly { readonly pos: Vec; readonly alive: boolean }[]) => boolean {
  let t = 0;
  return (dt, him, men) => {
    const here = men.filter((m) => m.alive), near = here.some(({ pos: p }) => Math.hypot(p.x - him.x, p.y - him.y, p.z - him.z) < NEAR && (!level || Math.abs(p.y - him.y) < LEVEL));
    t = here.length && !near ? t + dt : 0; return t > ALONE;
  };
}
