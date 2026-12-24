// What stands far behind an open side of the city (row L16, picture 07): two rows of hills with haze between them, and 250 m down the lights
// of a low city on both banks of a river. It is painted into the sky behind everything, so it costs no draw: about six noises for a dot of sky.
import { exp2, mx_noise_float, select as pick } from 'three/tsl';
import { abs, atan, clamp, dot, exp, float, floor, fract, fwidth, hash, length, log2, max, mix, normalize, smoothstep, step, vec2, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const select = pick as (...a: N[]) => N;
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
/** TSL: rows of towers far behind it all, each row paler than the one before it, and one spire at `spire` (a way on the ground, of length 1). It is painted into the sky and
 *  costs no draw. `air` is the sky behind them, `under` the haze at their feet, `on` how much of their light is on (0: by day, when the windows are only a shade darker) */
export function farTowers(air: N, under: N, low: N, on: N, d: N, spire: readonly [number, number] = [-0.24, 0.97]): N {
  const flat: N = max(length(d.xz), 1e-3), e: N = d.y.div(flat).toVar(), round: N = atan(d.z, d.x).div(Math.PI * 2).toVar(), dot1: N = max(fwidth(e), 0.0006).toVar(); const byDay: N = smoothstep(0.4, 0, on).mul(0.3).oneMinus(); let c: N = air;
  // (from the back to the front: towers round the horizon, the height of the row and how much more the tall ones have, how dark, seed)
  for (const [many, base, more, dark, seed] of [[96, 0.075, 0.2, 0.2, 11], [70, 0.05, 0.17, 0.36, 37], [118, 0.03, 0.085, 0.52, 71]] as const) {
    const a: N = round.mul(many).add(seed * 0.37), id: N = floor(a).add(many * 2), x: N = fract(a), dice = (k: number): N => hash(id.mod(many).mul(7).add(seed * 101 + k)), h: N = dice(1), kind: N = dice(2);
    // (they stand in clumps, with low roofs between them)
    const clump: N = smoothstep(0.3, 0.75, hash(floor(id.mod(many).div(5)).add(seed * 13))).mul(0.75).add(0.25), top: N = h.mul(h).mul(more).mul(clump).add(base), off: N = abs(x.sub(0.5)), wide: N = dice(3).mul(0.2).add(0.3);
    // (a body, on most a narrower storey or two on top, on some a mast; between two of them a low roof)
    const step2: N = select(kind.greaterThan(0.35), top.mul(1.07).add(0.004), top), mast: N = select(kind.greaterThan(0.8), top.mul(1.22).add(0.01), 0), roof: N = max(max(select(off.lessThan(wide), top, dice(4).mul(0.6).add(0.35).mul(base)), select(off.lessThan(wide.mul(0.55)), step2, 0)), select(off.lessThan(0.018), mast, 0)), on1: N = smoothstep(dot1.negate(), dot1, roof.sub(e));
    // windows: storeys and rooms, one of three lit, a few of them cold; where they are finer than a dot there is their mean
    const room: N = vec2(a.mul(13), e.mul(210)), cell: N = floor(room), fine: N = smoothstep(0.75, 0.35, dot1.mul(210)), q: N = fract(room).sub(0.5), pane: N = step(abs(q.x), 0.27).mul(step(abs(q.y), 0.3)), who: N = hash(cell.x.add(4000).add(cell.y.mul(173)).add(seed)), lamp: N = mix(vec3(1, 0.56, 0.26), vec3(0.55, 0.78, 1), step(0.9, fract(who.mul(57)))).mul(step(0.7, who)).mul(fract(who.mul(31)).mul(0.8).add(0.35));
    const body: N = mix(under, low, 0.45).mul(1 - dark).mul(byDay).mul(kind.mul(0.16).add(0.92)).mul(pane.mul(fine).mul(0.14).oneMinus()), feet: N = smoothstep(0.1, -0.01, e).mul(0.6), lit: N = mix(vec3(0.12, 0.075, 0.05), lamp.mul(pane), fine).mul(on).mul(0.35 + dark).mul(feet.oneMinus());
    c = mix(c, mix(body, mix(under, low, 0.6).mul(1 - dark * 0.45), feet).add(lit), on1);
  }
  // the spire: behind the front row of these it would be lost, so it stands alone in the haze, thinner at each of its four steps
  const side: N = abs(d.x.mul(spire[1]).sub(d.z.mul(spire[0])).div(flat)), ahead: N = step(0, d.x.mul(spire[0]).add(d.z.mul(spire[1]))), wideAt: N = select(e.lessThan(0.17), 0.016, select(e.lessThan(0.215), 0.011, select(e.lessThan(0.245), 0.0065, float(0.0016).mul(smoothstep(0.31, 0.25, e))))), tower: N = smoothstep(dot1, 0, side.sub(wideAt)).mul(ahead).mul(step(e, 0.31)).mul(smoothstep(0.02, 0.12, e));
  const bands: N = step(0.45, fract(e.mul(130))).mul(smoothstep(0.75, 0.35, dot1.mul(130))).mul(step(e, 0.245)), crown: N = smoothstep(0.012, 0, abs(e.sub(0.25))); return mix(c, mix(under, low, 0.45).mul(0.6).mul(byDay).add(vec3(1, 0.72, 0.42).mul(bands.mul(0.3).add(crown.mul(0.8))).mul(on)), tower.mul(0.9));
}
