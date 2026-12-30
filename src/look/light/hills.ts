// What stands far behind an open side of the city (row L16, picture 07): two rows of hills with haze between them, and 250 m down the lights
// of a low city on both banks of a river. It is painted into the sky behind everything, so it costs no draw: about six noises for a dot of sky.
import { exp2, mx_noise_float } from 'three/tsl';
import { abs, clamp, dFdx, dFdy, dot, exp, float, floor, fract, fwidth, hash, length, log2, max, mix, normalize, smoothstep, sqrt, step, vec2, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** m from the car down to the low city */
export const DOWN = 250;
/** TSL: how far the two rows of hills cover the sky along `d`, 0 to 1: the far one and the near one */
export function ridges(d: N): { far: N; near: N } {
  const n: N = normalize(d.xz), fold = (wide: number, seed: number): N => float(1).sub(abs(mx_noise_float(n.mul(wide).add(seed)) as N).mul(2)),
    // (long backs, on them ribs that come to an edge, and the small teeth of woods and rocks)
    row = (a: number, b: number, wide: number, seed: number): N => (mx_noise_float(n.mul(wide).add(seed)) as N).mul(b).add(fold(wide * 4.3, seed + 5).mul(b * 0.3)).add(fold(wide * 17, seed + 9).mul(b * 0.09)).add((mx_noise_float(n.mul(wide * 90)) as N).mul(b * 0.045)).add(a), over = (h: N): N => smoothstep(h.add(0.0014), h.sub(0.0014), d.y);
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
  const line = (v: N): N => smoothstep(9, 4, abs(fract(v.div(74)).sub(0.5)).mul(74)), street: N = max(line(P.x.add(P.y.mul(0.22))), line(P.y.sub(P.x.mul(0.22)))), quay: N = smoothstep(26, 8, abs(bank.sub(150))), crowd: N = max(quarter.mul(street.mul(1.3).add(0.09)), quay).mul(river.oneMinus());
  // (further off one lamp stands for a block, and then for a quarter: each doubling of the way doubles the cells)
  const cell: N = exp2(floor(log2(max(t.div(420), 1)))).mul(10), q: N = P.div(cell), id: N = floor(q), dice = (k: number): N => hash(dot(id.add(2000), vec2(1, 4099)).add(k)), a: N = dice(1), b: N = dice(77);
  // (a dot of the picture covers more ground the flatter one looks; where it covers a whole cell there is the mean, or the lamps would swim)
  // (they are balls of light, not spots on the ground: seen flat they keep their height)
  const flat: N = clamp(d.y.negate(), 0.22, 1), dotted: N = t.mul(0.0011).div(max(d.y.negate(), 0.05)).div(cell), r: N = max(t.mul(0.0015).div(cell), 0.07), ahead: N = normalize(d.xz), e: N = fract(q).sub(vec2(a, b).mul(0.5).add(0.25)), lamp: N = smoothstep(r, r.mul(0.3), length(vec2(dot(e, ahead).mul(flat), e.x.mul(ahead.y).sub(e.y.mul(ahead.x))))), some: N = crowd.mul(0.9);
  const hue: N = mix(mix(vec3(1, 0.62, 0.3), vec3(1, 0.24, 0.42), step(0.72, b)), vec3(0.45, 0.7, 1), step(0.88, b)), mean: N = vec3(0.95, 0.52, 0.36).mul(some).mul(r.mul(r).mul(1.4).div(flat));
  // the river: smooth, a little of the sky, darker in the middle, and by the banks a soft shine of the quays' lamps, with no edge anywhere
  const shine: N = smoothstep(0.05, 0.5, mx_noise_float(vec2(d.x.div(max(d.z.abs(), 0.05)).atan().mul(9), 7)) as N).mul(smoothstep(20, 125, bank));
  const water: N = low.mul(mix(float(0.17), float(0.3), smoothstep(20, 130, bank))).add(vec3(1, 0.5, 0.28).mul(shine).mul(0.07).mul(on)).mul(river);
  // a few homes on the slopes, up to two thirds of the near ridge
  const S: N = vec2(normalize(d.xz).x.mul(330), d.y.mul(420)), sid: N = floor(S), sa: N = hash(dot(sid.add(900), vec2(1, 613))), sb: N = fract(sa.mul(97)), slope: N = smoothstep(0.34, 0.1, length(fract(S).sub(vec2(sa, sb).mul(0.4).add(0.3)))).mul(step(0.955, sa)).mul(smoothstep(0.012, 0.0, d.y)).mul(smoothstep(-0.075, -0.05, d.y)).mul(vec3(1, 0.6, 0.32)).mul(1.1).mul(on);
  return mix(hue.mul(lamp).mul(step(some.oneMinus(), a)), mean, smoothstep(0.6, 1.6, dotted)).mul(b.mul(b).mul(9).add(3.4)).mul(on).add(water).mul(away).add(slope);
}

/** The open city's hills are fixed to the ground. Intersect the view with
 * two ranges outside the farthest harbour lots, then sample the crest and
 * its folds at the bearing of the hit. The old angular hills stood higher
 * every time the player climbed, with skyscrapers floating behind them. */
export function headlands(air: N, under: N, low: N, d: N, eye: N, lights: N, sun: N): N {
  const flat = max(length(d.xz), .0001), axis = d.xz.div(flat).toVar();
  const grade = d.y.div(flat), along = dot(axis, eye.xz), side = eye.x.mul(axis.y).sub(eye.z.mul(axis.x));
  const px = max(.00045, length(fwidth(d)).mul(.57));
  let out = air;
  for (const [radius, mean, relief, seed, haze] of [[5950, 587, 405, 41, .67], [3090, 342, 278, 17, .27]] as const) {
    const distance = sqrt(max(1, float(radius * radius).sub(side.mul(side)))).sub(along);
    const here = eye.xz.add(axis.mul(distance)).div(radius);
    const height = eye.y.add(grade.mul(distance)).toVar('headlandHeight' + seed);
    const shoulder = mx_noise_float(here.mul(4.2).add(seed)) as N;
    const spur = mx_noise_float(here.mul(13.7).add(seed + 5)) as N;
    const crag = mx_noise_float(here.mul(67).add(seed + 9)) as N;
    const broad = shoulder.add(abs(spur).mul(.40)).mul(relief).add(mean);
    const ribs = mx_noise_float(vec3(here.mul(43), height.mul(.0078))) as N;
    const stony = mx_noise_float(vec3(here.mul(186), height.mul(.042))) as N;
    const crest = broad.add(crag.mul(24)).add(stony.mul(7));
    const delta = crest.sub(height), width = px.mul(distance).add(.8);
    // Measure the fall of the ground per metre along the ridge, independent
    // of lens, roll and distance. One side of each spur catches the sun.
    const reliefAt = broad.add(crag.mul(13)).add(ribs.mul(21)).add(stony.mul(2.3));
    const across = vec2(here.y.negate(), here.x);
    const arc = vec2(dot(across, dFdx(here)), dot(across, dFdy(here))).mul(radius);
    const tilt = dot(vec2(dFdx(reliefAt), dFdy(reliefAt)), arc).div(max(.01, dot(arc, arc)));
    const facing = here.add(across.mul(tilt)).negate();
    const normal = normalize(vec3(facing.x, .73, facing.y)).toVar('headlandNormal' + seed);
    const sunlit = max(0, dot(normal, sun));
    const bare = smoothstep(.34, .83, ribs.add(stony.mul(.51)).add(normal.y.mul(.27)));
    const tone = mix(vec3(.362, .432, .439), vec3(.553, .519, .492), bare);
    const rock = under.mul(tone).mul(sunlit.mul(.58).add(.66).add(stony.mul(.18)));
    const mist = smoothstep(-70, 390, delta).mul(.29).add(haze + .032);
    const slope = mix(rock, low.mul(.72), mist.min(.87));
    const land = mix(under.mul(.61), slope, smoothstep(-99, 111, height.add(spur.mul(58))));
    const far = mix(land, under.mul(.39), lights.mul(.31));
    out = mix(out, far, smoothstep(width.negate(), width, delta));
  }
  return out;
}
