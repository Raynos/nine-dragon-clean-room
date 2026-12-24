// What grows and what is built in the dam gardens: the earth, beds of boards with cabbages, leeks, beans on their poles, melons and chillies, the fences of the hens' runs, the tin roof over the
// card tables with a lamp over each, the pine over the water, and bamboo where the gardens end.
import { Green, type Kind } from '../../look/green/green';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { between, type Dice } from '../../look/things/make';
import { bamboo, blades, cloudPine } from '../cloud-gardens/plants';
import type { Piece } from '../quarter';
import { BEDS, EARTH, FENCE, fences, GRASS, PINE, ROOF, TABLES, type Bed } from './plan';
import { EAST, SOUTH, TERRACE, Y } from './where';

export const TURF: Paint = { scan: 'plaster-mossy', tint: [.5, .72, .26], wet: .3, grime: .8 };
type RGB = readonly [number, number, number];
const SOIL: Paint = { scan: 'rock-dark', tint: [1.25, .82, .52], wet: .35, grime: .5 }, DUG: Paint = { scan: 'rock-dark', tint: [.72, .44, .27], wet: .5, grime: .3 };
const BOARD: Paint = { scan: 'wood-planks', tint: [1.7, 1.35, 1], wet: .3, grime: .7 }, OLD: Paint = { scan: 'wood-dark', tint: [1.5, 1.15, .85], wet: .3, grime: .7 }, CANE: Paint = { scan: 'plain', tint: [.42, .33, .13], wet: .2, grime: .3 }, TIN: Paint = { scan: 'roof-tin', tint: [1.3, .72, .5], wet: .4, grime: .8 }, STEEL: Paint = { scan: 'metal-flaking', tint: [.7, .9, .8], wet: .4, grime: .7 };

/** level ground between two lines, in pieces of some 3 m, its picture as large as in the world */
export function sheet(s: Shape, pieces: readonly Piece[], paint: Paint, y: number): void {
  for (const [west, east, z0, z1] of pieces) { const n = Math.max(1, Math.ceil((z1 - z0) / 3)); for (let i = 0; i < n; i++) {
    const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, e = (b - a) * 1e-3, wide = Math.max(1, Math.round((east(a + e) - west(a + e)) / 4)), x = (z: number, k: number): number => west(z) + (east(z) - west(z)) * k / wide;
    for (let k = 0; k < wide; k++) { const q: V3[] = [[x(b - e, k), y, b], [x(b - e, k + 1), y, b], [x(a + e, k + 1), y, a], [x(a + e, k), y, a]]; s.quad(q[0]!, q[1]!, q[2]!, q[3]!, paint, { normal: [0, 1, 0], uv: q.map((p) => [p[0], p[2]] as const) }); }
  } }
}

const leaf = (g: Green, r: Dice, at: V3, long: number, kind: Kind, yaw: number, rise: number, droop: number, tint: RGB, more: { wide?: number; fold?: number; open?: number; sway?: number } = {}): void => { const m = between(r, .8, 1.2); g.leaf({ at, long, kind, near: 0, yaw, rise, droop, roll: between(r, -.2, .2), fold: more.fold ?? .25, wide: more.wide ?? 1, tint: [tint[0] * m, tint[1] * m, tint[2] * m], open: more.open ?? .8, sway: more.sway ?? .25, beat: r(), out: [0, 1, 0], round: .35 }); };
/** a round fruit */ function ball(s: Shape, [x, y, z]: V3, r: number, tint: RGB): void { const p: Paint = { scan: 'plain', tint, wet: .5, grime: .1 }; for (const k of [0, 1, 2]) { const h = r * (.55 + (k === 1 ? .45 : 0)), w = r * (k === 1 ? .72 : 1); s.at([x, y, z], k * 45, () => s.box([-w, r - h, -w], [w, r + h, w], p, { bevel: r * .42 })); } }
/** what grows in one bed, its rows along the bed. `t` along from -.5 to .5, `u` across */
function crops(g: Green, s: Shape, r: Dice, { long, deep, crop }: Bed): void {
  const rows = (nx: number, nz: number, plant: (x: number, z: number) => void): void => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (r() > .06) plant((i + .5) / nx * (long - .2) - (long - .2) / 2 + between(r, -.04, .04), (j + .5) / nz * (deep - .16) - (deep - .16) / 2 + between(r, -.04, .04)); }, y = .27;
  if (crop === 'cabbage') rows(Math.round(long / .46), 3, (x, z) => { const k = between(r, .8, 1.15), a = r() * 6; for (let i = 0; i < 11; i++) { const h = i / 11; leaf(g, r, [x, y + h * .07 * k, z], (.27 - h * .13) * k, 'heart', a + i * 2.4, .15 + h * 1.25, .5 - h * .9, [.72 + h * .5, 1.1 + h * .55, .62 + h * .1], { wide: 1.35, open: .55 + .45 * h, sway: .08 }); } });
  else if (crop === 'leek') rows(Math.round(long / .19), 4, (x, z) => { const a = r() * 6; for (let i = 0; i < 5; i++) leaf(g, r, [x, y - .02, z], between(r, .3, .5), 'long', a + i * 1.26, between(r, 1.1, 1.45), between(r, .3, 1.1), [.55, .95, .5], { wide: .7, sway: .5 }); });
  else if (crop === 'chilli') rows(Math.round(long / .42), 3, (x, z) => { const h = between(r, .36, .52); g.stem([[x, y - .03, z], [x, y + h * .7, z]], .012, [.2, .28, .09], { sides: 3, sway: .2 }); for (let i = 0; i < 16; i++) { const t = (i + 1) / 16, a = i * 2.4; leaf(g, r, [x + Math.cos(a) * .1 * t, y + h * (.3 + .7 * t), z + Math.sin(a) * .1 * t], between(r, .11, .17), 'small', a, between(r, -.1, .6), .6, [.75, 1.15, .45]); }
    for (let i = 0; i < 5; i++) { const a = r() * 6.28, q = between(r, .08, .16); leaf(g, r, [x + Math.cos(a) * q, y + h * between(r, .45, .9), z + Math.sin(a) * q], .1, 'bract', a, -1.2, .2, [2.4, .3, .12], { wide: .35, open: 1 }); } });
  else if (crop === 'beans') { for (const z of [-.32, .32]) for (let x = -long / 2 + .25; x < long / 2; x += .5) { const top: V3 = [x, 1.95, z * .12]; s.tube([[x, .1, z], top], .013, CANE, 4); for (let i = 0; i < 17; i++) { const t = (i + r()) / 17, a = r() * 6.28; leaf(g, r, [x + Math.cos(a) * .05, .3 + 1.55 * t, z * (1 - .88 * t) + Math.sin(a) * .05], between(r, .13, .2), i % 5 ? 'heart' : 'young', a, between(r, -.2, .5), .7, [.8, 1.15, .45], { sway: .4 }); } for (let i = 0; i < 3; i++) { const t = between(r, .4, .95), a = r() * 6.28; leaf(g, r, [x + Math.cos(a) * .07, .3 + 1.55 * t, z * (1 - .88 * t)], .2, 'long', a, -1.45, 0, [.6, 1.25, .35], { wide: .5 }); } } s.tube([[-long / 2 + .1, 1.93, 0], [long / 2 - .1, 1.93, 0]], .015, CANE, 4); }
  else if (crop === 'melon') { rows(Math.round(long / .3), 4, (x, z) => { for (let i = 0; i < 3; i++) leaf(g, r, [x + between(r, -.1, .1), y + between(r, 0, .1), z + between(r, -.1, .1)], between(r, .2, .3), 'pothos', r() * 6.28, between(r, .3, .8), .7, [.75, 1.05, .5], { wide: 1.3 }); }); for (let i = 0; i < 5; i++) ball(s, [between(r, -.42, .42) * long, y, between(r, -.36, .36)], between(r, .1, .15), i % 2 ? [.5, .4, .08] : [.13, .26, .07]); }
  else rows(Math.round(long / .5), 3, (x, z) => { for (let i = 0; i < 3; i++) leaf(g, r, [x, y - .02, z], .09, 'young', i * 2.1 + r(), .7, .4, [1, 1.3, .6]); });
}
function bed(s: Shape, g: Green, b: Bed, i: number): void {
  const r = dice(i * 97 + 11), lx = b.long / 2, lz = b.deep / 2, wood = i % 3 ? BOARD : OLD;
  s.at([b.x, Y, b.z], between(r, -.8, .8), () => { s.box([-lx, 0, -lz], [lx, .3, -lz + .04], wood, { bevel: .008 }); s.box([-lx, 0, lz - .04], [lx, .3, lz], wood, { bevel: .008 }); for (const e of [-1, 1]) s.box([e * lx - .02, 0, -lz], [e * lx + .02, .28, lz], wood, { bevel: .008 }); for (const e of [-1, 1]) for (const f of [-1, 1]) s.box([e * (lx - .06) - .035, 0, f * (lz - .06) - .035], [e * (lx - .06) + .035, .36, f * (lz - .06) + .035], OLD);
    s.quad([-lx, .25, lz], [lx, .25, lz], [lx, .25, -lz], [-lx, .25, -lz], DUG, { normal: [0, 1, 0], uv: [[-lx, lz], [lx, lz], [lx, -lz], [-lx, -lz]] }); g.at([b.x, Y, b.z], 0, () => crops(g, s, r, b)); });
}
/** pickets of split cane on two rails, and at the gate two posts and a crossbar he walks under */
function fence(s: Shape, r: Dice): void {
  for (const [ax, az, bx, bz] of fences) { const long = Math.hypot(bx - ax, bz - az), n = Math.round(long / .15), turn = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI; s.at([ax, Y, az], turn, () => { for (const y of [.25, .72]) s.tube([[0, y, 0], [long, y, 0]], .018, CANE, 5); for (let i = 0; i <= n; i++) { const x = i / n * long, h = FENCE + between(r, -.1, .07); s.box([x - .02, 0, .012], [x + .02, h, .024], i % 7 ? CANE : OLD, { skip: 'y' }); } for (const x of [0, long]) s.box([x - .04, 0, -.04], [x + .04, FENCE + .16, .04], OLD, { skip: 'y', bevel: .01 }); }); }
}
/** the roof over the card tables: four posts, beams, tin in strips a little askew, and over each table a lamp with a shade */
function shelter(s: Shape, r: Dice): void {
  const { x, z, hx, hz, high } = ROOF; s.at([x, Y, z], 0, () => {
    for (const i of [-1, 1]) { for (const j of [-1, 1]) { s.box([i * (hx - .25) - .055, 0, j * (hz - .25) - .055], [i * (hx - .25) + .055, high, j * (hz - .25) + .055], STEEL, { skip: 'yY', bevel: .01 }); s.tube([[i * (hx - .25), high - .55, j * (hz - .25)], [i * (hx - .8), high - .03, j * (hz - .25)]], .022, STEEL, 5); } s.box([-hx, high - .09, i * (hz - .25) - .045], [hx, high, i * (hz - .25) + .045], OLD); }
    const n = 8; for (let k = 0; k < n; k++) { const a = -hx - .1 + k * (2 * hx + .2) / n, up = high + .02 + (k % 2) * .025; s.at([a, up, 0], between(r, -.7, .7), () => s.box([0, 0, -hz - .15], [(2 * hx + .2) / n + .06, .03, hz + .15], k % 3 === 1 ? { ...TIN, tint: [.8, 1, .95] } : TIN)); }
  });
  for (const [tx, tz] of TABLES) { s.tube([[tx, Y + high, tz], [tx, Y + 2.02, tz]], .008, OLD, 4); s.box([tx - .2, Y + 1.98, tz - .2], [tx + .2, Y + 2.03, tz + .2], STEEL, { bevel: .02 }); s.box([tx - .05, Y + 1.88, tz - .05], [tx + .05, Y + 1.98, tz + .05], { scan: 'plain', tint: [1, .74, .42], glow: .5 }); s.lamp({ at: [tx, Y + 1.84, tz], colour: [1, .7, .38], power: 30, reach: 8, kind: 'lamp' }); }
}
/** the ground between the slabs, in the wet floor's own shape */ export function earth(wet: Shape): void { sheet(wet, EARTH, SOIL, Y); sheet(wet, GRASS, TURF, Y); }
/** the sides of the outside stair in the east: a slim beam and a rail of steel */
function stairs(s: Shape): void {
  for (const [ax, y, az, bx, up, bz] of [[122.88, 249.9, -238.83, 122, 253.23, -234.05], [121.75, 249.9, -239.04, 120.87, 253.23, -234.26], [122.1, 253.23, -234.04, 122.98, 256.57, -238.81], [123.23, 253.23, -233.83, 124.11, 256.57, -238.6]] as const) {
    s.tube([[ax, y, az], [bx, up, bz]], .045, STEEL, 6); s.tube([[ax, y + 1.05, az], [bx, up + 1.05, bz]], .018, STEEL, 5); for (const k of [.02, .34, .66, .98]) { const x = ax + (bx - ax) * k, h = y + (up - y) * k, z = az + (bz - az) * k; s.tube([[x, h, z], [x, h + 1.05, z]], .014, STEEL, 4); }
  }
}
export function grow(s: Shape, g: Green): void {
  stairs(s); fence(s, dice(77)); shelter(s, dice(78)); BEDS.forEach((b, i) => { bed(s, g, b, i); }); cloudPine(g, s, 4, PINE, Y, 7.4, 190, .7);
  for (const [i, [west, east, z0, z1]] of GRASS.entries()) blades(g, 40 + i, { x0: west((z0 + z1) / 2) + .3, x1: east(z0), z0, z1 }, Y + .005);
  /* (not before the outside stair there, from whose landing one sees the whole of it) */ bamboo(g, 21, { x0: EAST + .2, x1: EAST + 1, z0: TERRACE - 7, z1: TERRACE - .5 }, Y, 6.2, 26); bamboo(g, 23, { x0: EAST + .2, x1: EAST + 1, z0: -230.4, z1: -226 }, Y, 5.4, 16); bamboo(g, 22, { x0: 95.4, x1: 108.2, z0: SOUTH - .2, z1: SOUTH + .5 }, Y, 4.6, 44);
}
