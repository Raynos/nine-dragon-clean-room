// The racks of Coffin Row: where the city has a plain box of 2.6 by 2.5 by 2.5 m on a road, six homes the size of a bed stand in a timber frame, two side by side and three high.
// This file says which home is of what kind, who is in and who is out; it draws the frames. The homes themselves come out of the art catalogue (things.ts).
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';

/** x and z of its middle, its foot, its width and height, and the turn of its front (degrees, +z looks out over the gorge) */
export interface Rack { x: number; y: number; z: number; wide: number; high: number; turn: number; /** 0 stands on a road, 1 on another rack, 2 on top of that */ up: number; id: number }
const rack = (up: number, first: number) => ([x, y, z, wide, high, yaw]: readonly [number, number, number, number, number, number], i: number): Rack => ({ x, y, z, wide, high, turn: yaw + 180, up, id: first + i });
/** (the two of the lower road at z -93 and -90 are the way up through the homes: climb.ts) */
export const RACKS: readonly Rack[] = [
  ...([[-85.92, 150, -119.94, 2.64, 2.54, -90.2], [-86, 150, -116.84, 2.63, 2.66, -90.4], [-86.02, 150, -113.99, 2.63, 2.64, -90.4], [-86.16, 150, -110.9, 2.63, 2.73, -90.7], [-86.19, 150, -108.05, 2.63, 2.7, -90.7], [-86.41, 150, -104.96, 2.63, 2.85, -91],
    [-86.46, 150, -102.11, 2.63, 2.54, -91], [-86.76, 150, -99.03, 2.63, 2.72, -91.3], [-86.83, 150, -96.18, 2.63, 2.63, -91.3], [-87.89, 150, -87.23, 2.57, 2.71, -92.8], [-89.05, 150, -81.46, 2.56, 2.44, -94.2], [-90.79, 150, -75.79, 2.54, 2.44, -95.7],
    [-93.07, 150, -70.25, 2.52, 2.44, -97.2], [-95.92, 150, -64.89, 2.5, 2.44, -98.7], [-102.63, 150, -54.23, 2.61, 2.44, -99.8]] as const).map(rack(0, 0)),
  ...([[-86.44, 158.54, -119.94, 2.63, 2.61, -90.2], [-86.51, 158.54, -116.84, 2.63, 2.73, -90.4], [-86.53, 158.54, -113.99, 2.63, 2.53, -90.4], [-86.7, 158.99, -110.9, 2.63, 2.72, -90.7], [-86.73, 158.99, -108.05, 2.63, 2.65, -90.7], [-86.92, 158.54, -104.97, 2.63, 2.73, -91],
    [-86.97, 158.54, -102.12, 2.63, 2.55, -91], [-87.27, 158.54, -99.03, 2.63, 2.47, -91.3], [-87.34, 158.54, -96.19, 2.63, 2.79, -91.3], [-87.72, 158.54, -93.11, 2.61, 2.8, -91.7], [-87.81, 158.54, -90.28, 2.61, 2.5, -91.7], [-88.4, 158.54, -87.25, 2.56, 2.47, -92.8],
    [-89.56, 158.54, -81.5, 2.55, 2.55, -94.2], [-91.28, 158.09, -75.83, 2.53, 2.77, -95.7], [-93.55, 158.09, -70.31, 2.51, 2.67, -97.2], [-96.4, 158.09, -64.96, 2.49, 2.68, -98.7], [-103.11, 158.09, -54.32, 2.61, 2.81, -99.8]] as const).map(rack(0, 40)),
  ...([[-86.37, 161.27, -116.81, 2.63, 2.65, -90.4], [-86.5, 161.07, -113.92, 2.63, 2.5, -90.4], [-86.71, 161.71, -110.89, 2.63, 2.74, -90.7], [-86.8, 161.64, -107.97, 2.63, 2.57, -90.7], [-86.99, 161.27, -104.89, 2.63, 2.81, -91], [-87.06, 161.09, -102.2, 2.63, 2.49, -91],
    [-87.4, 161.01, -99.06, 2.63, 2.69, -91.3], [-87.38, 161.33, -96.22, 2.63, 2.64, -91.3], [-87.84, 161.34, -93.05, 2.61, 2.82, -91.7], [-87.85, 161.04, -90.17, 2.61, 2.64, -91.7], [-88.37, 161.01, -87.19, 2.56, 2.56, -92.8], [-89.46, 161.09, -81.4, 2.55, 2.67, -94.2],
    [-91.23, 160.86, -75.93, 2.53, 2.81, -95.7], [-93.44, 160.76, -70.24, 2.51, 2.79, -97.2], [-96.28, 160.77, -64.82, 2.49, 2.66, -98.7]] as const).map(rack(1, 80)),
  ...([[-91.33, 163.67, -75.83, 2.53, 2.7, -95.7]] as const).map(rack(2, 120)),
];

export type Kind = 'open' | 'open-b' | 'half' | 'drawn' | 'indigo' | 'mesh' | 'shut';
export interface Cell { rack: Rack; /** 0 left, 1 right as one looks at it */ side: 0 | 1; /** 0 at the foot */ row: number; /** the middle of its foot in the rack's own frame */ at: V3; kind: Kind; paint: 'own' | 'ochre' | 'blue' | 'grey'; lit: boolean; seed: number; /** a curtain of their own, which they brought: its colour, and from where to where it is drawn (m, from the middle) */ cloth: { tint: readonly [number, number, number]; from: number; to: number } | null }
export const HOME = { wide: 1.25, high: .85, deep: 2.2, /** the front of a home before the rack's middle */ front: 1.2 } as const;
const KINDS: readonly (readonly [number, Kind])[] = [[.2, 'open'], [.38, 'open-b'], [.54, 'half'], [.7, 'drawn'], [.83, 'indigo'], [.92, 'mesh'], [1, 'shut']];
const CLOTHS = [[.17, .028, .022], [.022, .04, .085], [.03, .09, .07], [.17, .105, .03], [.075, .03, .05], [.055, .08, .11], [.2, .165, .115]] as const;
const clothOf = (seed: number, kind: Kind): Cell['cloth'] => {
  const shutIn = kind === 'drawn' || kind === 'indigo' || kind === 'half'; if (kind === 'mesh' || kind === 'shut' || hash2(seed, 71) > (shutIn ? .6 : .4)) return null;
  const wide = kind === 'drawn' || kind === 'indigo' ? .8 + .34 * hash2(seed, 73) : .24 + .34 * hash2(seed, 73), left = hash2(seed, 75) < .5, edge = HOME.wide / 2 - .04; return { tint: CLOTHS[Math.floor(hash2(seed, 77) * CLOTHS.length)]!, from: left ? -edge : edge - wide, to: left ? -edge + wide : edge };
};
export const cells = (r: Rack): Cell[] => Array.from({ length: 6 }, (_, i): Cell => {
  const seed = r.id * 6 + i, side = (i % 2) as 0 | 1, row = i >> 1, n = hash2(seed, 31), p = hash2(seed >> 1, 37), kind = KINDS.find(([to]) => n < to)![1];
  return { rack: r, side, row, at: [(side ? 1 : -1) * HOME.wide / 2, row * HOME.high + .03, HOME.front - HOME.deep / 2], kind, paint: p < .45 ? 'own' : p < .65 ? 'ochre' : p < .83 ? 'blue' : 'grey', lit: kind !== 'shut' && hash2(seed, 41) < .5, seed, cloth: clothOf(seed, kind) };
});

const POST: Paint = { scan: 'wood-dark', tint: [2, 1.55, 1.15], wet: .15, grime: .4 }, TIN: Paint = { scan: 'roof-tin', tint: [1.1, .78, .6], wet: .5, grime: .45 }, GREY_TIN: Paint = { scan: 'metal-sheet', tint: [.85, .95, .95], wet: .5, grime: .5 };
const plain = (tint: readonly [number, number, number]): Paint => ({ scan: 'plain', tint, wet: 0, grime: .4 });
const BUNDLES = [[.5, .18, .14], [.2, .3, .44], [.62, .5, .26], [.3, .4, .3], [.55, .5, .44]] as const;
/** what the people in it have hung up themselves: curtains in the colours they had, and a towel over the ladder */
export function hung(s: Shape, r: Rack): void {
  for (const c of cells(r)) if (c.cloth) {
    const { tint, from, to } = c.cloth, wide = to - from, folds = Math.max(3, Math.round(wide / .1)), n = folds * 4, long = .68 + .07 * hash2(c.seed, 79), y = c.at[1] + .8, k = .75 + .5 * hash2(c.seed, 89), by: Paint = { scan: 'plain', tint: [tint[0] * k, tint[1] * k, tint[2] * k], wet: 0, grime: .75 }, hem: Paint = { ...by, tint: [tint[0] * k * .55, tint[1] * k * .55, tint[2] * k * .55] };
    // (narrow at the rod, wider and uneven at the foot, as cloth hangs that somebody pushes aside twice a day)
    const at = (i: number, v: number): V3 => { const u = i / n, a = u * folds * Math.PI * 2 + c.seed; return [c.at[0] + from + wide * (u + .012 * v * Math.sin(a * .5 + c.seed)), y - v * (long + .012 * Math.sin(a * .7)), HOME.front + .03 + Math.sin(a) * (.012 + .02 * v)]; };
    s.tube([[c.at[0] - HOME.wide / 2 + .02, y + .01, HOME.front + .03], [c.at[0] + HOME.wide / 2 - .02, y + .01, HOME.front + .03]], .006, POST, 4);
    for (let i = 0; i < n; i++) for (const [v, w, paint] of r.up ? [[0, 1, by] as const] : [[0, .92, by] as const, [.92, 1, hem] as const]) { const a = at(i, w), d = at(i + 1, w), t = at(i + 1, v), q = at(i, v); s.quad(a, d, t, q, paint); s.quad(d, a, q, t, hem); }
  }
  if (r.up || hash2(r.id, 81) > .6) return; const x = hash2(r.id, 66) < .5 ? -.02 : .62, tint = CLOTHS[Math.floor(hash2(r.id, 83) * CLOTHS.length)]!, y = .95 + .5 * hash2(r.id, 85), z = HOME.front + .17, pale = plain([tint[0] * .5 + .13, tint[1] * .5 + .125, tint[2] * .5 + .11]);
  s.box([x - .15, y - .42, z], [x + .15, y, z + .018], pale, { bevel: .006 }); s.box([x - .152, y - .36, z - .002], [x + .152, y - .31, z + .021], plain(tint));
}
/** The frame of one rack, in its own frame: four posts, a rail under each row, boards behind, a tin lid with what does not fit into a bed. `top`: nothing stands on it */
export function frame(s: Shape, r: Rack, top: boolean): void {
  const w = r.wide / 2, H = Math.min(r.high, 3 * HOME.high + .06), Z = 1.25, tin = hash2(r.id, 3) < .6 ? TIN : GREY_TIN;
  for (const x of [-w, w - .06]) { s.box([x, 0, Z - .07], [x + .06, H + .02, Z], POST, { bevel: .008 }); s.box([x, 0, -Z], [x + .06, H, -Z + .06], POST); for (let y = 0; y < 3; y++) s.quad(...(x < 0 ? [[x + .02, y * .85 + .03, -Z], [x + .02, y * .85 + .03, Z - .05], [x + .02, y * .85 + .86, Z - .05], [x + .02, y * .85 + .86, -Z]] : [[x + .04, y * .85 + .03, Z - .05], [x + .04, y * .85 + .03, -Z], [x + .04, y * .85 + .86, -Z], [x + .04, y * .85 + .86, Z - .05]]) as [V3, V3, V3, V3], { scan: 'wood-planks', tint: [1.6, 1.28, 1], wet: .15, grime: .35 }, { u0: r.id + y * .4 }); }
  s.box([-.02, 0, Z - .045], [.02, H, Z - .005], POST); for (const y of [0, .85, 1.7]) s.box([-w + .06, y - .01, Z - .05], [w - .06, y + .035, Z - .01], POST);
  if (!top) return;
  // the lid slopes to the gorge and stands over the front by a hand
  const y0 = H + .02, y1 = H + .22, a: V3 = [-w - .05, y1, -Z], b: V3 = [w + .05, y1, -Z], c: V3 = [w + .05, y0, Z + .3], d: V3 = [-w - .05, y0, Z + .3], under = -.03, low = (p: V3): V3 => [p[0], p[1] + under, p[2]];
  s.quad(d, c, b, a, tin); s.quad(low(a), low(b), low(c), low(d), GREY_TIN); s.quad(low(d), low(c), c, d, tin); s.quad(low(c), low(b), b, c, tin); s.quad(low(a), low(d), d, a, tin);
  for (let i = 0; i < 3; i++) { const n = hash2(r.id, 50 + i); if (n < .35) continue; const x = -w + .15 + i * .8, k = .35 + .3 * hash2(r.id, 60 + i), h = .2 + .22 * hash2(r.id, 70 + i), z = -.7 + .7 * hash2(r.id, 80 + i); s.box([x, H + .1, z], [x + k, H + .16 + h, z + .5], plain(BUNDLES[Math.floor(n * 97) % 5]!), { bevel: .07 }); }
}
