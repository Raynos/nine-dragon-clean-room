// The two towers across the wind, on the sides one sees from the street, the ridge and the air: from afar the city paints their windows flat, and here one
// flies past them at arm's length. So a skin of plaster lies before the city's wall, with windows in it that have a frame, a sill and a room behind.
import type { Paint, Shape } from '../../look/parts/shape';
import { wallWith, window } from '../../look/parts/parts';
import { ROOMS } from '../../look/parts/panes';
import { luck } from '../hanging-village/houses';

/** how far the skin's front stands before the city's wall */
export const SKIN = .2;
interface Side { /** its lower left corner, as one sees it who looks at it */ x: number; z: number; /** degrees; 90 looks east */ turn: number; wide: number; from: number; to: number; seed: number; tint: readonly [number, number, number]; scan: Paint['scan'] }
const RAD = Math.PI / 180;
/** a side of one of the city's own boxes: its middle, half as deep as it is that way, and as wide */
const side = (x: number, z: number, turn: number, deep: number, wide: number, from: number, to: number, seed: number, [scan, tint]: readonly [Paint['scan'], Side['tint']]): Side => { const s = Math.sin(turn * RAD), c = Math.cos(turn * RAD), d = deep + SKIN; return { x: x + s * d - c * wide / 2, z: z + c * d + s * wide / 2, turn, wide, from, to, seed, tint, scan }; };
const NORTH_TOWER = [157.072, -184.318] as const, GREY = ['concrete-stained', [1.15, 1, .84]] as const, ROSE = ['plaster-pink', [.95, .8, .68]] as const;
const SIDES: readonly Side[] = [
  side(...NORTH_TOWER, 88.541, 5.1, 26, 388.8, 439.7, 1, GREY), side(...NORTH_TOWER, -1.459, 13, 10.2, 396, 439.7, 2, GREY),
  side(...NORTH_TOWER, 88.541, 5.1, 26, 440.2, 456.8, 6, GREY), side(...NORTH_TOWER, -1.459, 13, 10.2, 440.2, 456.8, 7, GREY),
  // the one behind the kite makers' bays: over their roof it begins, and higher up it steps back
  side(151.8, -153.524, 90, 10.4, 24, 398.9, 415.9, 3, ROSE), side(153.2, -153.524, 90, 8.5, 20, 421.7, 452.9, 4, ROSE), side(153.2, -153.524, 180, 10, 17, 421.7, 452.9, 5, ROSE), side(153.2, -153.524, 0, 10, 17, 421.7, 452.9, 8, ROSE),
  // and the round-cornered ones beyond the street's two ends, as far as the street sees them
  side(149.2, -123.8, 90.2, 9.5, 19, 422.9, 445.8, 9, GREY), side(150.645, -222.188, 81.723, 11.7, 23.4, 392, 404.8, 10, ROSE), side(150.645, -222.188, 81.723, 10.3, 20.6, 405.2, 432.8, 11, ROSE), side(150.645, -222.188, 81.723, 8.8, 17.6, 433.2, 452.8, 12, ROSE),
];
const BAY = 2.6, FLOOR = 3.15, CLOTH = [[.36, .09, .07], [.5, .4, .24], [.12, .2, .24], [.44, .26, .12], [.3, .32, .26]] as const, KINDS = [ROOMS.living, ROOMS.bedroom, ROOMS.kitchen, ROOMS.living, ROOMS.mahjong, ROOMS.bedroom, ROOMS.tailor] as const;

function face(s: Shape, f: Side): void {
  const bays = Math.max(1, Math.round((f.wide - .6) / BAY)), step = (f.wide - .6) / bays, floors = Math.max(1, Math.round((f.to - f.from) / FLOOR)), high = (f.to - f.from) / floors, r = (n: number, k: number): number => luck('side', f.seed * 1000 + n * 7 + k);
  const holes: [number, number, number, number][] = [], plaster: Paint = { scan: f.scan, tint: [...f.tint], wet: .15, grime: .55 }, bare: Paint = { scan: 'concrete-plain', tint: [f.tint[0] * .72, f.tint[1] * .72, f.tint[2] * .74], wet: .3, grime: .6 };
  for (let j = 0; j < floors; j++) for (let i = 0; i < bays; i++) { const n = j * bays + i, wide = 1.25 + r(i, 1) * .5, x = .3 + step * (i + .5) - wide / 2, y = j * high + .95; holes.push([x, y, x + wide, y + 1.42 + r(n, 2) * .12]); }
  wallWith(s, [0, 0, f.wide, f.to - f.from], holes, plaster, .18, bare);
  // a band at every second floor, and the corners
  for (let j = 0; j <= floors; j += 2) s.box([0, j * high - .09, 0], [f.wide, j * high + .09, .07], bare, { skip: 'z' }); for (const x of [.13, f.wide - .13]) s.box([x - .13, 0, 0], [x + .13, f.to - f.from, .09], bare, { skip: 'yYz' });
  holes.forEach(([x0, y0, x1, y1], n) => {
    // (most sleep or are out: a third has light, and no two of them the same)
    const lit = r(n, 3) < .36 ? .28 + r(n, 4) * .5 : 0; window(s, { at: [x0, y0], wide: x1 - x0, tall: y1 - y0, lit, room: KINDS[Math.floor(r(n, 5) * KINDS.length)]!, panes: 2, cool: r(n, 6) < .16, tint: r(n, 7) < .5 ? [.8, .95, .85] : [1.2, .85, .6] });
    // curtains: half drawn, or shut on one side
    const c = r(n, 8); if (c < .5) { const [cr, cg, cb] = CLOTH[Math.floor(r(n, 9) * CLOTH.length)]!, k = lit ? 1.25 : .7, paint: Paint = { scan: 'plain', tint: [cr * k, cg * k, cb * k], grime: .3, glow: lit * .12 }, w = x1 - x0, part = .28 + r(n, 10) * .3, folds = 5; for (const left of c < .2 ? [true, false] : [c < .35]) { const a = left ? x0 + .05 : x1 - .05 - w * part * .8, b = a + w * part * .8; for (let q = 0; q < folds; q++) { const u = a + (b - a) * q / folds, v = a + (b - a) * (q + 1) / folds, d = q % 2 ? -.122 : -.108, e = q % 2 ? -.108 : -.122; s.quad([u, y0 + .06, d], [v, y0 + .06, e], [v, y1 - .06, e], [u, y1 - .06, d], paint); } } }
  });
}
/** The city's balconies there are bare slabs. Each has a railing here, and what its people keep on it: washing, pots, a crate, a chair turned to the evening */
const SLABS: readonly (readonly [x: number, z: number, turn: number, lowest: number, floors: number])[] = [[163.3, -161.92, 90, 400.92, 3], [162.8, -159.92, 90, 421.52, 8], [163.51, -193.56, 88.54, 395.72, 11], [163.51, -193.56, 88.54, 439.92, 4], [159.78, -129.7, 90.18, 422.82, 6], [162.33, -115.41, 90.18, 388.32, 3]];
function balcony(s: Shape, n: number): void {
  const r = (k: number): number => luck('balcony', n * 31 + k), iron: Paint = r(0) < .5 ? { scan: 'metal-green', tint: [.8, .9, .8], wet: .3, grime: .6 } : { scan: 'metal-flaking', tint: [1.1, .6, .45], wet: .3, grime: .5 }, w = 2.44, d = .89;
  for (const y of [.12, 1.02]) { s.box([-w, y - .02, d - .04], [w, y + .02, d], iron); for (const e of [-1, 1]) s.box([e * w - .02, y - .02, -d], [e * w + .02, y + .02, d], iron); } for (let i = 0; i <= 16; i++) s.box([-w + i * w / 8 - .009, .1, d - .03], [-w + i * w / 8 + .009, 1.02, d - .012], iron, { skip: 'yY' });
  s.box([-2.5, -.09, d + .04], [2.5, .085, d + .065], { scan: 'concrete-stained', tint: [.9, .82, .7], wet: .3, grime: .7 });
  if (r(1) < .6) { const y = 1.95; for (const e of [-1, 1]) s.tube([[e * 2, .1, d - .1], [e * 2, y + .1, d - .1]], .02, iron, 5); s.tube([[-2.1, y, d - .1], [2.1, y, d - .1]], .014, iron, 5); for (let i = 0; i < 5; i++) { if (r(i + 10) < .25) continue; const [cr, cg, cb] = CLOTH[Math.floor(r(i + 20) * CLOTH.length)]!, x = -1.75 + i * .76, wide = .5 + r(i + 30) * .16, low = y - .62 - r(i + 40) * .4, p: Paint = { scan: 'plain', tint: [cr * 1.3, cg * 1.3, cb * 1.3], grime: .3 }, z = d - .1, sway = (r(i + 50) - .5) * .1; for (const [a, b] of [[x, x + wide], [x + wide, x]] as const) s.quad([a, low, z + sway], [b, low, z + sway * .5], [b, y, z], [a, y, z], p); } }
  for (let i = 0; i < 3; i++) if (r(i + 60) < .55) { const x = -1.9 + i * .5, h = .2 + r(i + 63) * .12, pot: Paint = { scan: 'plain', tint: [.4, .17, .09], grime: .5 }, leaf: Paint = { scan: 'plain', tint: [.05, .15 + r(i + 66) * .08, .045], wet: .4 }; s.box([x - .13, 0, .42], [x + .13, h, .68], pot, { bevel: .03 }); for (let k = 0; k < 7; k++) { const a = k * .9 + i, l = .2 + r(i * 7 + k + 70) * .18, tip = [x + Math.cos(a) * l, h + .3 + r(k + 90) * .25, .55 + Math.sin(a) * l] as const, q = [x + Math.cos(a + .5) * .1, h + .16, .55 + Math.sin(a + .5) * .1] as const, u = [x + Math.cos(a - .5) * .1, h + .16, .55 + Math.sin(a - .5) * .1] as const; s.quad([x, h, .55], [...q], [...tip], [...u], leaf); s.quad([x, h, .55], [...u], [...tip], [...q], leaf); } }
  if (r(2) < .45) s.box([1.3, 0, -.5], [1.85, .42, -.05], { scan: 'wood-planks', tint: [1.3, 1, .7], grime: .5 }, { bevel: .015 }); if (r(3) < .4) { s.box([.35, .4, 0], [.8, .45, .42], { scan: 'wood-dark', tint: [1.6, 1, .8] }, { bevel: .01 }); s.box([.35, .45, -.03], [.8, .95, .01], { scan: 'wood-dark', tint: [1.6, 1, .8] }, { bevel: .01 }); for (const x of [.38, .77]) for (const z of [.02, .39]) s.box([x - .02, 0, z - .02], [x + .02, .4, z + .02], { scan: 'wood-dark', tint: [1.6, 1, .8] }); }
}
/** all of them; the lower ends of the northern one go down past the net */
export function towerSides(s: Shape): void { for (const f of SIDES) s.at([f.x, f.from, f.z], f.turn, () => face(s, f));
  let n = 0; for (const [x, z, turn, low, floors] of SLABS) for (let i = 0; i < floors; i++, n++) { const y = low + i * 3.8 + .08; /* (the riggers' own two: riggers.ts has their railings) */ if (z === -193.56 && (Math.abs(y - 418.6) < .1 || Math.abs(y - 426.2) < .1)) continue; s.at([x, y, z], turn, () => balcony(s, n)); } }
