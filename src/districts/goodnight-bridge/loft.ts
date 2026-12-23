// Tsui's loft (story-v2/bosses-and-zone.md): where the show's fights are rehearsed, over the street in the plain gate house at the west end of the bridge. The
// house's south foot is hollow now: a door from the street, two flights of a wooden stair, a landing with pegs, and a door 1.4 m wide into the loft. In there
// tape on the boards, mats, racks of chairs and bottles along the walls, and on the wall behind her film pictures of the man she studies. In the middle of
// that wall 3.6 by 1.3 m stay bare: there hang her cards, which belong to her fight. Nothing solid stands away from the walls.
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { hut, hutBoxes, type Hut } from '../../look/street/hut';
import { cloth, dyed, p, PAPER, plain, turned } from '../../look/things/make';
import { BOARDS, FOOT, HOLE, LID, LOFT, PANES, RACK, RACKS, SHELL, SLAB, SLOPES, STEPS, railsOf, type Six } from './loft-where';
import { DECK, MID, WEST_GATE as G } from './where';

const { floor: Y, x0, x1, z0, z1, high } = LOFT, TOP = Y + high, MIDX = G.x;
const PLANK: Paint = p('wood-planks', [.72, .5, .34], { grime: .45 }), DARK: Paint = p('wood-dark', [.7, .48, .36], { grime: .5 }), WALLS: Paint = p('plaster-teal', [.95, .86, .7], { grime: .5 }), GREENISH: Paint = p('wood-planks', [.3, .62, .5], { grime: .6, wet: .35 }), IRON: Paint = p('metal-flaking', [.36, .4, .38], { grime: .6 });
const TAPE: Paint = plain([.05, .24, .72], { wet: .25 }), CHALK: Paint = plain([.62, .6, .54]);
/** the house at the foot, over the street, with the hole its ceiling has for the stair */
const WELL: Hut = {
  at: [G.x, DECK, FOOT.z], size: [FOOT.wide, FOOT.deep, G.ceiling - DECK],
  openings: [{ side: 'n', at: 3.35, wide: 1.4, high: 2.35 }, { side: 's', at: -1.2, wide: 2.2, low: 4.4, high: 5.6 }],
  hatch: { at: [(HOLE.x0 + HOLE.x1) / 2 - G.x, (HOLE.z0 + HOLE.z1) / 2 - FOOT.z], size: [HOLE.x1 - HOLE.x0, HOLE.z1 - HOLE.z0] },
  outer: GREENISH, inner: WALLS, floor: PLANK, roof: DARK, frame: DARK,
};
const box = (s: Shape, [a, b, c, d, e, f]: Six, paint: Paint, more?: Parameters<Shape['box']>[3]): void => s.box([a, c, e], [b, d, f], paint, more);
/** a stick of tape on the floor, from place to place */
const stripe = (s: Shape, a: readonly [number, number], b: readonly [number, number], paint: Paint = TAPE, wide = .05): void => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * wide / 2, nz = (b[0] - a[0]) / l * wide / 2, y = Y + .034; s.quad([a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], [b[0] - nx, y, b[1] - nz], [a[0] - nx, y, a[1] - nz], paint); };
const cross = (s: Shape, x: number, z: number, r = .2, paint: Paint = TAPE): void => { stripe(s, [x - r, z - r], [x + r, z + r], paint); stripe(s, [x - r, z + r], [x + r, z - r], paint); };
/** him, as a drone saw him: a straw hat, a red scarf, a coat, a leg out. Painted dark on a grey sheet; `n` says what he does */
function still(s: Shape, x: number, y: number, w: number, h: number, n: number): void {
  const z = z0 + .012, k = .75 + (n * 37 % 10) / 20, sky = plain([.13 * k, .19 * k, .24 * k]), at = (u: number, v: number, d = 1): V3 => [x + u * w, y + v * h, z + d * .002], quad = (d: number, paint: Paint, ...c: readonly (readonly [number, number])[]): void => { const [a, b, e, f] = c.map(([u, v]) => at(u, v, d)) as [V3, V3, V3, V3]; s.quad(a, b, e, f, paint); };
  quad(0, CHALK, [-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]); quad(1, sky, [-.46, -.4], [.46, -.4], [.46, .46], [-.46, .46]); quad(2, plain([.05, .06, .07]), [-.46, -.4], [.46, -.4], [.46, -.3 + (n % 3) * .04], [-.46, -.3 + (n % 4) * .03]);
  const lean = ((n * 53) % 9 - 4) * .035, low = n % 3 === 0 ? -.08 : 0, coat = plain([.05, .08, .14]), side = n % 2 ? 1 : -1, cx = lean * .4;
  quad(3, coat, [cx - .07, -.12 + low], [cx + .07, -.12 + low], [cx + lean + .06, .16 + low], [cx + lean - .06, .16 + low]); quad(3, coat, [cx - .07 - (n % 4) * .035, -.32], [cx - .01 - (n % 4) * .035, -.32], [cx + .02, -.1 + low], [cx - .07, -.1 + low]); quad(3, coat, [cx + .02 + (n % 5) * .035, -.32], [cx + .08 + (n % 5) * .035, -.32], [cx + .07, -.1 + low], [cx, -.1 + low]);
  const hx = cx + lean * 1.3; quad(4, plain([.34, .26, .13]), [hx - .1, .23 + low], [hx + .1, .23 + low], [hx + .012, .31 + low], [hx - .012, .31 + low]); quad(4, plain([.42, .045, .03]), [hx - .05, .15 + low], [hx + .05, .15 + low], [hx + .045, .19 + low], [hx - .045, .19 + low]); const u = hx - side * .05; quad(4, plain([.42, .045, .03]), ...(side > 0 ? [[u - .2, .06 + low], [u, .15 + low], [u, .185 + low], [u - .22, .11 + low]] as const : [[u, .15 + low], [u + .2, .06 + low], [u + .22, .11 + low], [u, .185 + low]] as const));
  // his blade, or the hook's line
  const a = hx + side * .07, b = a + side * (.12 + (n % 4) * .03), v = .08 + low, e = v + ((n * 29) % 7 - 3) * .06, m = plain([.5, .52, .5]); quad(5, m, ...(side > 0 ? [[a, v - .008], [b, e - .004], [b, e + .008], [a, v + .008]] as const : [[b, e - .004], [a, v - .008], [a, v + .008], [b, e + .008]] as const));
}
/** a stage lamp on a chain: a tin drum that looks down */
function hangs(s: Shape, x: number, z: number, down: number, power: number): void { const y = TOP - down; s.tube([[x, TOP, z], [x, y + .3, z]], .012, IRON, 5); turned(s, [x, y, z], [[.17, 0], [.15, .22], [.06, .32], [0, .33]], p('metal-green', [.8, .9, .85], { grime: .6 }), 12); turned(s, [x, y + .02, z], [[0, 0], [.13, .001], [.13, .03]], plain([1, .8, .5], { glow: .95 }), 10); s.lamp({ at: [x, y - .25, z], colour: [1, .77, .48], power, reach: 8.5, kind: 'lamp' }); }

export function loft(b: Block): void {
  const s = b.walls; hut(b, WELL);
  // the street's side of the foot over the door, as the homes beside it have it
  facade(b, { left: [G.x + G.half, MID + G.from], right: [G.x - G.half, MID + G.from], from: DECK + 3.14, top: G.ceiling, seed: 431, reach: .3, bare: true });
  // the stair, its landing, the planks it is boxed in with
  for (const q of STEPS) { box(s, q, PLANK, { bevel: .012 }); if (q[1] - q[0] < .3) box(s, [q[0] - .005, q[1] + .005, q[3] - .02, q[3] + .004, q[4], q[4] + .1], TAPE); }
  for (const [a, c, y0, y1, e, f] of railsOf(false)) { const mid = (e + f) / 2, along = c - a > f - e, y = y1; if (along) { s.box([a, y - .07, mid - .035], [c, y, mid + .035], DARK, { bevel: .01 }); for (let x = a + .06; x < c; x += .27) s.box([x - .018, y0 + .2, mid - .018], [x + .018, y - .06, mid + .018], DARK, { skip: 'yY' }); } else { const x = (a + c) / 2; s.box([x - .035, y - .07, e], [x + .035, y, f], DARK, { bevel: .01 }); for (let z = e + .06; z < f; z += .27) s.box([x - .018, y0, z - .018], [x + .018, y - .06, z + .018], DARK, { skip: 'yY' }); } }
  for (const [[a, y0], [c, y1], z] of SLOPES) { s.tube([[a, y0 + 1, z], [c, y1 + 1, z]], .04, DARK, 7, true); s.tube([[a, y0 + .12, z], [c, y1 + .12, z]], .028, DARK, 6, true); for (let i = 0; i <= 20; i++) { const t = i / 20, x = a + (c - a) * t, y = y0 + (y1 - y0) * t, w = i % 20 ? .016 : .045; s.box([x - w, y + (i % 20 ? .12 : -.1), z - w], [x + w, y + (i % 20 ? 1 : 1.12), z + w], DARK, i % 20 ? { skip: 'yY' } : { bevel: .01 }); } }
  s.lamp({ at: [G.x + 2.6, DECK + 3.4, FOOT.z - 1], colour: [1, .7, .4], power: 26, reach: 7, kind: 'lamp' }); s.tube([[G.x + 2.6, DECK + 3.55, FOOT.z - 1], [G.x + 2.6, G.ceiling, FOOT.z - 1]], .01, IRON, 5); turned(s, [G.x + 2.6, DECK + 3.5, FOOT.z - 1], [[.13, 0], [.05, .1], [0, .12]], IRON, 10); turned(s, [G.x + 2.6, DECK + 3.47, FOOT.z - 1], [[0, 0], [.045, .02], [0, .05]], plain([1, .74, .42], { glow: .95 }), 8);
  // its door leaf, open against the wall, a cross of her blue tape on it, a lamp over it on the street
  { const x = G.x + 2.62, z = MID + G.from - .03; s.box([x - .66, DECK + .04, z - .07], [x + .04, DECK + 2.3, z - .02], p('wood-planks', [.24, .5, .42], { grime: .6, turn: true }), { bevel: .01 }); for (const k of [-1, 1]) { const a: V3 = [x - .56, DECK + 1.35 + k * .22, z - .074], c: V3 = [x - .06, DECK + 1.35 - k * .22, z - .074]; s.quad([c[0], c[1] - .03, c[2]], [a[0], a[1] - .03, a[2]], [a[0], a[1] + .03, a[2]], [c[0], c[1] + .03, c[2]], TAPE); }
    s.box([G.x + 3.2, DECK + 2.56, z - .2], [G.x + 3.5, DECK + 2.74, z - .04], plain([1, .74, .42], { glow: .85 }), { bevel: .03 }); s.lamp({ at: [G.x + 3.35, DECK + 2.6, z - .6], colour: [1, .72, .42], power: 24, reach: 6, kind: 'lamp' }); }
  // the storey over the street: planks outside, plaster within, the floor and its boards
  for (const q of SLAB) box(s, q, GREENISH, { bevel: .02 }); for (const q of BOARDS) box(s, q, PLANK, { skip: 'y' });
  for (const [i, [a, c, d, e, f, g]] of SHELL.entries()) {
    if (i > 3) { box(s, [a, c, d, e, f, g], WALLS); continue; } const t = .03, side = i < 2;
    // (long walls are laid in pieces round their windows; the panes let light through and no eye)
    const lay = (u: number, v: number, lo: number, hi: number): void => { const [out, ins]: [Six, Six] = i === 0 ? [[a, c - t, lo, hi, u, v], [c - t, c, lo, hi, u, v]] : i === 1 ? [[a + t, c, lo, hi, u, v], [a, a + t, lo, hi, u, v]] : i === 2 ? [[u, v, lo, hi, f, g - t], [u, v, lo, hi, g - t, g]] : [[u, v, lo, hi, f + t, g], [u, v, lo, hi, f, f + t]]; box(s, out, GREENISH); box(s, ins, WALLS); };
    if (!side) { lay(a, c, d, e); continue; } let from = f; for (const [u, v] of PANES.z) { lay(from, u, d, e); lay(u, v, d, PANES.from); lay(u, v, PANES.to, e); from = v; } lay(from, g, d, e);
    for (const [u, v] of PANES.z) { const x = (a + c) / 2, n = Math.round((v - u) / .8); s.box([x - .012, PANES.from, u], [x + .012, PANES.to, v], plain([.62, .42, .2], { glow: .34 })); for (let k = 0; k <= n; k++) { const z = u + (v - u) * k / n; s.box([a - .02, PANES.from, z - .03], [c + .02, PANES.to, z + .03], DARK, { bevel: .008 }); } for (const y of [PANES.from, (PANES.from + PANES.to) / 2, PANES.to]) s.box([a - .03, y - .035, u - .05], [c + .03, y + .035, v + .05], DARK, { bevel: .008 }); }
  }
  box(s, LID, DARK); for (let z = z0 + 1.3; z < z1; z += 2.05) s.box([x0, TOP - .24, z - .1], [x1, TOP, z + .1], DARK, { bevel: .015 }); for (const x of [x0 + .04, x1 - .04]) for (const z of [z0 + .04, MID - 3.1, LOFT.door - .06]) s.box([x - .07, Y, z - .07], [x + .07, TOP, z + .07], DARK, { bevel: .01, skip: 'yY' });
  for (const [a, c, e, f] of [[x0, x1, z0, z0 + .03], [x0, x0 + .03, z0, LOFT.door], [x1 - .03, x1, z0, LOFT.door], [x0, MIDX - LOFT.half, LOFT.door - .03, LOFT.door], [MIDX + LOFT.half, x1, LOFT.door - .03, LOFT.door]] as const) s.box([a, Y, e], [c, Y + .16, f], DARK);
  // the way in: its frame, a cross of tape over it
  for (const k of [-1, 1]) s.box([MIDX + k * (LOFT.half + .05) - .05, Y, LOFT.door - .04], [MIDX + k * (LOFT.half + .05) + .05, Y + LOFT.tall + .1, LOFT.back + .04], DARK, { bevel: .01 }); s.box([MIDX - LOFT.half - .1, Y + LOFT.tall, LOFT.door - .04], [MIDX + LOFT.half + .1, Y + LOFT.tall + .1, LOFT.back + .04], DARK, { bevel: .01 });
  // racks: posts, shelves, a bar against falling out; bottles of sugar glass on the upper one
  RACKS.forEach(([x, z, turn], i) => { const { half, deep, high: h, shelves } = RACK, lo = x - deep / 2, hi = x + deep / 2; for (const a of [lo + .03, hi - .03]) for (const c of [-half + .03, 0, half - .03]) s.box([a - .03, Y, z + c - .03], [a + .03, Y + h, z + c + .03], DARK, { bevel: .006 }); for (const y of [...shelves, h]) s.box([lo, Y + y - .035, z - half], [hi, Y + y, z + half], PLANK, { bevel: .008 }); const face = turn > 0 ? hi - .02 : lo + .02; for (const y of [.42, 1.5]) s.box([face - .015, Y + y, z - half], [face + .015, Y + y + .05, z + half], DARK);
    for (let k = 0; k < 9; k++) { const c = (i % 2 ? .45 : -.98) + (k % 5) * .13, d = k < 5 ? -.1 : .1; turned(s, [x + d, Y + shelves[1], z + c], [[.038, 0], [.04, .17], [.014, .23], [.015, .3], [0, .3]], plain([[.1, .3, .16], [.34, .2, .07], [.2, .32, .34]][(k + i) % 3] as unknown as V3, { wet: .9 }), 8); } });
  // the mats, put aside at the edges of where they fall, each with a seam; and her tape: marks, ways from mark to mark, a frame for the lens, numbers as strokes
  for (const [x, z, w, d, c] of [[MIDX - 1.35, MID - 3.4, 2.4, 1.5, [.09, .17, .26]], [MIDX + 1.45, MID - .9, 2.4, 1.5, [.3, .08, .06]]] as const) { s.box([x - w / 2, Y, z - d / 2], [x + w / 2, Y + .03, z + d / 2], dyed(c, { grime: .5 }), { bevel: .012, skip: 'y' }); s.box([x - .008, Y + .03, z - d / 2], [x + .008, Y + .033, z + d / 2], CHALK, { skip: 'y' }); }
  cross(s, MIDX, z0 + 2, .26); cross(s, MIDX, LOFT.door - 2, .26); const way: readonly (readonly [number, number])[] = [[MIDX - .1, LOFT.door - 2.5], [MIDX - 1.7, MID - .7], [MIDX - .5, MID - 2.1], [MIDX + 1.7, MID - 3.2], [MIDX + .5, MID - 4.6], [MIDX, z0 + 2.5]];
  way.forEach((a, i) => { const c = way[i + 1]; if (i && c) cross(s, a[0], a[1], .13); if (!c) return; const l = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let d = .25; d < l - .3; d += .34) stripe(s, [a[0] + (c[0] - a[0]) * d / l, a[1] + (c[1] - a[1]) * d / l], [a[0] + (c[0] - a[0]) * (d + .18) / l, a[1] + (c[1] - a[1]) * (d + .18) / l]); for (let k = 0; k <= i; k++) stripe(s, [a[0] + .3 + k * .08, a[1] - .1], [a[0] + .3 + k * .08, a[1] + .1], CHALK, .03); });
  for (const [kx, kz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { const x = MIDX + kx * 2.75, z = MID - 3.1 + kz * 3.6; stripe(s, [x, z], [x - kx * .45, z], CHALK); stripe(s, [x, z], [x, z - kz * .45], CHALK); }
  // the wall behind her: every film a drone ever took of him, frame after frame, round the place where the cards hang; strings from one to another
  let n = 0; for (const y of [1.3, 1.95, 2.6]) for (const k of [-1, 1]) for (const d of [2.45, 3.35]) still(s, MIDX + k * d, Y + y, .82, .6, n++); for (let i = 0; i < 9; i++) still(s, MIDX - 3.36 + i * .84, Y + 3.3 + (i % 2) * .03, .78, .58, n++); for (let i = 0; i < 7; i++) still(s, MIDX - 2.5 + i * .84, Y + 4, .78, .58, n++);
  for (const [a, c] of [[[MIDX - 2.2, Y + 2.7], [MIDX - .8, Y + 3.1]], [[MIDX + 2.3, Y + 2.7], [MIDX + .1, Y + 3.1]], [[MIDX + .9, Y + 3.5], [MIDX - .7, Y + 3.8]]] as const) s.tube([[a[0], a[1], z0 + .03], [c[0], c[1], z0 + .03]], .005, plain([.45, .05, .03]), 4);
  // two lamps on that wall, over where the cards hang; three over the boards; one on the landing
  for (const k of [-1, 1]) { const x = MIDX + k * 1.1; s.tube([[x, Y + 4.55, z0], [x, Y + 4.75, z0 + .5], [x, Y + 4.55, z0 + .85]], .018, IRON, 6); turned(s, [x, Y + 4.38, z0 + .87], [[.13, 0], [.11, .12], [0, .17]], IRON, 10); turned(s, [x, Y + 4.36, z0 + .87], [[0, 0], [.09, .01], [0, .06]], plain([1, .86, .62], { glow: .95 }), 8); } s.lamp({ at: [MIDX, Y + 4, z0 + 1.25], colour: [1, .86, .64], power: 34, reach: 6.5, kind: 'lamp' });
  hangs(s, MIDX - 1.9, MID - 3.1, 1.35, 46); hangs(s, MIDX + 1.9, MID - 1.1, 1.35, 46); hangs(s, MIDX + 2.6, MID + 4, 2.1, 24);
  // her peg with the straw hat, a row of pegs on the landing with knee pads and two coats, and the pencil on a string beside the way in
  { const x = MIDX - 1.35, z = LOFT.door - .02; s.box([x - .2, Y + 1.72, z - .03], [x + .2, Y + 1.8, z], DARK); s.tube([[x, Y + 1.76, z - .02], [x, Y + 1.79, z - .12]], .012, IRON, 6); s.at([x, Y + 1.66, z - .05], 0, () => { cloth(s, (u, v) => { const a = u * Math.PI * 2, r = .04 + v * .24; return [Math.cos(a) * r, Math.sin(a) * r, -.13 * (1 - v)]; }, 20, 4, p('wood-planks', [1.5, 1.15, .62], { grime: .4 }), { wide: 1.2, tall: .3 }); });
    s.tube([[MIDX + 1.1, Y + 1.75, z - .02], [MIDX + 1.1, Y + 1.32, z - .03]], .004, CHALK, 4); s.tube([[MIDX + 1.1, Y + 1.32, z - .03], [MIDX + 1.1, Y + 1.16, z - .03]], .008, plain([.6, .36, .05]), 6); s.quad([MIDX + 1.5, Y + 1.2, z - .012], [MIDX + 1.24, Y + 1.2, z - .012], [MIDX + 1.24, Y + 1.58, z - .012], [MIDX + 1.5, Y + 1.58, z - .012], PAPER); }
  { const z = z1 - .02; s.box([MIDX - 3.6, Y + 1.72, z - .04], [MIDX - 1.2, Y + 1.82, z], DARK, { bevel: .01 }); for (let i = 0; i < 6; i++) { const x = MIDX - 3.4 + i * .4; s.tube([[x, Y + 1.77, z - .03], [x, Y + 1.8, z - .12]], .012, IRON, 6); if (i % 2) cloth(s, (u, v) => [x - .14 + u * .28 + Math.sin(v * 5 + i) * .02, Y + 1.77 - v * (.5 + i * .09), z - .07 - Math.sin(u * 9) * .02], 8, 5, dyed([[.1, .16, .2], [.26, .1, .07], [.24, .2, .12]][(i - 1) / 2] as unknown as V3), { wide: .3, tall: .7 }); else for (const d of [0, .1]) s.box([x - .06 + d * .3, Y + 1.5 - d, z - .12], [x + .05 + d * .3, Y + 1.66 - d, z - .06], plain([.04, .045, .05]), { bevel: .03 }); } }
}
interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number }
const flat = ([a, b, c, d, e, f]: Six): Flat => ({ x: (a + b) / 2, y: (c + d) / 2, z: (e + f) / 2, hx: (b - a) / 2, hy: (d - c) / 2, hz: (f - e) / 2 });
export const loftStops = (): Flat[] => [...hutBoxes(WELL), ...SLAB.map(flat), ...BOARDS.map(flat), ...SHELL.map(flat), flat(LID), ...STEPS.map(flat), ...railsOf().map(flat), ...RACKS.map(([x, z]) => ({ x, y: Y + RACK.high / 2, z, hx: RACK.deep / 2, hy: RACK.high / 2, hz: RACK.half }))];
