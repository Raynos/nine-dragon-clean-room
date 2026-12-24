// What is drawn and what is solid of the Tea Terraces, for the shapes' worker (src/zone/city/shapes.ts): white walls, tea bushes in rows, rooms cut into the hill, the copper pot with its water,
// the round open place on its ribs over the city. What of it comes from the art sets, the lawns and the falling water are in look.ts.
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import { painted, plain, turned } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { bamboo, cloudPine, flowerbed, hedge } from '../cloud-gardens/plants';
import { rail, railSolidUp } from '../mill-roofs/shapes';
import { BED, BUSH, DEEP, DROP, FLIGHTS, FLOOR, FOOT, LANDING, LINK, LOFT, MANY, MID, NEST, OUT, PILLARS, PINES, POND, POT, R, RILL, RINGS, ROOM, ROOMS, RUN, SIDES, TABLES, THICK, TOWER, WATER, angle, at, block, bushes, curbs, deck, door, flight, half, link, middle, on, rims, roomAt, side, slices, slope, stairRails, stood, type Deck, type Room } from './plan';

const WHITE: Paint = { scan: 'concrete-cast', tint: [2.05, 1.98, 1.82], wet: .2, grime: .3 }, LIME = plain([.86, .81, .7], { wet: .1, grime: .28 }), SLAB: Paint = { scan: 'paving-slabs', tint: [1.75, 1.6, 1.36], wet: .28, grime: .4 }, WARM: Paint = { scan: 'paving-slabs', tint: [1.9, 1.24, .86], wet: .28, grime: .4 }, EARTH: Paint = { scan: 'concrete-stained', tint: [.62, .44, .28], wet: .2, grime: .5 }, GRAVEL: Paint = { scan: 'concrete-stained', tint: [1.6, 1.45, 1.2], wet: .2, grime: .4 };
const LACQUER = painted([.36, .035, .02], { wet: .5 }), WOOD: Paint = { scan: 'wood-planks', tint: [2, 1.5, 1.05], wet: .25, grime: .3 }, DARK: Paint = { scan: 'wood-dark', tint: [1.5, 1, .7], wet: .3, grime: .35 }, CANE = plain([.62, .5, .2], { wet: .4, grime: .3 }), COPPER = plain([.78, .36, .16], { metal: 1, wet: .8 }), BRASS = plain([.75, .53, .2], { metal: 1, wet: .8 }), WATERY = plain([.3, .42, .46], { metal: .85, wet: .96, grime: 0 }), STREAM = plain([.75, .88, .92], { wet: .95, glow: .05 }), IRON: Paint = { scan: 'metal-flaking', tint: [.9, .85, .85], wet: .4, grime: .7 };
const LAMP = [1, .66, .34] as const, TINS: readonly V3[] = [[.7, .12, .06], [.85, .55, .1], [.08, .36, .3], [.75, .68, .5], [.55, .2, .32], [.14, .26, .45]], CLOTHS: readonly V3[] = [[.8, .1, .06], [.92, .62, .1], [.08, .46, .42], [.88, .42, .46], [.86, .82, .7]], PLASTER: readonly V3[] = [[.85, .6, .26], [.4, .62, .56], [.82, .48, .4], [.8, .74, .58]];
const inn = (s: Shape, d: Deck, draw: () => void): void => { s.at([d.x, d.y, d.z], d.turn, draw); };
/** a level piece whose sides follow its slice: half its length at z0 and at z1 */
const flat = (s: Shape, h0: number, h1: number, z0: number, z1: number, y: number, paint: Paint, up = true): void => { const p: V3[] = up ? [[-h1, y, z1], [h1, y, z1], [h0, y, z0], [-h0, y, z0]] : [[-h0, y, z0], [h0, y, z0], [h1, y, z1], [-h1, y, z1]]; s.quad(p[0]!, p[1]!, p[2]!, p[3]!, paint, { normal: [0, up ? 1 : -1, 0], uv: p.map(([x, , z]) => [x, z] as const) }); };

function terrace(b: Block, k: number, n: number): void {
  const s = b.walls, d = deck(k, n), h = (z: number): number => half(k, z) + .004, mid = n === middle(k), top = k === 0 && n === 4;
  inn(s, d, () => {
    if (mid) { const w = RILL + .1; for (const e of [-1, 1]) s.at([e * (h(3) + w) / 2, 0, 0], 0, () => { flat(s, (h(-.3) - w) / 2, (h(DEEP) - w) / 2, k ? -.3 : 0, DEEP, .01, SLAB); }); } else { flat(s, h(top ? -1 : -.3), h(3.05), top ? -1 : -.3, 3.05, .01, SLAB); flat(s, h(3.05), h(DEEP), 3.05, DEEP, .012, EARTH); s.box([-h(3.05), 0, 3], [h(3.05), .09, 3.1], WHITE, { bevel: .015, skip: 'y' }); }
    flat(s, h(0), h(DEEP), 0, DEEP, -THICK, LIME, false); if (k === 0) { s.box([-h(0), -1.3, -.1], [h(0), .02, .12], WHITE, { bevel: .03 }); s.box([-h(0), -1.42, -.18], [h(0), -1.2, .16], WHITE, { bevel: .03 }); }
  });
  wall(b, k, n);
}
/** the wall under a terrace's edge: its foot, its field, the band under its top, a pilaster where two slices meet */
function wall(b: Block, k: number, n: number): void {
  const s = b.walls, w = half(k, DEEP), q = roomAt(k, n), hole = q ? ROOM.wide : 0; inn(s, door({ k, n, trade: 'tea', sign: 'tea' }), () => {
    const parts: (readonly [number, number, number, number])[] = hole ? [[-w, -hole, 0, DROP], [hole, w, 0, DROP], [-hole, hole, ROOM.high, DROP]] : [[-w, w, 0, DROP]];
    for (const [x0, x1, y0, y1] of parts) { s.box([x0, y0, -.28], [x1, y1, 0], LIME, { skip: 'y' }); if (!y0) s.box([x0, 0, 0], [x1, .5, .07], WHITE, { bevel: .015, skip: 'yz' }); }
    s.box([-w, DROP - .34, 0], [w, DROP - .16, .1], WHITE, { bevel: .02, skip: 'z' }); s.box([-w, DROP - .16, -.05], [w, DROP + .02, .17], WHITE, { bevel: .02 }); s.box([w - .16, 0, -.05], [w + .16, DROP - .3, .1], WHITE, { bevel: .02, skip: 'yz' });
  });
  if (q) room(b, q); else if (n !== middle(k) && (n * 2 + k) % 5 < 3) b.at(on(deck(k, n), 0, DEEP + .1, .05), deck(k, n).turn, () => b.draw('climber', [0, 0, 0], 0, { seed: n * 3 + k * 7 + (n % 2), wide: w * 1.5, high: 1.3 + (n * 7 + k) % 3 * .6 }));
}
/** a room in the hill: plaster in a warm colour, a floor of boards, shelves to the ceiling, a counter one can walk round, and what its trade needs */
function room(b: Block, q: Room): void {
  const s = b.walls, i = ROOMS.indexOf(q), { wide: w, deep, high, counter } = ROOM, tint = PLASTER[i % 4]!, own = plain(tint, { grime: .3 }); b.at(on(door(q), 0, 0), door(q).turn, () => {
    s.quad([-w, 0, -deep], [w, 0, -deep], [w, high, -deep], [-w, high, -deep], own); s.quad([-w, 0, 0], [-w, 0, -deep], [-w, high, -deep], [-w, high, 0], own); s.quad([w, 0, -deep], [w, 0, 0], [w, high, 0], [w, high, -deep], own); flat(s, w, w, -deep, .1, .022, WOOD); flat(s, w, w, -deep, 0, high, DARK, false);
    s.box([-w - .1, -.2, -deep - .1], [w + .1, high + .15, -deep - .02], LIME, {}); for (const e of [-1, 1]) s.box([e * (w + .06) - .04, -.2, -deep], [e * (w + .06) + .04, high + .15, -.28], LIME, { skip: 'zZ' }); s.box([-w, high + .02, -deep], [w, high + .14, -.28], LIME, { skip: 'zZxX' });
    for (const e of [-1, 1]) s.box([e * (w - .06) - .09, 0, -.2], [e * (w - .06) + .09, high, .1], LACQUER, { bevel: .015, skip: 'y' }); s.box([-w, high - .24, -.2], [w, high, .12], LACQUER, { bevel: .015 }); for (let z = -.8; z > -deep; z -= .9) s.box([-w, high - .16, z - .06], [w, high, z + .06], DARK, { skip: 'YxX' });
    // shelves on the back wall and on one side, full of tins, jars or bales
    for (const y of [.75, 1.25, 1.75, 2.25]) { s.box([-w, y - .04, -deep], [w, y, -deep + .36], DARK, { skip: 'zxX' }); for (let x = -w + .16, j = 0; x < w - .1; x += .27, j++) { const c = TINS[(j * 5 + Math.round(y * 4) + i * 3) % 6]!, t = .19 + (j * 7 + i) % 3 * .045, p = plain(c, { wet: .4, grime: .3 }); if ((j + i + Math.round(y * 2)) % 7 === 0) continue; if ((i + j) % 2) turned(s, [x, y, -deep + .19], [[.085, 0], [.1, t * .5], [.07, t], [0, t + .02]], p, 8); else s.box([x - .09, y, -deep + .08], [x + .09, y + t, -deep + .29], p, { bevel: .012, skip: 'y' }); } }
    s.box([-w + .9, 0, -counter - .3], [w, .88, -counter + .25], WOOD, { bevel: .015, skip: 'y' }); s.box([-w + .85, .88, -counter - .36], [w, .94, -counter + .31], LACQUER, { bevel: .015 });
    for (let j = 0; j < 4; j++) { const x = -w + 1.25 + j * .55, c = plain(TINS[(j + i * 2) % 6]!, { wet: .5 }); if (q.trade === 'taste' || q.trade === 'tea') { turned(s, [x, .94, -counter], [[.05, 0], [.1, .06], [.08, .13], [.03, .15], [0, .17]], c, 10); s.tube([[x + .08, 1.0, -counter], [x + .15, 1.03, -counter], [x + .17, 1.09, -counter]], .014, c, 5); } else turned(s, [x, .94, -counter], [[.09, 0], [.16, .07], [.17, .08], [0, .1 + .05 * (j % 2)]], c, 10); }
    // on the open side of the room: a dryer's trays, a potter's rack, a cutter's bales, or a bench
    if (q.trade === 'dry' || q.trade === 'herbs') for (const y of [.5, .95, 1.4, 1.85]) { s.box([w - .75, y - .03, -1.5], [w - .02, y, -.35], CANE, { bevel: .01 }); s.box([w - .7, y, -1.45], [w - .07, y + .05, -.4], plain(y % 1 > .6 ? [.18, .25, .06] : [.4, .28, .1], { grime: .5 }), { bevel: .02, skip: 'y' }); }
    else { s.box([w - .5, .4, -1.6], [w - .02, .46, -.35], DARK, { bevel: .015 }); for (const z of [-1.5, -.45]) s.box([w - .45, 0, z - .04], [w - .07, .4, z + .04], DARK, { skip: 'yY' }); }
    for (const x of [-.75, .75]) { turned(s, [x, high - .72, -1.05], [[.08, 0], [.19, .1], [.21, .2], [.17, .32], [.07, .4]], plain(i % 2 ? [1, .55, .16] : [1, .26, .08], { glow: .3 }), 12); s.tube([[x, high - .32, -1.05], [x, high, -1.05]], .008, IRON, 3); }
    s.lamp({ at: [0, high - .55, -1.1], colour: LAMP, power: 24, reach: 7, kind: 'room' });
    b.draw('board', [0, high + .08, .11], 0, { seed: 11 + i, wide: 2.6, high: .55, sign: q.sign, open: true });
  });
  // a sun-cloth over the door
  const d = door(q); b.at(on(d, 0, 0), d.turn, () => { const c = CLOTHS[i % 5]!, z1 = 1.55, n = 10, sag = (x: number): number => .05 * Math.sin((x / w + 1) * Math.PI * 2.5); for (let j = 0; j < n; j++) { const x0 = -w - .1 + (2 * w + .2) * j / n, x1 = x0 + (2 * w + .2) / n, tint = (j % 2 ? CLOTHS[4]! : c) as V3, p = plain(tint, { grime: .2 }), a: V3 = [x0, 2.62 + sag(x0), z1], e: V3 = [x1, 2.62 + sag(x1), z1], f: V3 = [x1, 3.62, .12], g: V3 = [x0, 3.62, .12]; s.quad(a, e, f, g, p); s.quad(e, a, g, f, p); s.box([x0, 2.4 + sag(x0), z1 - .01], [x1, 2.63 + sag(x0), z1 + .01], p, {}); } for (const e of [-1, 1]) { s.tube([[e * (w + .1), 2.62, z1], [e * (w + .1), 1.9, .1]], .022, LACQUER, 5); } s.tube([[-w - .12, 2.62, z1], [w + .12, 2.62, z1]], .024, LACQUER, 6, true); });
}
function stairs(s: Shape): void {
  for (const f of FLIGHTS) inn(s, flight(f), () => {
    const n = 24, run = 2 * RUN / n; for (let i = 0; i < n; i++) { const x = f.up * (-RUN + run * (i + .5)), y = DROP * (i + 1) / n; s.box([x - run / 2, 0, -.05], [x + run / 2, y, OUT[1]], i % 2 ? WHITE : { ...WHITE, tint: [1.9, 1.82, 1.66] }, { skip: 'yz' }); s.box([x - run / 2 - .02, y - .035, 0], [x + run / 2 + .02, y + .006, OUT[1] + .03], WARM, { skip: 'yz' }); }
    const a = f.up * RUN, c = f.up * (RUN + LANDING); s.box([Math.min(a, c), 0, -.05], [Math.max(a, c), DROP - .01, OUT[1]], LIME, { skip: 'yz' }); s.box([Math.min(a, c) - .03, DROP - .15, -.3], [Math.max(a, c) + .03, DROP + .014, OUT[1] + .04], WARM, { bevel: .015, skip: 'z' });
  });
  for (const [a, b] of stairRails()) rail(s, a, b);
}
/** a white balustrade, pierced: posts, a foot, a hand rail, and between them panes of upright bars */
function fence(s: Shape, a: V3, b: V3): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 2.1)), step = long / n; if (long < .3) return;
  s.at([...a], Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 180 / Math.PI, () => {
    s.box([0, 0, -.11], [long, .16, .11], WHITE, { skip: 'yxX' }); s.box([-.05, .9, -.13], [long + .05, 1.04, .13], WHITE, { bevel: .025 }); for (let i = 0; i <= n; i++) s.box([i * step - .13, 0, -.14], [i * step + .13, 1.1, .14], WHITE, { bevel: .015, skip: 'y' });
    for (let i = 0; i < n; i++) for (let k = 1; k < 7; k++) { const x = (i + k / 7) * step; s.box([x - .045, .16, -.045], [x + .045, .9, .045], k % 2 ? WHITE : LACQUER, { skip: 'yY' }); }
  });
}
/** the round open place: bands of stone round its bed, its rim, and the ribs that hold it out over the city */
function place(s: Shape): void {
  const step = 360 / SIDES, bands = [[R[4], 8.6, SLAB], [8.6, 8.1, WHITE], [8.1, 4.4, WARM], [4.4, 4, WHITE], [4, .01, SLAB]] as const;
  for (let n = 0; n < SIDES; n++) { const t = Math.tan(step / 2 * Math.PI / 180); inn(s, side(n), () => { for (const [r0, r1, p] of bands) flat(s, r0 * t, r1 * t, R[4] - r0, R[4] - r1, .01, p); flat(s, R[4] * t, .01, 0, R[4], -THICK, LIME, false); s.box([-R[4] * t, -.9, -.14], [R[4] * t, .02, .1], WHITE, { bevel: .03 }); s.box([-R[4] * t, -1.02, -.24], [R[4] * t, -.84, .1], WHITE, { bevel: .03 }); }); }
  // ribs: from the old square's edge, in the open air, up and out under the floor
  for (const [z, x, w] of [[-14, 211, -1], [-4, 208.4, 4], [6, 207.6, 9], [16, 209, 14], [24, 212.4, 18]] as const) { const a: V3 = [233, FOOT - .2, z], line = Array.from({ length: 9 }, (_, i): V3 => { const k = i / 8; return [a[0] + (x - a[0]) * k, a[1] + (FLOOR[4] - THICK - .2 - a[1]) * Math.sin(k * Math.PI / 2) ** .8, a[2] + (w - a[2]) * k]; }); s.tube(line, .34, WHITE, 8, true); }
  for (const [t, r, k] of PILLARS) { const d = at(t, r, FOOT), up = FLOOR[k]! - THICK - FOOT; turned(s, [d.x, FOOT, d.z], [[.75, 0], [.75, .3], [.42, .5], [.4, up - 1.6], [.6, up - .7], [1.5, up]], WHITE, 12); }
}
/** The copper pot on its four red posts, as high as a house; one walks through under it */
function pot(s: Shape): void {
  inn(s, POT, () => {
    const Y = 3.5; for (const x of [-1.9, 1.9]) for (const z of [-1.35, 1.25]) { s.box([x - .34, 0, z - .34], [x + .34, .3, z + .34], WHITE, { bevel: .04, skip: 'y' }); turned(s, [x, .3, z], [[.24, 0], [.2, .1], [.2, Y - .5], [.3, Y - .3]], LACQUER, 12); } for (const z of [-1.35, 1.25]) s.box([-2.6, Y - .3, z - .17], [2.6, Y, z + .17], LACQUER, { bevel: .03 }); for (const x of [-1.9, 0, 1.9]) s.box([x - .16, Y, -1.9], [x + .16, Y + .24, 1.85], LACQUER, { bevel: .03 });
    turned(s, [0, Y + .24, 0], [[0, 0], [1.1, 0], [1.2, .12], [1.75, .6], [2.05, 1.3], [1.95, 2], [1.4, 2.6], [.98, 2.8], [.98, 2.92], [1.08, 2.96], [.9, 3.12], [.5, 3.35], [.2, 3.42], [.2, 3.55], [.34, 3.68], [.32, 3.86], [0, 4]], COPPER, 28);
    for (const y of [1.3, 2.86]) turned(s, [0, Y + .24 + y, 0], [[y < 2 ? 2.06 : 1, -.05], [y < 2 ? 2.11 : 1.05, 0], [y < 2 ? 2.06 : 1, .05]], BRASS, 28);
    // spout to the open place, handle over the top from side to side
    const neck: V3[] = [[0, Y + 1.1, 1.75], [0, Y + 1.4, 2.4], [0, Y + 2.1, 2.75], [0, Y + 2.55, 3.05], [0, Y + 2.55, 3.35]]; for (const [i, r] of [.36, .28, .22, .18].entries()) s.tube([neck[i]!, neck[i + 1]!], r, COPPER, 12, true); s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = i / 12 * Math.PI; return [Math.cos(a) * 1.35, Y + 2.7 + Math.sin(a) * 2.1, 0]; }), .11, BRASS, 9, true);
    s.tube(Array.from({ length: 8 }, (_, i): V3 => { const k = i / 7; return [0, Y + 2.5 - k * k * (Y + 2.2), 3.4 + k * .35]; }), .085, STREAM, 7);
  });
}
/** its water: a basin where it comes down, a channel over each terrace with a plank to cross it, the pond on the open place */
function water(s: Shape): void {
  for (const k of RINGS) inn(s, deck(k, middle(k)), () => {
    const z0 = k ? .05 : 4.0, w = RILL; flat(s, w, w, z0, DEEP + .12, .045, WATERY); for (const e of [-1, 1]) s.box([e > 0 ? w : -w - .14, 0, z0], [e > 0 ? w + .14 : -w, .1, DEEP + .1], WHITE, { skip: 'y' });
    if (k) for (const x of [-.45, 0, .45]) s.box([-w - .3, .06, 1.75 + x - .2], [w + .3, .13, 1.75 + x + .2], WOOD, { bevel: .012 }); else { s.box([-w, 0, z0 - .16], [w, .1, z0], WHITE, { skip: 'y' }); for (const e of [-1, 1]) for (const z of [3.2, 5]) { const h = 1.05; s.box([e * (w + .4) - .16, 0, z - .16], [e * (w + .4) + .16, h, z + .16], WHITE, { bevel: .02, skip: 'y' }); } }
  });
  const d = at(WATER, R[4] - POND.out, FLOOR[4]); inn(s, d, () => { turned(s, [0, 0, 0], [[POND.r + .3, 0], [POND.r + .3, .2], [POND.r, .22], [POND.r - .02, .06]], WHITE, 32); turned(s, [0, .1, 0], [[POND.r, 0], [0, .001]], WATERY, 32); });
}
function platform(s: Shape, d: Deck): void { inn(s, d, () => { const n = Math.round(d.hx * 2 / .3); for (let i = 0; i < n; i++) { const x = -d.hx + (i + .5) * 2 * d.hx / n; s.box([x - .14, -.06, -d.hz], [x + .14, 0, d.hz], WOOD, { bevel: .01 }); } for (const e of [-1, 1]) s.box([-d.hx - .15, -.22, e * (d.hz - .2) - .07], [d.hx + .15, -.06, e * (d.hz - .2) + .07], CANE, { bevel: .02 }); }); }
/** the drying tower: four bamboo masts, braces, two floors, and long cloths full of leaf that hang out in the sun */
function tower(s: Shape): void {
  const T = NEST.y - TOWER.y + 3; inn(s, TOWER, () => {
    const foot = (x: number, z: number, y: number): V3 => { const k = 1.72 - y / T * .5; return [x * k, y, z * k]; }; for (const x of [-1, 1]) for (const z of [-1, 1]) s.tube([foot(x, z, 0), foot(x, z, T)], .085, CANE, 8, true); for (const y of [2.9, 5.7, 8.6, 11.1, T - .2]) for (const [a, b, c, e] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]] as const) if (!(y < 3 && c === e)) s.tube([foot(a, b, y), foot(c, e, y)], .05, CANE, 6, true); for (const [y0, y1] of [[2.9, 5.7], [5.9, 8.6], [8.6, 11.1]] as const) for (const x of [-1, 1]) s.tube([foot(x, -1, y0), foot(x, 1, y1)], .035, CANE, 5);
    for (const [j, [x, y, long]] of ([[-1.1, 11, 4.6], [0, 11, 5], [1.1, 11, 4.4], [-.9, 5.6, 2.4], [.9, 5.6, 2.2]] as const).entries()) for (const f of [1, -1]) for (let i = 0; i < 6; i++) { const y0 = y - long * i / 6, y1 = y - long * (i + 1) / 6, z = (q: number): number => -1.62 - .12 * Math.sin((y - q) * 1.6 + j), c = plain(CLOTHS[j]!, { grime: .2 }), w = .46; s.quad([x - w * f, y1, z(y1)], [x + w * f, y1, z(y1)], [x + w * f, y0, z(y0)], [x - w * f, y0, z(y0)], c); }
  }); for (const d of [LOFT, NEST]) platform(s, d);
  for (const d of [LOFT, NEST]) { const { hx, hz } = d, w = hx - .05, q = hz - .05; for (const [a, b] of [[on(d, w, q), on(d, w, -q)], [on(d, w, -q), on(d, -w, -q)], [on(d, -w, -q), on(d, -w, q)]] as const) rail(s, a, b); }
  inn(s, NEST, () => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, r = 2.1, p = (k: number): V3 => [Math.cos(a + k * Math.PI / 2) * r, 2.5, Math.sin(a + k * Math.PI / 2) * r]; const c = plain(CLOTHS[i % 2 ? 1 : 0]!, { grime: .2 }); s.quad(p(1), p(0), [0, 3.6, 0], [0, 3.6, 0], c); s.quad(p(0), p(1), [0, 3.6, 0], [0, 3.6, 0], c); } });
}
function parasol(s: Shape, x: number, z: number, i: number): void { const c = CLOTHS[i % 5]!, paints = [plain([c[0] * .8, c[1] * .8, c[2] * .8]), plain(c), plain(c, { grime: .2 }), plain(CLOTHS[4]!, { grime: .2 }), plain(c, { grime: .2 })]; s.tube([[x, 0, z], [x, 2.95, z]], .035, DARK, 6, true); turned(s, [x, 0, z], [[.05, 2.72], [1.62, 2.22], [1.64, 2.28], [1.1, 2.48], [.62, 2.66], [0, 2.9]], c && paints[1]!, 14, { paints }); }
/** the flower garden between lawn and hill: its ground, the way through it, its beds */
function garden(b: Block): void {
  const s = b.walls, g = b.leaves, { u0, u1, v1, short, step } = LINK; b.at([link.x, link.y, link.z], link.turn, () => {
    const q = (x0: number, x1: number, z0: number, z1: number, y: number, p: Paint, up = true): void => { s.at([(x0 + x1) / 2, 0, 0], 0, () => { flat(s, (x1 - x0) / 2, (x1 - x0) / 2, z0, z1, y, p, up); }); }; q(u0, step, short, v1, 0, GRAVEL); q(step, u1, 0, v1, 0, GRAVEL); q(u0, u1, short, v1, -THICK, LIME, false);
    s.box([u0 - .05, -.9, short], [u0 + .06, 0, 6.2], WHITE, {}); s.box([u1 - .06, -.9, 0], [u1 + .05, 0, v1 + .05], WHITE, {}); s.box([-7.8, -.9, v1 - .06], [u1, 0, v1 + .05], WHITE, {});
    const way: readonly (readonly [number, number])[] = [[3.2, -.2], [3.1, 2.6], [.4, 4.3], [-3.6, 4.4], [-7, 5.6], [-9.4, 7.6]]; for (let i = 0; i + 1 < way.length; i++) { const [a, c] = way[i]!, [e, f] = way[i + 1]!, long = Math.hypot(e - a, f - c), n = Math.max(1, Math.round(long / .78)); for (let j = 0; j < n; j++) { const k = (j + .5) / n; s.at([a + (e - a) * k, 0, c + (f - c) * k], Math.atan2(e - a, f - c) * 180 / Math.PI, () => s.box([-.95, 0, -long / n / 2 + .03], [.95, .035, long / n / 2 - .03], (i + j) % 3 ? SLAB : WARM, { bevel: .01, skip: 'y' })); } }
    for (const [i, [x, z, t, w]] of ([[-2.4, 1.8, 10, 3], [-6, 2.4, -20, 2.6], [-9.6, 2.6, 30, 2.6], [4.4, 5.2, 80, 2.4], [-.6, 7.4, 5, 3], [-4.9, 7.7, -10, 2.2], [1.8, 6.6, 60, 1.8]] as const).entries()) flowerbed(g, 61 + i, [x, z], 0, t, w); hedge(g, s, 71, [-7.2, v1 - .6], [u1 - .6, v1 - .6], 0, .28, .6); bamboo(g, 5, { x0: u1 - .9, x1: u1 - .4, z0: .6, z1: 4 }, 0, 5.2, 9);
  });
}

export const ground = (): Solid[] => [
  ...RINGS.flatMap((k) => slices(k).flatMap((n): Solid[] => {
    const d = deck(k, n), w = half(k, DEEP), q = roomAt(k, n), v = door({ k, n, trade: 'tea', sign: 'tea' }), { wide: r, deep, high, counter } = ROOM, out = [block(on(d, 0, DEEP / 2 - .1, -THICK), d.turn, half(k, 0) + .02, THICK, DEEP / 2 + .1, 'floor')];
    if (!q) out.push(block(on(v, 0, -.15), v.turn, w, DROP - THICK, .15)); else { for (const e of [-1, 1]) out.push(block(on(v, e * (w + r) / 2, -.15), v.turn, (w - r) / 2, DROP - THICK, .15), block(on(v, e * (r + .06), -deep / 2), v.turn, .06, high, deep / 2)); out.push(block(on(v, 0, -.15, high), v.turn, r, DROP - THICK - high, .15), block(on(v, 0, -deep - .06), v.turn, r + .1, high, .06), block(on(v, 0, -deep / 2, -.25), v.turn, r + .1, .25, deep / 2 + .1, 'floor'), block(on(v, .45, -counter), v.turn, r - .45, .92, .3), block(on(v, 0, -deep + .2), v.turn, r, 2.3, .2), block(on(v, r - .3, -.95), v.turn, .3, .5, .65)); }
    return out;
  })),
  ...Array.from({ length: SIDES / 2 }, (_, n) => { const d = side(n); return block([MID.x, FLOOR[4] - THICK, MID.z], d.turn, d.hx, THICK, R[4], 'floor'); }),
  block(on(link, (LINK.u0 + LINK.u1) / 2, (LINK.v1 + LINK.short) / 2, -THICK), link.turn, (LINK.u1 - LINK.u0) / 2, THICK, (LINK.v1 - LINK.short) / 2, 'floor'),
  ...FLIGHTS.flatMap((f) => { const d = flight(f), z = OUT[1] / 2, out: Solid[] = [slope(on(d, -f.up * RUN, z), on(d, f.up * RUN, z, DROP), OUT[1]), block(on(d, f.up * (RUN + LANDING / 2), z - .15), d.turn, LANDING / 2, DROP, z + .15, 'floor')]; for (let i = 1; i < 6; i++) out.push(block(on(d, f.up * (-RUN + (i + .5) * RUN / 3), z), d.turn, RUN / 6, /* (half a metre under the steps: a stride under them, and its top is felt as a floor of its own) */ DROP * i / 6 - .5, z)); return out; }),
  ...[...rims(), ...stairRails()].flatMap(([a, b]) => railSolidUp(a, b)), ...curbs().map((c) => block(on(c.d, (c.x0 + c.x1) / 2, c.z), c.d.turn, (c.x1 - c.x0) / 2, .42, .12)), ...bushes().map((c) => block(on(c.d, (c.x0 + c.x1) / 2, c.z), c.d.turn, (c.x1 - c.x0) / 2, BUSH.high - .08, BUSH.half - .05)),
  ...[LOFT, NEST].flatMap((d) => [block([d.x, d.y - .2, d.z], d.turn, d.hx, .2, d.hz, 'floor'), ...([[d.hx - .05, d.hz - .05, d.hx - .05, .05 - d.hz], [d.hx - .05, .05 - d.hz, .05 - d.hx, .05 - d.hz], [.05 - d.hx, .05 - d.hz, .05 - d.hx, d.hz - .05]] as const).flatMap(([a, b, c, e]) => railSolidUp(on(d, a, b), on(d, c, e)))]),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => block(on(TOWER, x * 1.7, z * 1.7), TOWER.turn, .1, 3, .1))), ...[-1.9, 1.9].flatMap((x) => [-1.35, 1.25].map((z) => block(on(POT, x, z), POT.turn, .25, 3.4, .25))), block(on(POT, 0, 0, 3.5), POT.turn, 1.75, 3.2, 1.75), ...stood(),
];

export const PLAN: StreetPlan = { id: 'tea-terraces', seed: 2031, bare: true, way: slices(1).map((n) => ({ at: on(deck(1, n), 0, 2.2) as [number, number, number], free: 2 })), yard: 5, fronts: [] };
export const shapes: Shapes = () => {
  const { look, solids: _, lamps, prints } = streetShapes(PLAN, (b) => {
    const s = b.walls, g = b.leaves; for (const k of RINGS) for (const n of slices(k)) terrace(b, k, n); place(s); stairs(s); for (const [a, c] of rims()) fence(s, a, c); pot(s); water(s); tower(s); garden(b);
    for (const c of curbs()) inn(s, c.d, () => { s.box([c.x0, 0, c.z - .12], [c.x1, .36, c.z + .13], WHITE, { skip: 'yxX' }); s.box([c.x0 - .02, .36, c.z - .16], [c.x1 + .02, .44, c.z + .17], WHITE, { bevel: .015 }); });
    bushes().forEach((c, i) => { b.at([c.d.x, c.d.y, c.d.z], c.d.turn, () => { hedge(g, s, 100 + i, [c.x0, c.z], [c.x1, c.z], .01, BUSH.half, BUSH.high, i % 3 ? [.95, 1.3, .42] : [1.15, 1.4, .4], .7); }); });
    PINES.forEach((p, i) => { cloudPine(g, s, 91 + i, [p.at[0], p.at[2]], p.at[1] + (i === 6 ? BED.high - .1 : 0), p.high, p.lean, .4); });
    turned(s, [BED.x, FLOOR[4], BED.z], [[BED.r, 0], [BED.r, BED.high], [BED.r - .22, BED.high + .03], [BED.r - .25, BED.high - .1], [0, BED.high - .02]], WHITE, 28, { paints: [WHITE, WHITE, WHITE, EARTH] }); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5; flowerbed(g, 81 + i, [BED.x + Math.cos(a) * 1.02, BED.z + Math.sin(a) * 1.02], FLOOR[4] + BED.high - .12, -a * 180 / Math.PI + 90, 1.35, .4); }
    TABLES.forEach(([x, z], i) => { s.at([MID.x, FLOOR[4], MID.z], 0, () => { parasol(s, x, z, i); }); }); ([[1, 1, 0], [1, 8, 3], [2, 6, 2], [3, 0, 1], [3, 6, 4]] as const).forEach(([k, n, i]) => { inn(s, deck(k, n), () => { parasol(s, 0, 1.5, i); }); });
    // paper lanterns over the open place, from its rim to the lowest wall, and one string on the top terrace
    for (const [i, [t, u]] of ([[60, -20], [100, -40], [150, -78], [190, -100]] as const).entries()) { const a = on(at(t, R[4] - .3, FLOOR[4]), 0, 0, 3.3), c = on(at(u, R[4], FLOOR[4]), 0, .1, DROP + .7); s.tube([[a[0], FLOOR[4], a[2]], a], .05, LACQUER, 7, true); s.tube([[c[0], FLOOR[3], c[2]], c], .04, LACQUER, 6, true); lanterns(s, a, c, { seed: 301 + i, count: 11 }); }
    for (const [k, n] of [[0, 2], [0, 6], [0, 10], [0, 13], [1, 3], [1, 9], [2, 2], [2, 7], [3, 1], [3, 5]] as const) { const h = half(k, .4) - .3; inn(s, deck(k, n), () => { s.box([h - .13, 0, .27], [h + .13, .25, .53], WHITE, { bevel: .02, skip: 'y' }); s.tube([[h, .25, .4], [h, 2.5, .4]], .04, LACQUER, 7, true); s.box([h - .15, 2.5, .25], [h + .15, 2.86, .55], plain([1, .74, .42], { glow: .5 }), { bevel: .03 }); s.box([h - .2, 2.86, .2], [h + .2, 2.93, .6], LACQUER, { bevel: .02 }); s.lamp({ at: [h, 2.6, .6], colour: LAMP, power: 12, reach: 8, kind: 'lamp' }); }); }
   
  });
  return { look, prints, solids: [], lamps, ground: { solids: ground() } };
};
