// What only the stone cutters' street has: gravestones and blocks, a hoist with one hanging in it, the mouths of the stairs in the rock, struts under the paving and the gallery, and a ledge on the
// bridges' pier, which he climbs by the iron at its edge (hooks.ts).
import type { Solid } from '../../core/place';
import { MOURNING } from '../../look/catalogue/mourning';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape } from '../../look/parts/shape';
import { bulb, LOG } from '../coffin-wall/hall';
import { GOLD, KERB, RED, STONE, WARM, post } from '../quarter';
import { drop } from '../station-road/drop';
import { BLOCKS, GRAVES, HALF, HEAD, HOIST, LEDGE, MADE, MOUTHS, NORTH, OUT, PIER, SOUTH, Y, face, rim } from './where';

const GREY: Paint = { scan: 'paving-granite', tint: [1.05, 1.02, .98], wet: .2, grime: .25 }, DARK: Paint = { scan: 'paving-granite', tint: [.34, .35, .38], wet: .9, grime: .1 }, ROUGH: Paint = { scan: 'concrete-stained', tint: [1.15, 1.05, .9], wet: .1, grime: .4 }, IRON: Paint = { scan: 'metal-flaking', tint: [.6, .55, .5], wet: .5, grime: .6 };
const { x: LX, half: LH, z0: L0, z1: L1, y: TOP } = LEDGE;
/** the ledge's rail at its two ends: he comes up over its long side */ export const crow = drop([[LX + LH, L0, LX + LH, L1], [LX - LH, L1, LX - LH, L0]], [], [], TOP);

/** a gravestone on its foot, its letters in two rows */
function grave(s: Shape, i: number, [x, z, turn, high, gold]: (typeof GRAVES)[number]): void {
  const paint = i % 3 === 1 ? GREY : DARK, w = .31; s.at([x, Y, z], turn, () => {
    s.box([-w - .12, 0, -.2], [w + .12, .16, .24], GREY, { bevel: .02, shift: i }); s.box([-w, .16, -.08], [w, high - .07, .08], paint, { bevel: .015, shift: i * .7 }); s.box([-w + .07, high - .07, -.07], [w - .07, high, .07], paint, { bevel: .02, shift: i });
    const ink = gold ? GOLD : GREY; for (let k = 0; k < 6; k++) { const y = high - .22 - k * (high - .5) / 6, l = .07 + .02 * ((i + k) % 2); s.box([-l / 2, y - .035, .08], [l / 2, y + .035, .087], ink, {}); if (k < 4) for (const u of [-.18, .18]) s.box([u - .025, y - .05, .08], [u + .025, y - .005, .086], ink, {}); }
  });
}
function blocks(s: Shape): void {
  let up = 0; BLOCKS.forEach(([x, z, turn, w, h, d], i) => { const was = BLOCKS[i - 1]; up = was && Math.hypot(was[0] - x, was[1] - z) < .3 ? up + was[4] : 0; s.at([x, Y + up, z], turn, () => { s.box([-w / 2, .06, -d / 2], [w / 2, h, d / 2], ROUGH, { bevel: .05, shift: i * 1.3 }); for (const u of [-.3, .3]) s.box([u * w - .06, 0, -d / 2 + .04], [u * w + .06, .06, d / 2 - .04], LOG, {}); }); });
}
/** three legs, a block and tackle, a stone in its sling a hand over the ground */
function hoist(s: Shape): void {
  const { x, z } = HOIST, top = Y + 3.5; for (const k of [0, 1, 2]) { const a = k * Math.PI * 2 / 3 + .5; s.tube([[x + Math.sin(a) * 1.15, Y, z + Math.cos(a) * 1.15], [x - Math.sin(a) * .06, top + .15, z - Math.cos(a) * .06]], .065, LOG, 7, true); }
  s.box([x - .1, top - .34, z - .06], [x + .1, top - .02, z + .06], IRON, { bevel: .03 }); s.tube([[x, top - .3, z], [x, Y + 1.5, z]], .014, IRON, 5); for (const u of [-1, 1]) s.tube([[x, Y + 1.5, z], [x + u * .4, Y + .95, z], [x + u * .42, Y + .3, z]], .018, LOG, 5); s.at([x, Y + .3, z], 12, () => { s.box([-.45, 0, -.3], [.45, .62, .3], ROUGH, { bevel: .05 }); });
}
/** where a passage comes out: timbers round it, plaster over it, a red board and a lamp */
function mouths(b: Block): void {
  const s = b.walls; for (const [i, z] of MOUTHS.entries()) {
    const f = face(z), high = Y + 2.42; for (const q of [-1, 1]) s.box([f - .5, Y, z + q * (HALF - .1) - .14], [f + .12, high, z + q * (HALF - .1) + .14], LOG, { bevel: .02, shift: q + i }); s.box([f - .5, high, z - HALF - .2], [f + .22, high + .26, z + HALF + .2], LOG, { bevel: .025 }); s.box([f - .45, high + .26, z - HALF - .15], [f - .04, 120.6, z + HALF + .15], STONE, {});
    b.draw('board', [f + .24, high + .3, z], 90, { seed: 120 + i, wide: 1.5, high: .45, sign: i ? 'inn' : 'eighteen-steps', open: true }); bulb(b, f + .5, high - .1, z, 15, 6); bulb(b, f - 5, Y + 2.35, z, 9, 6);
  }
}
/** the ledge: boards on brackets out of the pier, a lamp under it, a red cloth where the iron is */
function ledge(b: Block): void {
  const s = b.walls; for (let i = 0; i < 10; i++) s.box([LX - LH + i * 2 * LH / 10 + .008, TOP - .1, L0], [LX - LH + (i + 1) * 2 * LH / 10 - .008, TOP, L1], LOG, { shift: i * .7 }); crow.kerb(s);
  for (const x of [LX - LH + .3, LX, LX + LH - .3]) { s.box([x - .08, TOP - .32, L0 + .04], [x + .08, TOP - .1, L1], LOG, { bevel: .02 }); s.tube([[x, TOP - .3, L0 + .25], [x, TOP - 1.9, L1]], .06, LOG, 6); } bulb(b, LX, TOP - .4, (L0 + L1) / 2, 24, 8); s.box([LX - .2, TOP - .95, L0 - .02], [LX + .2, TOP - .1, L0], RED, {});
}
/** what holds the paving: beams to the edge and struts back to the rock; under the gallery to the pier */
function timbers(s: Shape): void {
  for (let z = -165; z < -78; z += 3.2) { if (z > PIER.z0 - 1 && z < PIER.z1 + 1) continue; const a = face(z), c = rim(z); s.box([a, Y - .8, z - .14], [c - .1, Y - .48, z + .14], LOG, { bevel: .02, shift: z }); s.tube([[c - .5, Y - .75, z], [a + 1, Y - 5, z]], .1, LOG, 6); }
  for (const [z, dir] of [[SOUTH.z1 - .5, 1], [(SOUTH.z0 + SOUTH.z1) / 2, 1], [(NORTH.z0 + NORTH.z1) / 2, -1], [NORTH.z0 + .5, -1]] as const) { s.box([-78.1, Y - .8, z - .14], [OUT - .1, Y - .48, z + .14], LOG, { bevel: .02 }); for (const x of [-76.6, -73.4, OUT - .6]) s.tube([[x, Y - .75, z], [Math.min(x, PIER.x1 - .4), Y - 4.6, dir > 0 ? PIER.z1 : PIER.z0]], .11, LOG, 6); }
  for (const z of [PIER.z0 + .5, PIER.z1 - .5]) { s.box([PIER.x1, Y - .8, z - .14], [OUT - .1, Y - .48, z + .14], LOG, { bevel: .02 }); s.tube([[OUT - .5, Y - .75, z], [PIER.x1, Y - 4.4, z]], .11, LOG, 6); }
  for (const [x0, x1, z0, z1] of [[-78.1, OUT, NORTH.z0, NORTH.z1], [-78.1, OUT, SOUTH.z0, SOUTH.z1], [PIER.x1, OUT, PIER.z0, PIER.z1]] as const) s.box([x0, Y - .48, z0 + .05], [x1 - .05, Y - .06, z1 - .05], KERB, { skip: 'Y' }); for (let z = -165.8; z < -77.4; z += 3.2) if (z + 3.2 < PIER.z0 || z > PIER.z1) s.box([rim(z) - 1.6, Y - .48, z], [rim(z) - .06, Y - .06, z + 3.2], KERB, { skip: 'Y', shift: z });
}
/** red posts at the bridge's head, with a lamp on each, and the board of the street on the pier, seen from both squares */
function signs(b: Block): void {
  const s = b.walls; for (const z of [HEAD.z0 + .7, HEAD.z1 - .55]) { s.box([HEAD.x1 - .62, Y, z - .14], [HEAD.x1 - .34, Y + 3.3, z + .14], RED, { bevel: .02 }); s.lamp({ at: [HEAD.x1 - .9, Y + 2.9, z], colour: WARM, power: 22, reach: 8, kind: 'lamp' }); s.box([HEAD.x1 - .7, Y + 3.3, z - .22], [HEAD.x1 - .26, Y + 3.42, z + .22], KERB, { bevel: .02 }); }
  s.box([HEAD.x1 - .6, Y + 3.42, HEAD.z0 + .3], [HEAD.x1 - .36, Y + 3.7, HEAD.z1 - .15], RED, { bevel: .03 }); b.draw('board', [HEAD.x1 - .62, Y + 3.75, BRIDGE_Z], -90, { seed: 131, wide: 3, high: .8, sign: 'incense', open: true });
  b.draw('board', [-80.6, Y + 3.5, PIER.z1 + .02], 0, { seed: 133, wide: 3, high: .85, sign: 'gold-leaf', open: true }); b.draw('board', [-81.6, Y + 3.5, PIER.z0 - .02], 180, { seed: 134, wide: 2.6, high: .8, sign: 'incense-coils', open: true });
}
const BRIDGE_Z = (HEAD.z0 + HEAD.z1) / 2;
export const yard = (b: Block): void => { const s = b.walls; GRAVES.forEach((g, i) => { grave(s, i, g); }); blocks(s); hoist(s); mouths(b); ledge(b); timbers(s); signs(b); };

const turned = (x: number, y: number, z: number, hx: number, hy: number, hz: number, turn: number): Solid => { const t = turn * Math.PI / 360; return { tone: 'wall', x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** the ledge and its rail: over everybody's head */
export const aloft = (): Solid[] => [{ tone: 'floor', x: LX, y: TOP - .1, z: (L0 + L1) / 2, hx: LH, hy: .1, hz: (L1 - L0) / 2 }, ...crow.solids()];
/** what stands in the way of him who walks here */
export const posts = (): Solid[] => [
  ...GRAVES.map(([x, z, turn, high]) => turned(x, Y + high / 2, z, .4, high / 2, .2, turn)), ...BLOCKS.map(([x, z, turn, w, h, d]) => turned(x, Y + h / 2 + (x === -75.5 ? .4 : 0), z, w / 2, h / 2 + (x === -75.5 ? .4 : 0), d / 2, turn)), turned(HOIST.x, Y + .9, HOIST.z, .75, .9, .7, 0),
  // (the beam over each mouth and the rock over that: else he pulls himself up through it)
  ...MOUTHS.map((z): Solid => ({ tone: 'wall', x: face(z) - .14, y: (Y + 2.42 + 120.6) / 2, z, hx: .36, hy: (120.6 - Y - 2.42) / 2, hz: HALF + .2 })),
  ...MOUTHS.flatMap((z) => [-1, 1].map((q): Solid => ({ tone: 'wall', x: face(z) - .19, y: Y + 1.2, z: z + q * (HALF - .1), hx: .31, hy: 1.2, hz: .14 }))), ...[HEAD.z0 + .7, HEAD.z1 - .55].map((z) => post(HEAD.x1 - .48, z, Y, .16, 3.3)),
  ...MADE.flatMap(([name, x, z, turn, up = 0]): Solid[] => { const { size, wall } = MOURNING[name]; return wall || up > 1 || name === 'wreath' ? [] : [turned(x, Y + up + size[1]! / 2, z, size[0]! * .46, size[1]! / 2, size[2]! * .46, turn)]; }),
];
