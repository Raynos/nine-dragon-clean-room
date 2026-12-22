// The roof of the hall drips into the water: thin rings that open and die, here and there and never in step. One hears them, and they are what her steps hide among.
import { Fn, dot, float, floor, fract, length, max, sin, smoothstep, step, vec2, vec3 } from '../../look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** which way the drops lean the water at a place (x, z), and how bright their rings are there, 0 to 1. `share`: of all places, so many are dripped on */
export const drips = (p: N, t: N, share = 0.5): N => Fn(() => {
  const lean: N = vec2(0).toVar(), bright: N = float(0).toVar();
  for (const [size, k] of [[1.7, 1], [2.6, 7]] as const) {
    const q: N = p.xz.div(size), cell: N = floor(q), r = (n: number, of: N = cell): N => fract(sin(dot(of, vec2(127.1, 311.7)).add(n * 17.3 + k)).mul(43758.5453)), turn: N = t.mul(r(1).mul(0.25).add(0.45)).add(r(2).mul(9)), age: N = fract(turn), once: N = cell.add(vec2(floor(turn).mul(3.7), floor(turn).mul(-1.9)));
    // (each time somewhere else in its cell, and not every time)
    const to: N = q.sub(cell).sub(vec2(r(3, once), r(4, once)).mul(0.4).add(0.3)).mul(size), d: N = length(to), off: N = d.sub(age.mul(0.52)), left: N = float(1).sub(age).mul(float(1).sub(age)), here: N = step(r(5, once), float(share)).mul(left), line: N = smoothstep(0.022, 0, off.abs()).add(smoothstep(0.018, 0, off.add(0.1).abs()).mul(0.45)).mul(here);
    bright.addAssign(line); lean.addAssign(to.div(max(d, 0.02)).mul(line).mul(0.7));
  }
  return vec3(lean, bright.clamp(0, 1));
})();
