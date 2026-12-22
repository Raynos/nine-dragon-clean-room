// What stands far behind an open side of the city (row L16, picture 07): two rows of hills with haze between them, and 250 m down the lights
// of a low city on both banks of a river. It is painted into the sky behind everything, so it costs no draw: about six noises for a dot of sky.
import { exp2, mx_noise_float } from 'three/tsl';
import { abs, clamp, dot, exp, float, floor, fract, hash, length, log2, max, mix, normalize, smoothstep, step, vec2, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** m from the car down to the low city */
export const DOWN = 250;
/** TSL: how far the two rows of hills cover the sky along `d`, 0 to 1: the far one and the near one */
export function ridges(d: N): { far: N; near: N } {
  const n: N = normalize(d.xz), row = (a: number, b: number, wide: number, seed: number): N => (mx_noise_float(n.mul(wide).add(seed)) as N).mul(b).add((mx_noise_float(n.mul(wide * 3.7).add(seed + 5)) as N).mul(b * 0.36)).add(a), over = (h: N): N => smoothstep(h.add(0.0014), h.sub(0.0014), d.y);
  return { far: over(row(0.05, 0.045, 2.6, 4)), near: over(row(0.012, 0.034, 1.9, 21)) };
}
/** TSL: the sky `open` with the hills before it: `under` is the air below the skyline, `low` the sky at it */
export function withHills(open: N, under: N, low: N, d: N): N {
  // (down in the valley the haze is thicker toward the hills, and right below one looks through it at dark ground)
  const { far, near } = ridges(d), ground: N = under.mul(mix(float(0.95), float(0.3), smoothstep(-0.05, -0.42, d.y))); return mix(mix(mix(open, mix(under, low, 0.3).mul(0.72), far), under.mul(0.6), near), ground, smoothstep(0, -0.09, d.y));
}
/** TSL: the lights of the low city along `d`, by how much of them is on; `gone` as in the gorge, so that they go by with it */
export function lowCity(d: N, gone: N, on: N, low: N): N {
  const t: N = float(DOWN).div(max(d.y.negate(), 0.02)), P: N = vec2(d.x.mul(t), d.z.mul(t).add(gone)), away: N = exp(t.div(-5200)).mul(smoothstep(0.035, 0.07, d.y.negate()));
  // the river, and how closely people live beside it
  const bank: N = abs(P.x.add(1050).add((mx_noise_float(vec2(P.y.div(900), 3)) as N).mul(420))), river: N = smoothstep(135, 118, bank), quarter: N = clamp((mx_noise_float(P.div(310)) as N).mul(1.7).add(0.3), 0.02, 1);
  // (streets: every seventh row of lamps stands close, and the quays)
  const line = (v: N): N => smoothstep(9, 4, abs(fract(v.div(96)).sub(0.5)).mul(96)), street: N = max(line(P.x.add(P.y.mul(0.22))), line(P.y.sub(P.x.mul(0.22)))), quay: N = smoothstep(26, 8, abs(bank.sub(150))), crowd: N = max(quarter.mul(street.mul(0.9).add(0.28)), quay).mul(river.oneMinus());
  // (further off one lamp stands for a block, and then for a quarter: each doubling of the way doubles the cells)
  const cell: N = exp2(floor(log2(max(t.div(420), 1)))).mul(10), q: N = P.div(cell), id: N = floor(q), dice = (k: number): N => hash(dot(id.add(2000), vec2(1, 4099)).add(k)), a: N = dice(1), b: N = dice(77);
  // (a dot of the picture covers more ground the flatter one looks; where it covers a whole cell there is the mean, or the lamps would swim)
  // (they are balls of light, not spots on the ground: seen flat they keep their height)
  const flat: N = clamp(d.y.negate(), 0.22, 1), dotted: N = t.mul(0.0011).div(max(d.y.negate(), 0.05)).div(cell), r: N = max(t.mul(0.0015).div(cell), 0.07), ahead: N = normalize(d.xz), e: N = fract(q).sub(vec2(a, b).mul(0.5).add(0.25)), lamp: N = smoothstep(r, r.mul(0.3), length(vec2(dot(e, ahead).mul(flat), e.x.mul(ahead.y).sub(e.y.mul(ahead.x))))), some: N = crowd.mul(0.9);
  const hue: N = mix(mix(vec3(1, 0.62, 0.3), vec3(1, 0.24, 0.42), step(0.72, b)), vec3(0.45, 0.7, 1), step(0.88, b)), mean: N = vec3(0.95, 0.52, 0.36).mul(some).mul(r.mul(r).mul(1.4).div(flat));
  // the river holds a little of the sky, and long smears of the lamps on its banks
  const smear: N = (mx_noise_float(vec2(P.y.div(7), P.x.div(90))) as N).mul(0.5).add(0.5).pow(3).mul(river), water: N = low.mul(0.5).mul(river).add(vec3(1, 0.5, 0.3).mul(smear).mul(0.9).mul(on));
  return mix(hue.mul(lamp).mul(step(some.oneMinus(), a)), mean, smoothstep(0.6, 1.6, dotted)).mul(b.mul(b).mul(9).add(3.4)).mul(on).add(water).mul(away);
}
