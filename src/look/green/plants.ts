// What grows in the city (row L12): a pot of big leaves, bougainvillea in a pot, and the climber, which is what is seen most: a
// thick bush over a roof's or a balcony's edge that hangs down in tresses. All leaves go into one `Green`, so a plant more is no
// draw more; pots go into the street's own `Shape`. Every plant stands or hangs at its origin and faces +z.
//
// Triangles: pot of leaves 1,300 near, 60 far. Bougainvillea 17,000 near. A climber 3 m wide and 2 m long 3,000 from 12 m on.
import type { Shape, V3 } from '../parts/shape';
import { dice } from '../stand/street';
import { between, type Dice } from '../things/make';
import { potOf } from '../things/market';
import type { Green, Kind, Near, RGB } from './green';

export interface Grow { seed: number; /** 0 from 12 m on, 1 across the street, 2 within 4 m of the lens */ near: Near }
const STALK: RGB = [.17, .25, .06], BARK: RGB = [.16, .11, .06], unit = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
/** one plant's own tone, and each leaf a little off it */
const toned = (r: Dice, own: RGB, k: number): RGB => { const m = k * between(r, .8, 1.2), warm = between(r, -.08, .1); return [own[0] * m * (1 + warm), own[1] * m, own[2] * m * (1 - warm)]; };
const OWN: readonly RGB[] = [[1, 1, 1], [1.12, 1.06, .8], [.9, 1, .95], [1.2, 1.12, .7]];

/** A clay pot with big leaves on long stems. `size` is about its height. */
export function leafPot(g: Green, s: Shape | null, o: Grow & { size?: number; pot?: boolean }): void {
  const r = dice(o.seed * 41 + 6), z = o.size ?? .6, { near } = o, foot = o.pot === false ? 0 : z * .36, q = z * .21; if (s && foot) potOf(s, q, foot, near);
  const own = OWN[Math.floor(r() * 4)]!, main: Kind = (['pothos', 'heart', 'rubber', 'pothos'] as const)[Math.floor(r() * 4)]!, n = near === 2 ? 24 : near ? 18 : 13;
  for (let i = 0; i < n; i++) {
    const h = (i + .5) / n, a = i * 2.4 + between(r, -.35, .35), out = z * (.5 - .3 * h) * between(r, .7, 1.2), up = foot + z * (.12 + .6 * h ** .8) * between(r, .85, 1.12), base: V3 = [Math.cos(a) * q * .3, foot * .88, Math.sin(a) * q * .3], tip: V3 = [Math.cos(a) * out, up, Math.sin(a) * out], beat = r();
    if (near) { const m = near > 1 ? 5 : 3; g.stem(Array.from({ length: m }, (_, j): V3 => { const t = j / (m - 1), b = t ** 1.6; return [base[0] + (tip[0] - base[0]) * b, base[1] + (tip[1] - base[1]) * Math.sin(t * 1.75) / Math.sin(1.75), base[2] + (tip[2] - base[2]) * b]; }), z * .011, STALK, { sides: near > 1 ? 5 : 3, sway: .8, beat }); }
    // the youngest leaves stand on top and are the brightest; one in fifteen is on its way out
    const k = r(), kind: Kind = k < .04 ? 'dry' : k < .09 ? 'yellow' : h > .72 && r() < .6 ? 'young' : main === 'pothos' && r() < .3 ? 'old' : main;
    g.leaf({ at: tip, long: z * between(r, .3, .44) * (1.1 - h * .3) * (near ? 1 : 1.15), kind, near, yaw: a + between(r, -.4, .4), rise: between(r, .1, .55) + h * .35, droop: between(r, .5, 1.25), roll: between(r, -.45, .45), fold: between(r, .12, .4), tint: toned(r, own, 1), open: .35 + .65 * h, sway: .8, beat });
  }
}

/** how a leaf must be turned to grow along `d` with its upper face to `N` */
function facing(d: V3, N: V3): { yaw: number; rise: number; roll: number } {
  const [x, y, z] = unit(...d), yaw = Math.atan2(z, x), rise = Math.asin(Math.max(-1, Math.min(1, y))), c = Math.cos(yaw), s = Math.sin(yaw), up = -Math.sin(rise) * c * N[0] + Math.cos(rise) * N[1] - Math.sin(rise) * s * N[2], side = -s * N[0] + c * N[2];
  return { yaw, rise, roll: Math.atan2(-side, up) };
}
/** two ways along the face that `N` stands on: level, and as steeply down as it goes */
const along = (N: V3): [V3, V3] => { const a = unit(-N[2], 0, N[0] || 1e-3); return [a, unit(N[1] * a[2], -Math.hypot(N[0], N[2]), -N[1] * a[0])]; };
/** one flower of three paper petals; `out` is the way it looks */
function flower(g: Green, r: Dice, at: V3, out: V3, size: number, near: Near, shade: number, open: number, round: number): void {
  const spin = r() * 6.28, [ta, tb] = along(out), beat = r(), kind: Kind = r() < .42 ? 'pale' : 'bract', k = shade * between(r, .75, 1.2), tint: RGB = [1.75 * k, 1.5 * k, .85 * k];
  for (let i = 0; i < 3; i++) { const a = spin + i * 2.094, c = Math.cos(a), q = Math.sin(a), lift = between(r, .3, .85), N = unit(out[0] - (ta[0] * c + tb[0] * q) * lift, out[1] - (ta[1] * c + tb[1] * q) * lift, out[2] - (ta[2] * c + tb[2] * q) * lift); g.leaf({ ...facing([0, 1, 2].map((j) => ta[j]! * c + tb[j]! * q + out[j]! * lift) as unknown as V3, N), at, long: size * between(r, .85, 1.1), kind, near: near ? 1 : 0, droop: -.35, fold: .3, wide: 1.25, tint, open, sway: 1, beat, out, round }); }
}

/** Bougainvillea in a pot: long arching branches, their flowers in tight bunches at the ends. */
export function bougainvillea(g: Green, s: Shape | null, o: Grow & { size?: number; pot?: boolean }): void {
  const r = dice(o.seed * 43 + 9), z = o.size ?? .7, { near } = o, foot = o.pot === false ? 0 : z * .28, q = z * .19, n = near === 2 ? 13 : near ? 9 : 6, shade = between(r, .85, 1.15); if (s && foot) potOf(s, q, foot, near);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(), out = between(r, .3, .78) * z, top = foot + between(r, .25, .72) * z, beat = r(), at = (t: number): V3 => [Math.cos(a) * out * t ** 1.2, foot * .9 + (top - foot * .9) * Math.sin(t * 2.1) / Math.sin(2.1) * (1.14 - t * .14), Math.sin(a) * out * t ** 1.2];
    if (near) g.stem((near > 1 ? [0, .2, .4, .6, .8, 1] : [0, .4, .75, 1]).map(at), z * .009, BARK, { sides: near > 1 ? 5 : 3, sway: .9, beat });
    for (let j = 0, m = near > 1 ? 16 : near ? 9 : 4; j < m; j++) { const b = at(.15 + .85 * (j + r()) / m), y = a + between(r, -2.4, 2.4); g.leaf({ at: b, long: z * between(r, .12, .2) * (near ? 1 : 1.5), kind: r() < .06 ? 'yellow' : 'small', near: near ? 1 : 0, yaw: y, rise: between(r, -.1, .6), droop: between(r, .3, .8), roll: between(r, -.4, .4), fold: .25, tint: toned(r, [1.05, 1.05, .9], 1), open: .5 + .5 * j / m, sway: .9, beat }); }
    for (let k = 0, bunches = near ? 3 : 2; k < bunches; k++) { const c = at(1 - k * .17); for (let j = 0, m = near > 1 ? 12 : near ? 7 : 3; j < m; j++) { const u = unit(between(r, -1, 1), between(r, -.4, 1.2), between(r, -1, 1)), d = z * between(r, .02, .085); flower(g, r, [c[0] + u[0] * d, c[1] + u[1] * d, c[2] + u[2] * d], u, z * between(r, .044, .062) * (near ? 1 : 2.3), near, shade, .55 + .45 * Math.max(0, u[1]), .25); } }
  }
}

export interface Climb extends Grow {
  /** along the edge */ wide: number; /** how far its longest tress hangs under the edge */ drop: number; /** how far it stands out from the wall, .6 if left out */ out?: number; /** how high it stands over the edge, .35 if left out */ crown?: number;
  /** 1.8: leaves so much larger and a third as many, for one that is never seen from nearer than 15 m; with `near` 0 */ coarse?: number;
  /** 0 to 1: how much of it is in flower */ flowers?: number; /** 0 to 1: how much of its length is thin strands and not bush, .35 if left out */ loose?: number; /** the green of its leaves against their picture, else one of the four by its seed */ own?: RGB;
}
/** The climber. The origin is the middle of the edge it hangs over; the wall under the edge is at z = 0. */
export function climber(g: Green, o: Climb): void {
  const r = dice(o.seed * 47 + 11), { wide, drop, near } = o, out = o.out ?? .6, crown = o.crown ?? .35, pink = o.flowers ?? 0, loose = o.loose ?? .35, L = (near ? .1 : .135) * (o.coarse ?? 1), n = Math.max(2, Math.round(wide / .5)), picked = OWN[Math.floor(r() * 4)]!, own = o.own ?? picked, shade = between(r, .85, 1.15), main: Kind = (['pothos', 'small', 'heart', 'ivy'] as const)[Math.floor(r() * 4)]!, side = main === 'ivy' ? 'small' : main;
  const patch = (x: number, y: number): boolean => pink > 0 && Math.sin(x * 2.3 + o.seed) * .5 + Math.sin(y * 3.1 + x * 1.7 + o.seed * 2) * .3 + between(r, -.45, .45) > .85 - pink * 1.7;
  const one = (at: V3, N: V3, open: number, size: number, back: number): void => {
    if (back >= 1 && patch(at[0], at[1])) { flower(g, r, at, N, size * .56, near === 2 ? 1 : 0, shade, open, .6); return; }
    const k = r(), up = Math.max(0, N[1]), kind: Kind = k < .015 ? 'dry' : k < .05 ? 'yellow' : r() < .12 + .3 * up * back ? 'young' : r() < .1 ? 'old' : side;
    const [ta, tb] = along(N), c = between(r, -.95, .95), lift = between(r, .05, .6), turn = facing([0, 1, 2].map((j) => ta[j]! * c + tb[j]! + N[j]! * lift) as unknown as V3, unit(N[0] + between(r, -.4, .4), N[1] + between(r, -.1, .6), N[2] + between(r, -.4, .4)));
    g.leaf({ ...turn, at, long: size * (.62 + r() ** 2 * .95), kind, near: near && back >= 1 ? 1 : 0, droop: between(r, .2, .8), fold: between(r, .1, .35), tint: toned(r, own, back * (.8 + .35 * up)), open, sway: .35 + .5 * open, beat: r(), out: N, round: near ? .35 : .55 });
  };
  for (let i = 0; i < n; i++) {
    const x0 = ((i + between(r, .2, .8)) / n - .5) * wide, edge = Math.sin(((i + .5) / n) * Math.PI), long = drop * (i % 3 === Math.floor(o.seed) % 3 ? between(r, .8, 1) : between(r, .35, .75)) * (.65 + .35 * edge), bush = long * (1 - loose * between(r, .5, 1.3)), rx = Math.max(.3, wide / n * between(r, .75, 1.1)), rz = out * between(r, .55, 1) * (.6 + .4 * edge), high = crown * between(r, .6, 1.15), bend = between(r, -.25, .25) * Math.min(1, long);
    // `t` from behind the edge over its top and down, `a` round its front
    const at = (t: number, a: number, k: number): { p: V3; N: V3 } => { const q = Math.sin(Math.PI * (.2 + .78 * t)) ** .65, y = high * Math.sin(Math.min(1, t / .3) * Math.PI / 2) - Math.max(0, t - .3) / .7 * (bush + high), back = -.35 * Math.max(0, 1 - t / .3), lump = 1 + .16 * Math.sin(t * 17 + a * 3 + i * 2) + .1 * Math.sin(a * 7 + i);
      return { p: [x0 + bend * t * t + Math.sin(a) * rx * q * lump * k, y * (.85 + .15 * k), back + Math.max(.03, Math.cos(a) * rz * q * lump * k)], N: unit(Math.sin(a) * rz * 1.3, t < .3 ? 1.1 - t * 1.5 : .65 - (t - .3) * 1.1, Math.cos(a) * rx * 1.3) }; };
    const area = (bush + high * 2) * (rx + rz) * 1.7, count = Math.round(area / (L * L) * (near ? 2.1 : 2.4));
    for (let j = 0; j < count; j++) { const deep = j % 5 < 2, t = deep ? r() * .82 : r(), { p, N } = at(t, between(r, -1.7, 1.7), deep ? between(r, .5, .78) : between(r, .85, 1.15)); one(p, N, deep ? .4 : .75 + .25 * Math.max(0, N[1]), L * (deep ? 1.5 - t * .5 : 1.1), deep ? .7 : 1.12); }
    // strands that have run on below it
    for (let j = 0, m = 2 + Math.floor(r() * 2.6); j < m; j++) { const from = at(between(r, .72, .95), between(r, -1.2, 1.2), .8).p, len = Math.max(.15, long - bush) * between(r, .35, 1.4), lean = between(r, -.12, .12), wave = r() * 6, line = (t: number): V3 => [from[0] + lean * t + Math.sin(t * 5 + wave) * .03, from[1] - t * len, Math.max(.03, from[2] * (1 - t * .3) + Math.sin(t * 4 + wave) * .02)], beat = r();
      if (near) g.stem([0, .35, .7, 1].map(line), .006, BARK, { sides: 3, sway: .8, beat }); for (let k = 0, all = Math.max(2, Math.round(len / L * 1.7)); k < all; k++) { const t = (k + r() * .6) / all, a = between(r, -1.4, 1.4); one(line(t), unit(Math.sin(a), .25, Math.cos(a)), .85, L * (1.2 - t * .5), 1); } }
  }
}
