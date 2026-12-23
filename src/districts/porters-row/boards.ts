// The Row's boards: whoever carries for a living need not read, so each shows what is sold under it. A board stands out from the house over its awning,
// and its picture is laid on both sides in strokes as thick as a finger. Drawn round the wall: +z goes out over the street.
import type { Paint, Shape, V3 } from '../../look/parts/shape';

type Line = readonly (readonly [number, number])[];
const ring = (x: number, y: number, rx: number, ry: number, from = 0, to = 1, n = 14): Line => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI * 2; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as const; });
/** in a square from -1 to 1, y up */
export const PICTURES: Readonly<Record<'teapot' | 'shoe' | 'bowl' | 'hammer' | 'bed', readonly Line[]>> = {
  teapot: [ring(-.05, -.15, .55, .45), [[-.3, .28], [.2, .28]], ring(-.05, .4, .09, .09, 0, 1, 8), [[.46, -.1], [.72, .1], [.86, .38]], ring(-.62, -.1, .26, .28, .2, .8, 8), [[-.4, -.62], [.3, -.62]]],
  shoe: [[[-.8, .4], [-.78, -.3], [.8, -.3], [.84, -.05], [.4, .08], [.05, .4], [-.2, .3], [-.5, .3], [-.8, .4]], [[-.78, -.48], [.82, -.48]], [[.02, .12], [.22, .24]], [[.16, .02], [.36, .13]]],
  bowl: [ring(0, .02, .8, .72, .5, 1), [[-.86, .04], [.86, .04]], [[-.3, -.74], [.3, -.74]], [[-.1, .16], [.62, .92]], [[.1, .14], [.8, .8]], [[-.5, .22], [-.42, .42], [-.52, .6], [-.44, .8]]],
  hammer: [[[-.62, -.8], [.34, .32]], [[-.02, .66], [.68, .02]], [[.12, .84], [.86, .18]], [[-.02, .66], [.12, .84]], [[.68, .02], [.86, .18]]],
  bed: [ring(.3, .48, .34, .34, .12, .78, 10), [[.37, .72], [.16, .5], [.26, .22]], [[-.84, .1], [-.84, -.74]], [[.84, -.2], [.84, -.74]], [[-.84, -.46], [.84, -.46]], [[-.74, -.26], [-.4, -.22], [-.2, -.34], [.84, -.24]]],
};
const IRON: Paint = { scan: 'metal-flaking', tint: [.6, .56, .52], wet: .6, grime: .8 };
export interface Board { /** m along the road */ s: number; shows: keyof typeof PICTURES; wide: number; high: number; ground: readonly [number, number, number]; line: readonly [number, number, number]; /** its strokes are tubes of light, and it gives some */ neon?: boolean; up: number }
export const BOARDS: readonly Board[] = [
  { s: -59.6, shows: 'bowl', wide: 1.3, high: 1.6, ground: [.42, .045, .03], line: [.78, .66, .42], up: 4 }, { s: -64.8, shows: 'shoe', wide: 1.05, high: 1.6, ground: [.05, .06, .08], line: [1, .1, .24], neon: true, up: 4.1 },
  { s: -71.6, shows: 'hammer', wide: 1.15, high: 2, ground: [.05, .27, .19], line: [.78, .66, .42], up: 3.9 }, { s: -80.4, shows: 'teapot', wide: 1.5, high: 1.9, ground: [.78, .66, .44], line: [.05, .19, .14], up: 4 }, { s: -93.7, shows: 'bed', wide: 1.2, high: 2.2, ground: [.42, .045, .03], line: [.78, .66, .42], up: 4.1 },
];
/** one board: the wall is z = 0, its picture looks along the road to both sides */
export function board(s: Shape, { shows, wide, high, ground, line, neon, up }: Board): void {
  const from = .75, z = from + wide / 2, rim: Paint = { scan: 'wood-dark', tint: [1.2, .8, .6], wet: .3, grime: .7 }, size = Math.min(wide, high) * .42, y = up + high / 2;
  s.box([-.035, up, from], [.035, up + high, from + wide], { scan: 'wood-planks', tint: ground.map((v) => v * 2.4) as unknown as V3, wet: .35, grime: .75 }); for (const h of [up - .02, up + high - .05]) s.box([-.055, h, from - .03], [.055, h + .07, from + wide + .03], rim, { bevel: .008 }); for (const k of [from - .03, from + wide - .03]) s.box([-.055, up, k], [.055, up + high, k + .06], rim, { bevel: .008 });
  for (const h of [up + .15, up + high - .15]) s.tube([[0, h, 0], [0, h, from]], .02, IRON, 5); s.tube([[0, up + high + .5, 0], [0, up + high, from + wide * .8]], .012, IRON, 4);
  const paint: Paint = neon ? { scan: 'plain', tint: line, glow: .95 } : { scan: 'plain', tint: line, grime: .5 };
  for (const k of [-1, 1]) for (const l of PICTURES[shows]) s.tube(l.map(([a, b]): V3 => [k * (neon ? .075 : .037), y + b * size, z + a * size]), neon ? .014 : .024, paint, 5, true);
  // (a tin lamp on the arm shows those that don't burn, from the side one comes from)
  if (!neon) { s.tube([[0, up + high + .1, z], [.5, up + high + .28, z]], .014, IRON, 4); s.tube([[.5, up + high + .3, z], [.46, up + high + .16, z]], .07, IRON, 8, true); s.lamp({ at: [.75, up + high * .75, z], colour: [1, .8, .54], power: 9, reach: 3.2, kind: 'lamp' }); }
  if (neon) s.lamp({ at: [0, up - .25, z], colour: [1, .3, .42], power: 20, reach: 5, kind: 'lamp' });
}
