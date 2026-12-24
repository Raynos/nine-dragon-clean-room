// What only the coffin makers' street has: the hall in the rock with its gate, the steps up from the stair in the rock, arches with lanterns over the way, the timbers that hold the street over the
// gorge, and a lookout on posts at the edge, where they used to lift the timber in. It is climbed by the iron at its edge (hooks.ts).
import type { Solid } from '../../core/place';
import { MOURNING } from '../../look/catalogue/mourning';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { GOLD, KERB, RED, STONE, WARM, post } from '../quarter';
import { drop } from '../station-road/drop';
import { ARCHES, HALL, MADE, MOUTH, NORTH, REST, SQUARE, Y, face, rim } from './where';

export const LOG: Paint = { scan: 'wood-dark', tint: [1.7, 1.3, .98], wet: .3, grime: .5 }, BOARD: Paint = { scan: 'wood-planks', tint: [1.35, 1.05, .8], wet: .2, grime: .55 }, IRON: Paint = { scan: 'metal-flaking', tint: [.6, .55, .5], wet: .5, grime: .6 }, GLOW: Paint = { scan: 'plain', tint: [1, .72, .45], glow: .8, wet: 0, grime: 0 };
/** the lookout: its middle, half its width, its floor */ export const LOOKOUT = { x: -86.15, z: -161.4, half: 1.15, y: Y + 4.3 } as const;
const { x: LX, z: LZ, half: H, y: TOP } = LOOKOUT;
/** its railing on three sides: he comes up on the fourth, from the square */
export const crow = drop([[LX - H, LZ - H, LX + H, LZ - H], [LX + H, LZ - H, LX + H, LZ + H], [LX + H, LZ + H, LX - H, LZ + H]], [], [], TOP);

function lookout({ walls: s }: Block): void {
  for (const u of [-1, 1]) for (const v of [-1, 1]) { s.at([LX + u * (H - .12), Y, LZ + v * (H - .12)], 0, () => { s.box([-.1, 0, -.1], [.1, TOP - Y - .1, .1], LOG, { bevel: .02, shift: u + v }); s.box([-.2, 0, -.2], [.2, .22, .2], KERB, { skip: 'y', bevel: .02 }); }); }
  for (const v of [-1, 1]) { s.tube([[LX - H + .15, Y + .3, LZ + v * (H - .12)], [LX + H - .15, TOP - .3, LZ + v * (H - .12)]], .05, LOG, 6); s.box([LX - H - .2, TOP - .32, LZ + v * (H - .12) - .09], [LX + H + .2, TOP - .1, LZ + v * (H - .12) + .09], LOG, { bevel: .02 }); }
  for (let i = 0; i < 9; i++) s.box([LX - H - .06, TOP - .1, LZ - H + i * 2 * H / 9 + .008], [LX + H, TOP, LZ - H + (i + 1) * 2 * H / 9 - .008], BOARD, { shift: i * .7 }); crow.kerb(s);
  // the arm that lifted the timber in, with its hook, and a lamp under the floor
  s.box([LX + H - .1, TOP - .1, LZ - .08], [LX + H + .06, TOP + 2.5, LZ + .08], LOG, { bevel: .02 }); s.tube([[LX + H, TOP + 2.4, LZ], [LX + H + 1.5, TOP + 2.75, LZ]], .06, LOG, 7, true); s.tube([[LX + H + 1.4, TOP + 2.7, LZ], [LX + H + 1.4, TOP + 1.2, LZ]], .012, IRON, 4);
  bulb({ walls: s } as Block, LX, TOP - .35, LZ, 26, 8);
}
export function bulb({ walls: s }: Pick<Block, 'walls'>, x: number, y: number, z: number, power: number, reach: number): void { s.tube([[x, y + .18, z], [x, y, z]], .008, IRON, 4); s.tube([[x, y + .03, z], [x, y - .05, z]], .11, IRON, 10); s.box([x - .04, y - .13, z - .04], [x + .04, y - .05, z + .04], GLOW, { bevel: .03 }); s.lamp({ at: [x, y - .3, z], colour: WARM, power, reach, kind: 'lamp' }); }

/** The hall: boards on its walls and under its ceiling, three lamps over the benches, and the gate with the makers' board */
function makers(b: Block): void {
  const { x0, x1, z0, z1, ceiling, gate: [g0, g1] } = HALL, s = b.walls;
  for (let i = 0; i < 16; i++) { const z = z0 + (z1 - z0) * i / 16, e = z0 + (z1 - z0) * (i + 1) / 16; s.box([x0 - .06, Y, z + .006], [x0, ceiling, e - .006], i % 5 === 2 ? LOG : BOARD, { shift: i * .41 }); }
  for (let i = 0; i < 9; i++) { const x = x0 + (x1 - x0) * i / 9, e = x0 + (x1 - x0) * (i + 1) / 9; for (const [a, c] of [[z0 - .06, z0], [z1, z1 + .06]] as const) s.box([x + .006, Y, a], [e - .006, ceiling, c], i % 4 === 1 ? LOG : BOARD, { shift: i * .37 + a }); }
  s.box([x0, ceiling, z0], [x1, ceiling + .04, z1], BOARD, { skip: 'Y' }); for (const z of [-163.4, -160.6, -157.6, -154.8]) s.box([x0, ceiling - .24, z - .1], [x1, ceiling, z + .1], LOG, { bevel: .015 });
  for (const [x, z] of [[-95.6, -156.2], [-95.8, -162.2], [-97, -159.1]] as const) bulb(b, x, ceiling - 1.05, z, 30, 9);
  // the gate: two posts on stone feet, a beam, the board, a lamp over each post, and homes above
  const f = SQUARE.x, high = Y + 2.95; for (const z of [g0, g1]) { s.box([f - .5, Y + .4, z - .17], [f + .16, high, z + .17], RED, { skip: 'yY', bevel: .02 }); s.box([f - .56, Y, z - .26], [f + .26, Y + .4, z + .26], KERB, { skip: 'y', bevel: .03 }); s.lamp({ at: [f + .7, high - .4, z], colour: WARM, power: 24, reach: 8, kind: 'lamp' }); }
  s.box([f - .5, high, g0 - .55], [f + .2, high + .42, g1 + .55], RED, { bevel: .03 }); s.box([f + .2, high + .1, g0 + .3], [f + .23, high + .32, g1 - .3], GOLD, {});
  b.draw('board', [f + .24, high + .5, (g0 + g1) / 2], 90, { seed: 77, wide: 3.4, high: .95, sign: 'coffins', open: true }); lanterns(s, [f + .5, high - .1, g1], [f + .5, high - .1, g0], { seed: 31, count: 4 });
  facade(b, { left: [f, g1 + .55], right: [f, g0 - .55], from: high + 1.5, top: 214.2, seed: 1873, reach: .8 }); s.box([f - .3, high + .42, g0 - .55], [f, high + 1.55, g1 + .55], STONE, {});
}
/** Where the stair in the rock comes out: a frame of timbers, the rock over it plastered, steps up to the paving, a rail on both sides and a lamp */
function mouth(b: Block): void {
  const s = b.walls, { y, z, half, x1, steps } = MOUTH, f = -92.2, high = y + 2.4, n = (x1 - f - .5) / steps;
  for (const q of [-1, 1]) { s.box([f - .55, y - .1, z + q * (half + .12) - .16], [f + .14, high, z + q * (half + .12) + .16], LOG, { bevel: .02, shift: q }); const e = z + q * (half + .05); s.box([f + .14, y - .4, e - .06], [x1, Y + .02, e + .06], KERB, {}); s.box([f + .3, Y + .9, e - .04], [x1, Y + .98, e + .04], LOG, { bevel: .015 }); for (const x of [f + .4, x1 - .06]) s.box([x - .05, Y, e - .05], [x + .05, Y + .9, e + .05], LOG, {}); }
  s.box([f - .55, high, z - half - .5], [f + .3, high + .3, z + half + .5], LOG, { bevel: .025 }); s.box([f - .5, high + .3, z - half - .5], [f - .04, 213.4, z + half + .5], STONE, {});
  for (let i = 0; i < steps; i++) s.box([f + .5 + i * n, y - .1, z - half], [x1, y + (i + 1) * (Y - y) / steps, z + half], KERB, { bevel: .015 });
  b.draw('board', [f + .32, high + .32, z], 90, { seed: 91, wide: 1.9, high: .5, sign: 'eighteen-steps', open: true }); bulb(b, f + .55, high - .12, z, 14, 6);
}
/** lamps on the landings of the stair in the rock: every second one, from the upper plank road up to here */ const LANDINGS = [170.55, 179.82, 188.72, 197.2, 205.56] as const;
const stairs = (b: Block): void => { for (const y of LANDINGS) { bulb(b, -100.2, y + 2.25, -122.82, 11, 6); bulb(b, -100.2, y - 3 + 2.2, -116.94, 8, 5); } bulb(b, -96, 207.85, -122.81, 8, 5); };
/** two posts and a beam over the way, with lanterns: white ones hang between them (look.ts) */
function arches({ walls: s }: Block): void {
  for (const z of ARCHES) { const a = face(z) + .42, c = rim(z) - .42; for (const x of [a, c]) { s.box([x - .11, Y + .3, z - .11], [x + .11, Y + 4.75, z + .11], LOG, { bevel: .02, shift: z }); s.box([x - .2, Y, z - .2], [x + .2, Y + .3, z + .2], KERB, { skip: 'y', bevel: .02 }); } s.box([a - .5, Y + 4.4, z - .09], [c + .5, Y + 4.62, z + .09], LOG, { bevel: .02 }); s.box([a - .2, Y + 4.78, z - .16], [c + .2, Y + 4.86, z + .16], RED, { bevel: .02 }); lanterns(s, [a, Y + 4.4, z], [c, Y + 4.4, z], { seed: 210 + Math.round(-z), count: 5 }); s.lamp({ at: [(a + c) / 2, Y + 3.6, z], colour: WARM, power: 26, reach: 9, kind: 'lamp' }); }
}
/** what holds the street: a floor of boards seen from below, beams to the edge, and struts back to the rock */
function timbers({ walls: s }: Block): void {
  for (let z = -167.5; z < -84; z += 3.1) { const a = z < SQUARE.z1 ? -91.8 : face(z), c = rim(z); s.box([a, Y - .8, z - .14], [c - .1, Y - .5, z + .14], LOG, { bevel: .02, shift: z }); s.box([c - 2.8, Y - .5, z], [c - .1, Y - .42, z + 3.1], BOARD, { shift: z * .3 }); s.tube([[c - .5, Y - .75, z], [a + 1.2, Y - 5.2, z]], .1, LOG, 6); }
}
/** the two trestles before the hall, where the funeral puts the coffin down */
function trestles({ walls: s }: Block): void { for (const v of [-.68, .68]) s.at([REST.x, Y, REST.z + v], 0, () => { s.box([-.3, REST.high - .08, -.05], [.3, REST.high, .05], LOG, { bevel: .015 }); for (const u of [-1, 1]) for (const w of [-1, 1]) s.tube([[u * .2, REST.high - .06, 0], [u * .25, 0, w * .17]], .024, LOG, 6); }); }
export const hall = (b: Block): void => { trestles(b); makers(b); mouth(b); arches(b); timbers(b); lookout(b); stairs(b); };

const beam = (x: number, y: number, z: number, hx: number, hy: number, hz: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x, y, z, hx, hy, hz });
/** the steps at the stair's mouth: seen from the street they lie lower */
export const steps = (): Solid[] => { const { y, z, half, x1, steps: N } = MOUTH, f = -91.7, n = (x1 - f) / N; return Array.from({ length: N }, (_, i) => { const top = y + (i + 1) * (Y - y) / N, x = f + i * n; return beam((x + x1) / 2, (y - .2 + top) / 2, z, (x1 - x) / 2, (top - y + .2) / 2, half, 'floor'); }); };
/** the lookout's floor and its railing: over everybody's head */
export const aloft = (): Solid[] => [beam(LX, TOP - .1, LZ, H, .1, H, 'floor'), ...crow.solids()];
/** what stands in the way of him who walks here */
export const posts = (): Solid[] => [
  // the counter of the tea house at the north street's corner: one stood in the middle of it
  beam(-90.75, Y + .49, NORTH.z0 - .17, 1, .49, .3),
  beam(REST.x, Y + .55, REST.z, .33, .55, 1.02),
  ...ARCHES.flatMap((z) => [face(z) + .42, rim(z) - .42].map((x) => post(x, z, Y, .16, 4.6))), ...HALL.gate.map((z) => beam(SQUARE.x - .17, Y + 1.5, z, .36, 1.5, .22)),
  ...[-1, 1].flatMap((u) => [-1, 1].map((v) => post(LX + u * (H - .12), LZ + v * (H - .12), Y, .14, 4.1))),
  // the stair's mouth: its posts, and the beam with the rock over it (he pulled himself up through that, on to the passage's ceiling)
  ...[-1, 1].map((q) => beam(-92.4, MOUTH.y + 1.15, MOUTH.z + q * (MOUTH.half + .12), .34, 1.25, .16)), beam(-92.33, 210.68, MOUTH.z, .42, 2.72, MOUTH.half + .5),
  ...[-1, 1].map((q) => beam((-91.9 + MOUTH.x1) / 2, Y + .49, MOUTH.z + q * (MOUTH.half + .05), (MOUTH.x1 + 91.9) / 2, .49, .07)),
  ...MADE.filter(([name, , , , up]) => !up || name === 'coffin').flatMap(([name, x, z, turn, up = 0]): Solid[] => { const { size, wall } = MOURNING[name]; if (wall || name === 'wood-shavings' || name === 'wreath') return []; const t = turn * Math.PI / 360; return [{ ...beam(x, Y + up + size[1]! / 2, z, size[0]! * .46, size[1]! / 2, size[2]! * .46), rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }]; }),
];
