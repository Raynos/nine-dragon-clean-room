// What closes the view in the north of Engine Row. Beyond the rail, at the head of the stair that comes up out of the gorge: the city's three bare walls of rock and
// concrete, dressed as the backs of homes that hang under the row, with a roof between them, a tank, and washing. And behind the end of the rock, where the city has a
// plain white block: the wind reader's water tower, which everybody sees from the yard.
import type { Block } from '../../look/kit/block';
import { line } from '../../look/green/washing';
import { dice } from '../../look/stand/street';
import type { Paint, V3 } from '../../look/parts/shape';
import type { Shape } from '../../look/parts/shape';
import { IRON, OCHRE, RED, WOOD } from './engine';
import { EMBER, FIREBRICK, SHEET, STEEL } from './forge';
import { CRATES, ENGINES, ROAD, SHELF, TEA, YARD, by } from './where';

const STONE: Paint = { scan: 'concrete-stained', tint: [.92, .82, .7], wet: .15, grime: .8 }, TIN: Paint = { scan: 'metal-sheet', tint: [.8, .7, .6], grime: .75, wet: .2 }, OLD: Paint = { scan: 'metal-sheet', tint: [.6, .36, .25], grime: .7, wet: .15 }, WINDOW: Paint = { scan: 'plain', tint: [1, .7, .36], glow: .34 }, DARK: Paint = { scan: 'plain', tint: [.02, .018, .016] }, GREEN: Paint = { scan: 'metal-green', tint: [.7, .85, .78], grime: .7 };
/** The city's walls run out from the cliff, a little askew: each by the middle, half its length and that of the breast wall on it. North to south; the landing lies between the first two */
const TURN = 3.125, WALLS = [{ x: -219.45, z: -187.65, half: 5.8, top: { x: 3.08, half: 2.66 } }, { x: -219.75, z: -183.03, half: 6.3, top: { x: 3.51, half: 2.8 } }, { x: -219, z: -176.66, half: 6, top: { x: 2.99, half: 2.92 } }] as const;
/** the roof between the second and the third: from there to there, and how high. One can stand on it, and it holds */
export const ROOF = { x0: -224.6, x1: -218.9, z0: -182.35, z1: -177.2, y: 449.25 } as const;
/** the water tower behind the end of the rock, on the city's own terrace there */
const TOWER = { x: -239.8, z: -231.2, turn: -5 } as const;
/** the fire the students keep, by the west parapet; the rope and the irons beside it; and the table under the engine that stands */
export const FIRE = { x: -240.1, z: -214.6 } as const, TABLE = { x: -237.26, z: -207.84 } as const;

/** a window that is lit, in a frame of iron, on a face that looks south */
function window(s: Shape, x: number, y: number, z: number, wide: number, lit: boolean): void {
  s.box([x - wide / 2, y, z], [x + wide / 2, y + .95, z + .03], lit ? WINDOW : DARK); for (const e of [-1, 0, 1]) s.box([x + e * wide / 2 - .03, y - .03, z], [x + e * wide / 2 + .03, y + .98, z + .07], WOOD); for (const h of [-.05, .45, .95]) s.box([x - wide / 2 - .05, y + h, z], [x + wide / 2 + .05, y + h + .05, z + .08], WOOD); s.box([x - wide / 2 - .12, y - .13, z], [x + wide / 2 + .12, y - .05, z + .2], STONE);
}
function backs(b: Block): void {
  const s = b.walls, r = dice(63);
  for (const [i, w] of WALLS.entries()) b.at([w.x, 0, w.z], TURN, () => {
    // (three centimetres outside the city's own faces, so that none of its grey is seen)
    const { half: h, top } = w; s.box([-h, 446.2, -.53], [h, SHELF + .02, .53], FIREBRICK); s.box([-h, 439, -.53], [h, 446.2, .53], STONE); s.box([-h - .03, 446.1, -.6], [h + .03, 446.35, .6], STONE, { bevel: .03 });
    s.box([-h, SHELF - .16, -.6], [h, SHELF + .035, .6], STONE, { bevel: .03 });
    // the breast wall is of ribbed sheet between posts, patched, with a coping of tin
    const a = top.x - top.half, c = top.x + top.half, n = Math.round(top.half * 2 / .7); for (let k = 0; k < n; k++) { const x0 = a + (c - a) * k / n, x1 = a + (c - a) * (k + 1) / n, d = .53 + (k % 2) * .025, old = r(); s.box([x0, SHELF + .03, -d], [x1, SHELF + 1.5, d], old < .3 ? OLD : old < .45 ? GREEN : { ...SHEET, tint: [.7 + old * .2, .56 + old * .16, .44 + old * .12] }); }
    s.box([a - .06, SHELF + 1.5, -.62], [c + .06, SHELF + 1.57, .62], TIN, { bevel: .02 }); for (const x of [a, c]) s.box([x - .08, SHELF, -.6], [x + .08, SHELF + 1.7, .6], RED, { bevel: .015 });
    // homes look out of the wall on the south side: some still lit. Their pipes, and a box of flowers
    for (const [k, x] of [-4.2, -2.1, .2, 2.4, 4.5].entries()) { if ((k + i) % 4 === 3) continue; window(s, x, 447.35, .53, k % 2 ? 1.05 : 1.35, (k * 3 + i) % 5 < 3); if (k % 3 === i % 3) window(s, x + .2, 444.2, .53, 1.1, k % 2 === 0); }
    for (const x of [-3.15, 1.35, 3.5]) { s.tube([[x, 440, .62], [x, SHELF - .3, .62], [x, SHELF - .1, .72]], .055, x > 0 ? IRON : OLD, 7); for (const y of [442, 445, 448.6]) s.box([x - .1, y, .53], [x + .1, y + .06, .7], IRON); }
  });
  // the roof between two of them, falling to the south, with two panes one sees light through, and a chimney
  const { x0, x1, z0, z1, y } = ROOF, n = 9; for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n, c = x0 + (x1 - x0) * (k + 1) / n, up = k % 2 ? .03 : 0; if (k === 3 || k === 6) { s.quad([a, y - .1, z1], [c, y - .1, z1], [c, y + .12, z0], [a, y + .12, z0], { ...WINDOW, tint: [.8, .5, .24], glow: .06 }); for (const x of [a, c]) s.box([x - .03, y - .12, z0], [x + .03, y + .16, z1], IRON); } else s.quad([a, y - .1 + up, z1], [c, y - .1 + up, z1], [c, y + .12 + up, z0], [a, y + .12 + up, z0], k % 4 === 1 ? OLD : TIN); }
  s.tube([[-223.2, y, -181.2], [-223.2, y + 2.1, -181.2]], .13, IRON, 9, true); s.tube([[-223.2, y + 2.16, -181.2], [-223.2, y + 2.3, -181.2]], .24, OLD, 9, true); b.draw('cooler', [-220.4, y + .1, -181.7], 0, { seed: 6 });
  // the tank on the southern wall, on a frame, with its pipe; an aerial; and washing from one wall to the other
  b.at([-222.9, SHELF + .03, -176.45], TURN, () => { for (const x of [-.42, .42]) for (const z of [-.42, .42]) s.box([x - .05, 0, z - .05], [x + .05, .9, z + .05], RED); s.box([-.55, .85, -.55], [.55, .93, .55], WOOD); s.tube([[0, .93, 0], [0, 2.35, 0]], .56, GREEN, 18, true); for (const h of [1.05, 1.62, 2.2]) s.tube([[0, h, 0], [0, h + .05, 0]], .585, IRON, 18, true); s.tube([[0, 2.35, 0], [0, 2.52, 0]], .4, OLD, 18, true); s.tube([[.6, 1.1, 0], [.8, 1.05, 0], [.8, -1.2, .7]], .04, IRON, 6); });
  b.draw('aerial', [-214.6, SHELF + 1.55, -183.2], 30, { seed: 12 }); for (const z of [-182.95, -176.75]) s.tube([[-217.6, SHELF, z], [-217.6, SHELF + 3.3, z]], .05, WOOD, 7); line(b.washing, s, [-217.6, SHELF + 3.2, -182.95], [-217.6, SHELF + 3.1, -176.75], { seed: 71, near: b.distant ? 0 : 1, smooth: .5 });
  // boards on the landing, and one lamp on the gate's post
  for (let x = -224.6; x < -213.8; x += 1.2) { const k = .7 + r() * .3; s.box([x, SHELF - .02, -187.05], [Math.min(x + 1.18, -213.7), SHELF + .035, -183.65], { scan: 'wood-planks', tint: [.95 * k, .78 * k, .6 * k], grime: .5, wet: .1 }); }
  s.tube([[-225.2, ROAD + 2.3, -183.45], [-225.2, ROAD + 2.62, -183.45], [-224.75, ROAD + 2.62, -183.6]], .025, IRON, 5); s.tube([[-224.75, ROAD + 2.4, -183.6], [-224.75, ROAD + 2.6, -183.6]], .1, { scan: 'plain', tint: [1, .62, .26], glow: .7 }, 10, true); s.lamp({ at: [-224.7, ROAD + 2.3, -183.7], colour: [1, .64, .32], power: 14, reach: 7, kind: 'lamp' });
}
function tower(s: Shape): void {
  s.at([TOWER.x, SHELF, TOWER.z], TOWER.turn, () => {
    s.box([-1.7, -.3, -1.5], [1.7, 2.5, 1.5], FIREBRICK); s.box([-1.8, 2.5, -1.6], [1.8, 2.68, 1.6], STONE, { bevel: .03 }); for (const x of [-1.62, 1.62]) for (const z of [-1.42, 1.42]) s.box([x - .12, -.3, z - .12], [x + .12, 3.05, z + .12], RED, { bevel: .015 });
    // the tank: plates in three rows, riveted along every seam, darkest under the lid
    s.tube([[0, 2.95, 0], [0, 5.5, 0]], 1.5, { scan: 'metal-flaking', tint: [.5, .2, .13], grime: .8, wet: .15 }, 26, true); for (const y of [2.98, 3.8, 4.62, 5.44]) { s.tube([[0, y, 0], [0, y + .06, 0]], 1.545, IRON, 26, true); for (let k = 0; k < 18; k++) { const a = k / 18 * 2 * Math.PI; s.box([Math.cos(a) * 1.55 - .025, y + .1, Math.sin(a) * 1.55 - .025], [Math.cos(a) * 1.55 + .025, y + .15, Math.sin(a) * 1.55 + .025], OCHRE); } }
    s.box([-1.6, 2.8, -.14], [1.6, 2.95, .14], IRON); s.box([-.14, 2.8, -1.4], [.14, 2.95, 1.4], IRON); s.tube([[0, 5.5, 0], [0, 5.75, 0]], 1.15, OLD, 26, true); s.tube([[0, 5.75, 0], [0, 6, 0]], .5, OLD, 18, true);
    // its ladder, a gauge with a float on a cord, and the engine's number, which looks at the yard
    for (const x of [.72, 1.1]) s.tube([[x, -.2, 1.62], [x, 5.9, 1.62]], .03, IRON, 6); for (let y = .1; y < 5.8; y += .32) s.tube([[.72, y, 1.62], [1.1, y, 1.62]], .02, IRON, 5); s.box([-1.12, 3.1, 1.38], [-.98, 5.3, 1.5], { scan: 'plain', tint: [.5, .44, .34], grime: .5 }); s.box([-1.2, 4.2, 1.49], [-.9, 4.3, 1.56], RED);
    // the painted wheel on it, white on teal, and worn
    const m: V3 = [-.14, 4.22, 0], TEAL: Paint = { scan: 'plain', tint: [.035, .125, .11], grime: .5, wet: .1 }, PALE: Paint = { scan: 'plain', tint: [.8, .75, .62], grime: .45, glow: .05 }; s.tube([[m[0], m[1], 1.3], [m[0], m[1], 1.54]], .98, PALE, 28, true); s.tube([[m[0], m[1], 1.54], [m[0], m[1], 1.56]], .92, TEAL, 28, true);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * Math.PI, c = Math.cos(a), d = Math.sin(a); s.tube([[m[0] + c * .1, m[1] + d * .1, 1.56], [m[0] + c * .78, m[1] + d * .78, 1.56]], .05, PALE, 4); s.tube([[m[0] + c * .56 - d * .13, m[1] + d * .56 + c * .13, 1.56], [m[0] + c * .56 + d * .13, m[1] + d * .56 - c * .13, 1.56]], .03, PALE, 4, true); } s.tube([[m[0], m[1], 1.56], [m[0], m[1], 1.575]], .15, PALE, 14, true);
    // a pipe that drips, and the bucket under it
    s.tube([[-1.35, 2.9, 1.3], [-1.35, 2.75, 1.75], [-1.35, 1.1, 1.75]], .05, IRON, 7); s.tube([[-1.35, -.05, 1.8], [-1.35, .3, 1.8]], .16, OLD, 12, true);
    s.box([-1.1, -.1, 1.5], [-.2, 1.9, 1.55], WOOD); s.tube([[.1, 2.2, 1.5], [.1, 2.3, 1.95]], .025, IRON, 5); s.tube([[.1, 2.1, 1.95], [.1, 2.28, 1.95]], .15, RED, 10, true); s.lamp({ at: [.1, 2, 2.05], colour: [1, .64, .32], power: 26, reach: 8, kind: 'lamp' });
  });
}
/** what there is to do at the end: a fire in half a barrel, coils of rope and irons, a table under the engine with a game on it, and lanterns over the ground */
function end(b: Block): void {
  const s = b.walls, r = dice(17);
  b.at([FIRE.x, SHELF, FIRE.z], 0, () => {
    s.tube([[0, .12, 0], [0, .78, 0]], .31, { scan: 'metal-flaking', tint: [.5, .2, .12], grime: .9 }, 14, true); for (const y of [.16, .46, .74]) s.tube([[0, y, 0], [0, y + .04, 0]], .33, IRON, 14, true); for (const [x, z] of [[.2, .2], [-.2, .2], [0, -.27]] as const) s.box([x - .07, 0, z - .1], [x + .07, .12, z + .1], STONE);
    s.tube([[0, .74, 0], [0, .8, 0]], .27, EMBER, 12, true); for (let k = 0; k < 7; k++) { const a = k * 2.4, d = .05 + r() * .12, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .3 + r() * .28; s.tube([[x, .78, z], [x * 1.3, .78 + h * .55, z * 1.3], [x * .7 + .03, .78 + h, z * .7]], .045, { scan: 'plain', tint: k % 3 ? [1, .22, .02] : [1, .5, .12], glow: k % 3 ? .5 : .75 }, 5); } for (const [x, z, t] of [[-.2, .1, 20], [.15, -.12, -35]] as const) s.at([x, .84, z], t, () => s.box([-.34, -.03, -.03], [.34, .03, .03], WOOD));
    s.lamp({ at: [0, 1.3, 0], colour: [1, .46, .14], power: 34, reach: 9, kind: 'lamp' });
  });
  for (const [x, z, n] of [[-240.8, -223.6, 6], [-240.75, -224.55, 4], [-231.9, -217.6, 5]] as const) for (let k = 0; k < n; k++) { const q = .3 - (k % 2) * .03; s.tube(Array.from({ length: 15 }, (_, i): V3 => [x + Math.cos(i / 14 * 2 * Math.PI) * q, SHELF + .06 + k * .075, z + Math.sin(i / 14 * 2 * Math.PI) * q]), .042, { scan: 'wood-planks', tint: [1.5, 1.15, .7], grime: .4 }, 6); }
  b.at([TABLE.x, SHELF, TABLE.z], 28, () => {
    s.tube([[0, 0, 0], [0, .68, 0]], .34, { scan: 'wood-planks', tint: [.8, .55, .36], grime: .5 }, 12, true); s.box([-.52, .68, -.52], [.52, .74, .52], WOOD, { bevel: .015 }); for (let k = 0; k < 15; k++) { const x = -.36 + (k % 5) * .17 + r() * .04, z = -.3 + Math.floor(k / 5) * .27 + r() * .05; s.tube([[x, .74, z], [x, .765, z]], .04, k % 2 ? { scan: 'plain', tint: [.4, .05, .03] } : { scan: 'plain', tint: [.62, .54, .4] }, 9, true); } s.tube([[.4, .74, .4], [.4, .82, .4]], .045, { scan: 'plain', tint: [.62, .58, .5], wet: .5 }, 9, true);
  });
  // two workers' crates by the fire, and more of them, coils and plants along the end's wall
  for (const { x, z } of CRATES) s.at([x, SHELF, z], (x * 40) % 14, () => { s.box([-.26, 0, -.26], [.26, .42, .26], WOOD, { bevel: .012 }); for (const y of [.03, .33]) s.box([-.275, y, -.275], [.275, y + .07, .275], { scan: 'wood-dark', tint: [1.1, .8, .62], grime: .6 }); });
  for (const [x, z, seed] of [[-237, -226, 4]] as const) b.draw('crate', [x, SHELF, z], seed * 7, { seed }); for (const [i, x] of [-239.6, -238.8, -235.9].entries()) b.draw('pot', [x, SHELF + 1.32, -226.5], i * 50, { seed: 17 + i * 6 });
  // a woman who sells tea: her board, the small stove with its kettle, and cups
  b.at([TEA.x, SHELF, TEA.z], TEA.turn, () => {
    s.box([-.7, .7, -.3], [.7, .76, .3], WOOD, { bevel: .012 }); for (const x of [-.62, .62]) for (const z of [-.22, .22]) s.box([x - .03, 0, z - .03], [x + .03, .7, z + .03], WOOD); s.box([-.66, .2, -.26], [.66, .24, .26], WOOD);
    s.tube([[-.3, .76, 0], [-.3, .93, 0]], .15, { scan: 'paving-blocks', tint: [.7, .3, .2], grime: .7 }, 12, true); s.box([-.36, .8, .13], [-.24, .88, .155], EMBER); s.tube([[-.3, .94, 0], [-.3, 1.02, 0], [-.3, 1.12, 0]], .12, STEEL, 12, true); s.tube([[-.3, 1.12, 0], [-.3, 1.15, 0]], .06, STEEL, 9, true); s.tube([[-.2, 1, 0], [-.1, 1.08, 0], [-.06, 1.12, 0]], .018, STEEL, 6); s.tube([[-.4, 1.1, 0], [-.38, 1.24, 0], [-.22, 1.24, 0], [-.2, 1.1, 0]], .011, IRON, 5);
    for (let k = 0; k < 6; k++) { const x = .1 + (k % 3) * .16, z = -.08 + Math.floor(k / 3) * .17; s.tube([[x, .76, z], [x, .815, z]], .036, { scan: 'plain', tint: [.62, .58, .5], wet: .5 }, 9, true); } s.lamp({ at: [.1, 1.7, .2], colour: [1, .6, .28], power: 11, reach: 4.5, kind: 'lamp' });
  });
  // on the machine's box under the shaft somebody has left his things: a can with a long spout, a mug, a cloth
  { const [x, , z] = by(ENGINES[0]!, -.42, -.3), y = ROAD + 1.52; s.at([x, y, z], 28, () => { s.tube([[0, 0, 0], [0, .11, 0], [0, .16, 0]], .055, OCHRE, 10, true); s.tube([[0, .15, 0], [.05, .23, 0], [.2, .27, 0]], .007, OCHRE, 5); s.tube([[0, 0, .3], [0, .1, .3]], .04, STEEL, 10, true); s.box([-.02, 0, .44], [.2, .018, .6], { scan: 'plain', tint: [.42, .07, .055] }, { bevel: .006 }); }); }
  // a work lamp on the pillar to the left, a second string of lanterns from there to the tower, and pennants on it
  { const x = -237.85, z = -211, a: V3 = [-238.6, ROAD + 4.3, -211.2], c: V3 = [-240.4, SHELF + 4.3, -229.6], sag = 1.5; s.tube([[x - .6, ROAD + 2.6, z + .3], [x - .3, ROAD + 2.95, z + .1], [x, ROAD + 2.95, z - .1], [x, ROAD + 2.84, z - .1]], .025, IRON, 5); s.tube([[x, ROAD + 2.62, z - .1], [x, ROAD + 2.84, z - .1]], .15, GREEN, 12, true); s.tube([[x, ROAD + 2.48, z - .1], [x, ROAD + 2.62, z - .1]], .07, { scan: 'plain', tint: [1, .7, .36], glow: .6 }, 10, true); s.lamp({ at: [x - .05, ROAD + 2.4, z - .2], colour: [1, .68, .36], power: 20, reach: 6, kind: 'lamp' });
    b.draw('lanterns', a, 0, { seed: 31, to: [c[0] - a[0], c[1] - a[1], c[2] - a[2]], open: true }); const p = (k: number): V3 => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k - Math.sin(k * Math.PI) * sag * .5, a[2] + (c[2] - a[2]) * k];
    for (let k = 0; k < 9; k++) { const m = p(.08 + k * .1), u: V3 = [m[0] - .13, m[1], m[2] + .07], v: V3 = [m[0] + .13, m[1], m[2] - .07], t: V3 = [m[0] + .05, m[1] - .42, m[2] + .05], q: Paint = { scan: 'plain', tint: k % 2 ? [.06, .2, .19] : [.38, .055, .04] }, all = [u, v, t].map((o) => s.point(o, [.47, 0, .88], o[0], o[1], q)), back = [u, v, t].map((o) => s.point(o, [-.47, 0, -.88], o[0], o[1], q)); s.tri(all[0]!, all[2]!, all[1]!); s.tri(back[1]!, back[2]!, back[0]!); } }
  // the table's lamp hangs from the engine's lowest beam, and a string of lanterns goes from the engine over the ground to the corner
  s.tube([[TABLE.x, ROAD + 4.55, TABLE.z], [TABLE.x, ROAD + 2.72, TABLE.z]], .012, IRON, 4); s.tube([[TABLE.x, ROAD + 2.5, TABLE.z], [TABLE.x, ROAD + 2.72, TABLE.z]], .2, RED, 12, true); s.lamp({ at: [TABLE.x, ROAD + 2.4, TABLE.z], colour: [1, .7, .38], power: 30, reach: 8, kind: 'lamp' });
  const post: V3 = [-241.2, SHELF, -225.9]; s.tube([post, [post[0], SHELF + 3.9, post[2]]], .06, RED, 8, true); b.draw('lanterns', [-236.4, ROAD + 4.6, -212.4], 0, { seed: 27, to: [post[0] + 236.4, -.8, post[2] + 212.4], open: true }); s.lamp({ at: [YARD.x - 1, ROAD + 3.4, YARD.z - .4], colour: [1, .66, .36], power: 34, reach: 11, kind: 'lamp' });
}
export function head(b: Block): void { backs(b); tower(b.walls); end(b); }
