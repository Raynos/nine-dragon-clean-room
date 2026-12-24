// Nothing is drawn outside the 500 m cube (the owner, 23 December 2026): the city ends at its sides, and past them there is only the sky, with the far towers and hills painted
// into it (src/look/light/hills.ts). So whatever reaches past a side is cut before it goes to the graphics chip, and is neither kept nor drawn, in the picture or in a shadow:
//
//   squeeze(mesh.pos, mesh.at)     the city's own cells (src/page/cells.ts), of which some walls stick out by up to 1.7 m
//   trimmed(corners)               a flat sheet, for the water (src/page/water.ts)
//
// The districts keep themselves inside; tests/zone/in-the-cube.test.ts tells of one that does not. None of it needs a clipping plane, which every material would pay for.
import { CUBE_HALF as H, CUBE_TOP as T } from '../core/space';

/** m from the point to the nearest side; more than 0: outside */
export const past = (x: number, y: number, z: number): number => Math.max(Math.abs(x) - H, Math.abs(z) - H, y - T, -y);

/** Lays every corner that is outside on to the side it is past, so that a wall which crosses it stays closed, with a flat end. `at`: where the zero of these corners lies in the
 *  city. Exact for what stands square to the side; a slanting piece leans a little, so this is for a metre or two and no more */
export function squeeze(pos: Float32Array, [ax, ay, az]: readonly [number, number, number]): void {
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i]! + ax, y = pos[i + 1]! + ay, z = pos[i + 2]! + az; if (past(x, y, z) <= 0) continue;
    pos[i] = Math.min(H, Math.max(-H, x)) - ax; pos[i + 1] = Math.min(T, Math.max(0, y)) - ay; pos[i + 2] = Math.min(H, Math.max(-H, z)) - az;
  }
}

/** A flat outline, x and z in order, as far as it lies in the cube; under three corners: nothing of it does */
export function trimmed(outline: readonly (readonly [number, number])[]): [number, number][] {
  let left = outline.map(([x, z]): [number, number] => [x, z]);
  for (const [k, s] of [[0, 1], [0, -1], [1, 1], [1, -1]] as const) left = left.flatMap((p, i) => {
    const q = left[(i + 1) % left.length]!, a = p[k] * s - H, b = q[k] * s - H, cross: [number, number][] = a * b < 0 ? [[p[0] + (q[0] - p[0]) * a / (a - b), p[1] + (q[1] - p[1]) * a / (a - b)]] : [];
    return a <= 0 ? [p, ...cross] : cross;
  });
  return left;
}
