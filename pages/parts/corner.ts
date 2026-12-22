// The street corner (rows L23, L24): every part and thing of these rows in one crooked street of the deep, framed like the approved
// picture 02b so that the two can be laid side by side. No people: they are other rows' work, and the page says so.
import * as THREE from 'three/webgpu';
import { Shape, type Paint, type V3 } from '../../src/look/parts/shape';
import * as H from '../../src/look/doors/hanging';
import { doorway, sway, type Swing } from '../../src/look/doors/doors';
import { SELLS, banner, bigNeon, front, lanterns, shopBoard, signShape, signStack, type Trade } from '../../src/look/doors/fronts';
import { GREEN, PINK, RED, TEAL, VIOLET, neonSign, wallWith, window as pane, type Hole } from '../../src/look/parts/parts';
import { ROOMS } from '../../src/look/parts/panes';
import * as K from '../../src/look/things/market';
import { LOOKS, piece, sizeOf } from '../../src/look/things/all';
import { INOX, LEAST, Rough, STEEL, WOOD, between, can, dye, p, painted, pick, plain, turned, wire } from '../../src/look/things/make';
import { wayOf } from '../../src/look/ways/ways';
import { dice } from '../../src/look/stand/street';
import type { Place } from './stage';

const DARK_WOOD = p('wood-dark', [.8, .7, .6], { wet: .6, grime: 1 });
const HALF = 4.6, HOMES = [ROOMS.kitchen, ROOMS.living, ROOMS.bedroom, ROOMS.workshop, ROOMS.corridor, ROOMS.mahjong];
interface House { /** metres down the street */ from: number; to: number; out: number; high: number; wall: string; tint: V3; trade?: Trade; open?: boolean; door?: boolean; seed: number }
const L: House[] = [
  { from: -2.5, to: 4.6, out: 0, high: 34, wall: 'tile-worn', tint: [.5, .92, .72], trade: 'noodles', open: true, seed: 41 }, { from: 4.6, to: 10, out: .35, high: 40, wall: 'concrete-stained', tint: [.8, .82, .84], trade: 'tea', open: true, seed: 22 },
  { from: 10, to: 13.4, out: -.25, high: 30, wall: 'plaster-mossy', tint: [.75, .8, .78], door: true, open: true, seed: 7 }, { from: 13.4, to: 19, out: .5, high: 46, wall: 'tile-mosaic', tint: [.75, .76, .8], trade: 'tailor', open: false, seed: 24 }, { from: 19, to: 26, out: 1.2, high: 52, wall: 'concrete-cast', tint: [.8, .82, .86], trade: 'cakes', open: true, seed: 25 }, { from: 26, to: 34, out: 2.4, high: 60, wall: 'concrete-boards', tint: [.8, .84, .9], trade: 'fish', open: true, seed: 28 },
];
const R: House[] = [
  { from: -2.5, to: 4.4, out: .1, high: 32, wall: 'concrete-boards', tint: [.78, .76, .74], trade: 'roast', open: true, seed: 33 }, { from: 4.4, to: 7.8, out: -.3, high: 38, wall: 'tile-brown', tint: [.9, .8, .75], door: true, open: false, seed: 12 }, { from: 7.8, to: 13.6, out: .3, high: 44, wall: 'concrete-stained', tint: [.8, .82, .84], trade: 'herbs', open: true, seed: 36 },
  { from: 13.6, to: 19.4, out: 0, high: 36, wall: 'tile-white', tint: [.65, .66, .64], trade: 'electric', open: true, seed: 38 }, { from: 19.4, to: 27, out: -.6, high: 56, wall: 'concrete-cast', tint: [.8, .83, .88], trade: 'hardware', open: false, seed: 31 }, { from: 27, to: 36, out: -1.8, high: 64, wall: 'concrete-stained', tint: [.8, .84, .9], trade: 'fruit', open: true, seed: 34 },
];

export function corner(): { place: Place; words: string } {
  const shapes: Record<string, Shape> = {}, movers: Place['movers'] = [], solids: [V3, V3][] = [[[-40, -1, -90], [40, -.02, 12]]], wet = new Shape();
  wet.quad([-14, 0, 8], [14, 0, 8], [14, 0, -70], [-14, 0, -70], p('paving-slabs', [.62, .64, .7], { wet: 1, grime: .5 }));
  const hangAll = (list: Swing[], x: number, z: number, turn: number, least: number): void => { const m = new THREE.Matrix4().makeRotationY(turn * Math.PI / 180).setPosition(x, 0, z); for (const g of list) { const q = least ? new Rough(least) : new Shape(); g.draw(q); if (q.triangles) movers.push({ shape: q, at: (sec, into) => { sway(g, sec, into, m); } }); } };
  const house = (h: House, side: -1 | 1, name: string): void => {
    const r = dice(h.seed * 7), W = h.to - h.from, X = side * (HALF - h.out), Z = -(h.from + h.to) / 2, turn = -side * 90, away = h.from > 17 ? LEAST.street : 0, s = away ? new Rough(away) : new Shape(), hangs: Swing[] = [], paint: Paint = p(h.wall, [...h.tint] as V3 as never, { wet: .8, grime: 1 }), fw = h.trade ? Math.min(W - .7, 4.8) : 1.2, fh = h.trade ? 2.6 : 2.5;
    s.at([X, 0, Z], turn, () => {
      wallWith(s, [-W / 2, 0, W / 2, 5.4], [[-fw / 2, 0, fw / 2, fh]], paint); // the ground floor
      for (const e of [-1, 1]) s.box([e * W / 2 - .05, 0, -5], [e * W / 2 + .05, 5.4, -.01], paint, { skip: 'yYz' }); s.box([-W / 2, 5.2, -5], [W / 2, 5.38, -.02], paint, { skip: 'Y' }); // (no slit of sky between two houses)
      if (h.trade) { const k = SELLS[h.trade]; hangs.push(...front(s, { seed: h.seed, open: !!h.open, wide: fw, trade: h.trade })); if (h.from > 0) s.at([0, 3.0, 0], 0, () => shopBoard(s, k.word, { wide: fw, seed: h.seed, tall: .66, lit: h.open })); }
      else hangs.push(...doorway(s, { seed: h.seed, open: !!h.open, wide: 1.2, hall: true }));
      // storeys over it, each its own box, some pushed out over the street
      const bays = Math.max(1, Math.round(W / 2.7)), B = W / bays; for (let y = 5.4, f = 0; y < h.high; y += 3, f++) {
        const far = h.from + y > 24, low = h.from + y > 15, push = f === 0 ? 0 : pick(r, [0, 0, .35, .7, .9]) * (y > 26 ? 1.4 : 1), t = low && !away ? new Rough(far ? LEAST.far : LEAST.street) : s, wall = r() < .3 ? p(pick(r, ['concrete-boards', 'metal-sheet', 'plaster-mossy', 'tile-worn', 'wood-planks']), [.7, .74, .76], { wet: .8, grime: 1 }) : dye(paint, between(r, .75, 1.1));
        const draw = (): void => { const holes: Hole[] = []; for (let i = 0; i < bays; i++) if (r() < .9) { const w = between(r, 1.1, Math.min(1.9, B - .5)), a = -W / 2 + B * (i + .5) - w / 2; holes.push([a, y + .85, a + w, y + between(r, 2.1, 2.45)]); }
          t.at([0, 0, push], 0, () => { wallWith(t, [-W / 2, y, W / 2, y + 3], holes, wall, .16); for (const e of [-1, 1]) { const a: V3 = [e * W / 2, y, 0], b: V3 = [e * W / 2, y, -push - .6]; t.quad(e > 0 ? a : b, e > 0 ? b : a, e > 0 ? [b[0], y + 3, b[2]] : [a[0], y + 3, 0], e > 0 ? [a[0], y + 3, 0] : [b[0], y + 3, b[2]], wall); } t.box([-W / 2 - .06, y - .16, -push - .3], [W / 2 + .06, y, .1], p('concrete-cast', [.7, .72, .74], { wet: .9, grime: 1 }), { skip: 'z' });
            for (const [a, b, c, d] of holes) { const lit = r() < .6 ? between(r, .8, 1.7) : 0, cx = (a + c) / 2; pane(t, { at: [a, b], wide: c - a, tall: d - b, lit, room: pick(r, HOMES), sill: !far, tint: pick(r, [[1.2, 1.25, 1.15], [1, .75, .6], [.8, .8, .85]]) }); const o = { seed: Math.floor(r() * 999), far: low }, q = r(), HW = c - a + .3;
              if (q < .24) t.at([cx, b - .12, 0], 0, () => H.cage(t, { ...o, wide: HW, tall: d - b + .25 })); else if (q < .4) t.at([cx, d + .1, 0], 0, () => H.leanTo(t, { ...o, wide: HW + .2 })); else if (q < .55) t.at([cx, b - .1, 0], 0, () => H.washing(t, { ...o, wide: HW + .3 })); else if (q < .7) t.at([cx, y + .06, 0], 0, () => H.homeBalcony(t, { ...o, wide: Math.min(B - .15, HW + .7) })); else if (q < .85) t.at([cx + .1, y + .1, 0], 0, () => H.airBox(t, o)); else if (q < .95) t.at([cx, b - .05, 0], 0, () => H.greens(t, { ...o, wide: HW })); }
            // rooms built out over the street, each with a window that looks down it at whoever comes: they are what one sees of an upper street
            if (h.from + y > 9 && r() < .62) { const w = between(r, 1.7, 2.6), D = between(r, 1, 1.9), x0 = between(r, -W / 2 + w / 2, W / 2 - w / 2), H0 = between(r, 2.2, 2.7), skin = p(pick(r, ['wood-planks', 'metal-sheet', 'concrete-boards', 'metal-flaking', 'tile-worn']), pick(r, [[.7, .74, .76], [.55, .62, .6], [.75, .6, .5]] as V3[]) as never, { wet: .8, grime: 1 }), side = turn < 0 ? 1 : -1;
              t.box([x0 - w / 2, y + .1, 0], [x0 + w / 2, y + .1 + H0, D], skin, { skip: 'z' }); t.box([x0 - w / 2 - .08, y + .1 + H0, 0], [x0 + w / 2 + .08, y + .17 + H0, D + .12], p('metal-sheet', [.6, .62, .65], { wet: .9, grime: 1 }), { skip: 'z' }); if (!far) for (const e of [-.8, .8]) t.tube([[x0 + e * w / 2, y - .7, .02], [x0 + e * w / 2, y + .1, D * .8]], .035, STEEL, 5);
              t.at([x0 + side * (w / 2 + .01), y + .85, D / 2], side * 90, () => { const g = D - .42; if (far) t.pane({ at: [-g / 2, 0, .01], wide: g, tall: 1.25, lit: r() < .85 ? between(r, 1.3, 2.2) : 0, room: pick(r, HOMES) }); else { t.pane({ at: [-g / 2, 0, .01], wide: g, tall: 1.25, lit: r() < .85 ? between(r, 1.3, 2.2) : 0, room: pick(r, HOMES) }); for (const q of [-.5, 0, .5]) t.box([q * g - .02, 0, .012], [q * g + .02, 1.25, .04], DARK_WOOD); for (const q of [-.03, .8, 1.24]) t.box([-g / 2 - .03, q, .012], [g / 2 + .03, q + .045, .045], DARK_WOOD); } }); }
            if (f % 2 && !far) t.at([0, y + .02, .1], 0, () => K.vines(t, { seed: h.seed + f, far: low, wide: W * between(r, .2, .45), drop: between(r, .6, 1.4) })); }); };
        if (t === s) draw(); else { t.at([X, 0, Z], turn, draw); shapes[`${name} ${f}`] = t; }
      }
      for (let i = 0; i < 2; i++) { const x = W * (i ? .47 : -.46), y1 = Math.min(h.high, 20); s.tube([[x, 0, .12], [x, 7 + i * 3, .12], [x - .1, 7.4 + i * 3, .3], [x - .1, y1, 1.05]], i ? .055 : .09, p('metal-flaking', [.7, .72, .74], { wet: .9, grime: .8 }), 8); }
    });
    shapes[name] = s; hangAll(hangs, X, Z, turn, away); const a = Math.min(X, side * 12), b = Math.max(X, side * 12); solids.push([[a, fh, -h.to], [b, h.high, -h.from]], [[a, 0, -h.to], [b, fh, Z - fw / 2]], [[a, 0, Z + fw / 2], [b, fh, -h.from]]);
  };
  L.forEach((h, i) => house(h, -1, `left ${i}`)); R.forEach((h, i) => house(h, 1, `right ${i}`));

  // the great signs
  const signs = new Shape(), at = (side: -1 | 1, z: number, y: number, out: number, draw: () => void): void => signs.at([side * (HALF - out), y, -z], -side * 90, draw), wood = p('wood-planks', [.55, .2, .15], { wet: .9, grime: 1 });
  at(-1, 2.5, 3.05, 0, () => bigNeon(signs, '麵', { size: 1.95, colour: RED, seed: 3, lean: 12 })); at(-1, 7.4, 3.9, .35, () => bigNeon(signs, '茶', { size: 1.15, colour: VIOLET, seed: 5, lean: 14 })); at(1, 10.4, 3.9, .3, () => bigNeon(signs, '藥', { size: 1.5, colour: PINK, seed: 6, lean: -16 }));
  at(1, 5.9, 4.2, -.3, () => signs.at([0, 0, 1.15], 82, () => neonSign(signs, '酒家', { size: .85, colour: GREEN, upright: true, both: true, power: 16, glow: .7, board: wood }))); at(1, 2.6, 3.0, .1, () => bigNeon(signs, '燒臘', { size: 1.35, colour: [1, .62, .2], seed: 8, lean: -10 }));
  at(-1, 12.8, 3.2, -.25, () => signStack(signs, [{ id: 'herbal', tall: 1.5, wide: 1.5 * signShape('herbal') }, { id: 'store', tall: .5, wide: .5 * signShape('store') }, { id: 'hot-soup', tall: 1.3, wide: 1.3 * signShape('hot-soup') }], { seed: 2 })); at(1, 14.2, 3.3, 0, () => signStack(signs, [{ id: 'wanhinglung', tall: 1.9, wide: 1.9 * signShape('wanhinglung') }, { id: 'radio-repair', tall: .45, wide: .45 * signShape('radio-repair') }], { seed: 4 }));
  at(-1, 21, 4.4, 1.2, () => bigNeon(signs, '押', { size: 1.4, colour: PINK, seed: 9, lean: 20 })); at(1, 23, 4.6, -.6, () => signs.at([0, 0, 1.2], 85, () => neonSign(signs, '旅館', { size: .9, colour: TEAL, upright: true, both: true, power: 16, glow: .7 })));
  at(1, 30, 4.4, -1.8, () => bigNeon(signs, '雀', { size: 1.5, colour: RED, seed: 10, lean: -30 })); shapes.signs = signs;

  // what stands and hangs in the street
  const things = new Shape(), put = (name: string, x: number, z: number, turn: number, y = 0): void => { const l = LOOKS.find((q) => q.name === name); if (!l) throw new Error(`no such piece: ${name}`); things.at([x, y, z], turn, () => l.draw(things, dice(Math.round((x + 9) * 31 + (z + 40) * 17)), sizeOf(l) as never)); };
  things.at([-2.95, 0, -1.55], 0, () => { // the noodle table, with the pot the picture has on it
    for (let i = 0; i < 4; i++) things.box([-.62 + i * .31, .72, -1.3], [-.62 + (i + 1) * .31 - .008, .775, 1.35], dye(WOOD, 1 + (i % 3) * .15), { bevel: .008 }); for (const x of [-.52, .5]) for (const z of [-1.15, 1.2]) things.box([x - .04, 0, z - .04], [x + .04, .72, z + .04], WOOD, { bevel: .008, skip: 'yY' });
    turned(things, [-.12, .775, -.1], [[.17, 0], [.3, .09], [.33, .2], [.35, .205], [.34, .22], [.3, .2], [.26, .13], [0, .13]], INOX, 26, { paints: [plain([.05, .05, .05], { metal: 1, wet: .7 }), INOX, INOX, INOX, INOX, INOX, plain([.42, .26, .1], { wet: 1 })] }); can(things, [-.4, .775, .55], .05, .15, WOOD, 11); for (let i = 0; i < 9; i++) things.tube([[-.4 + Math.cos(i) * .025, .8, .55 + Math.sin(i) * .025], [-.4 + Math.cos(i) * .05, 1.02, .55 + Math.sin(i) * .05]], .0045, plain([.5, .3, .14]), 4);
    K.heapOf(things, 'bowls', { seed: 0, wide: .01, deep: .01 }); things.at([.25, .775, .75], 0, () => K.heapOf(things, 'bowls', { seed: 5, wide: .4, deep: .4 })); });
  const stool = (x: number, z: number, turn: number): void => things.at([x, 0, z], turn, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) things.tube([[a * .17, 0, b * .17], [a * .11, .43, b * .11]], .022, WOOD, 4, true); for (const y of [.14]) for (const a of [-1, 1]) { things.box([-.16, y, a * .15 - .012], [.16, y + .035, a * .15 + .012], WOOD); things.box([a * .15 - .012, y, -.16], [a * .15 + .012, y + .035, .16], WOOD); } things.box([-.17, .42, -.17], [.17, .46, .17], dye(WOOD, 1.4), { bevel: .012 }); });
  stool(-2.0, -.7, 8); stool(-1.95, -1.5, -12); stool(-2.05, -2.45, 20); stool(-2.6, .4, 5); stool(3.1, -.2, 14); stool(2.95, -3.6, 40);
  things.at([-3.7, 0, -4.9], 74, () => K.stack(things, 'crates', { seed: 4, count: 5 })); things.at([3.9, 0, -5.0], -80, () => K.stack(things, 'bottles', { seed: 3, count: 4 })); things.at([-3.5, 0, -9.6], 84, () => K.stack(things, 'mixed', { seed: 8, count: 6 })); things.at([2.7, 0, -12.6], 118, () => K.handcart(things, { seed: 5, load: 'baskets' })); things.at([3.6, 0, -8.0], -92, () => K.stack(things, 'baskets', { seed: 6, count: 4 }));
  for (const [x, z, n] of [[-3.4, -11.9, 3], [3.8, -4.6, 6]] as const) things.at([x, 0, z], x < 0 ? 90 : -90, () => K.leafPot(things, { seed: n, size: .75 })); void put; void piece;
  lanterns(things, [-3.9, 3.0, .4], [-3.3, 2.95, -8.5], { seed: 2, count: 5 }); lanterns(things, [4.0, 2.95, .2], [3.6, 3.0, -9], { seed: 5, count: 5 }); lanterns(things, [-4.1, 5.6, -11.5], [4.2, 5.2, -13], { seed: 7, count: 7 });
  const post = p('wood-dark', [.9, .75, .65], { wet: .7 }); for (const [x, z] of [[-3.75, .35], [-3.55, -4.3]] as const) things.tube([[x, 0, z], [x, 3.05, z]], .05, post, 7, true);
  for (let i = 0; i < 9; i++) { const z = -2 - i * 2.7, y = 6.5 + (i * 7 % 5) * 1.6; wire(things, [-HALF + .3, y, z], [HALF - .3, y + (i % 3 - 1) * .9, z - 1.4], .55, .014 + (i % 3) * .005); } H.line(things, [-4.1, 8.6, -7], [4.3, 8.9, -8.2], { seed: 4 }); H.line(things, [-4.0, 12.6, -13], [4.4, 12.2, -14], { seed: 9 }); shapes.things = things;

  // the ways over the street, one above and behind another
  const over = (name: string, y: number, z: number, turn: number, long: number, high: number, least: number, seed: number, wide?: number): void => { const k = wayOf(name), s = least ? new Rough(least) : new Shape(); s.at([0, y, z], turn, () => { k.draw(s, dice(seed), { ...k.size, long, high, wide: wide ?? k.size.wide }); }); shapes[`${name} ${y}`] = s; };
  over('cast arch with ribs', 7.4, -17, 3, 11.5, 3.2, LEAST.street, 3, 2.2); over('truss bridge', 16.2, -20, -5, 12, 2.7, LEAST.street, 4); over('covered bridge', 22.5, -29, 4, 13, 3, LEAST.street, 5); over('cast arch with ribs', 27, -37, -3, 14, 4, LEAST.far, 6, 3); over('stone bridge', 13.6, -41, 2, 14, 3.4, LEAST.far, 7); over('truss bridge', 38, -46, 5, 16, 3, LEAST.far, 8);
  // a string of lamps along the edge of each way, and a glow under it, so that one reads behind another
  const edge = new Shape(); for (const [y, z, long, turn] of [[7.4 + 3.25, -15.8, 9, 3], [16.2, -18.9, 9.5, -5], [13.6 + 3.4, -39.6, 11, 2], [27 + 4, -35.4, 11, -3]] as const) edge.at([0, y, z], turn, () => { for (let i = 0; i < 6; i++) { const x = -long / 2 + long * (i + .5) / 6; edge.box([x - .05, .02, 0], [x + .05, .16, .06], plain([1, .55, .2], { glow: .9 })); } for (const x of [-long / 4, long / 4]) edge.lamp({ at: [x, -.3, .8], colour: [1, .55, .24], power: 34, reach: 11, kind: 'lamp' }); }); for (const [x, y, z, c] of [[-2.5, 5, -31, [1, .2, .45]], [3, 7, -36, [.2, .8, 1]], [-3, 9, -40, [1, .5, .2]], [2, 3, -42, [1, .3, .5]]] as const) edge.lamp({ at: [x, y, z], colour: c, power: 70, reach: 15, kind: 'sign' }); shapes['lamps of the ways'] = edge;
  shapes['rail over the arch'] = (() => { const s = new Rough(LEAST.street); for (const q of [-1, 1]) s.at([0, 10.76, -17 + q * 1.05], 3, () => { wayOf('pipe rail').draw(s, dice(q + 3), { long: 9.4, wide: .3, high: 1.1 }); }); return s; })();

  // the end of the street, where it bends out of sight: towers, one behind another, of walls and lit windows
  const end = new Rough(LEAST.far), r = dice(77); for (const [x, z, w, h, turn] of [[-7, -44, 9, 60, 32], [6.5, -48, 11, 76, -26], [-3, -62, 12, 96, 10], [8, -70, 14, 118, -14], [-12, -72, 14, 130, 18], [0, -84, 20, 150, 0]] as const) end.at([x, 0, z], turn, () => { const c = p(pick(r, ['concrete-cast', 'concrete-stained', 'concrete-boards']), [.75, .8, .88], { wet: .5, grime: 1 }), n = Math.round(w / 2.6), B = w / n; for (let y = 0; y < h; y += 3) { const o = between(r, 0, 1.1); end.box([-w / 2 - r() * .4, y, -4], [w / 2 + r() * .4, y + 2.9, o], dye(c, between(r, .7, 1.1)), { skip: 'zy' }); for (let i = 0; i < n; i++) { const X = -w / 2 + B * (i + .5), lit = r() < .6 ? between(r, 1.2, 2) : 0; end.pane({ at: [X - .6, y + .8, o + .02], wide: 1.2, tall: 1.4, lit, room: pick(r, HOMES) }); if (r() < .4) end.box([X - .95, y + .5, o], [X + .95, y + (r() < .5 ? .95 : 2.5), o + .7], dye(c, between(r, .4, .8)), { skip: 'z' }); } } });
  solids.push([[-11.5, 0, -52], [-2.5, 60, -44]], [[1, 0, -56], [12, 76, -48]], [[-9, 0, -70], [3, 96, -62]], [[1, 0, -78], [15, 118, -70]]); for (const [y, z] of [[10.6, -17], [16.2, -20], [22.5, -29], [27, -37], [13.6, -41]] as const) solids.push([[-7, y - .4, z - 1.3], [7, y + .3, z + 1.3]]);
  shapes.end = end; void STEEL; void painted; void banner;
  const near = Object.entries(shapes).reduce((n, [, s]) => n + s.triangles, 0);
  return { words: `Doorways, fronts, signs, hanging things, goods, bridges, all in one place. ${near.toLocaleString('en')} triangles in ${Object.keys(shapes).length} pieces. People, steam and rain belong to other rows and are not here.`, place: { shapes, movers, wet, solids, haze: true, hour: 16.8, exposure: 1.2, spots: { picture: { eye: [.1, .95, 3.4], at: [.15, 4.1, -9], fov: 62 }, left: { eye: [.6, 1.6, 1.2], at: [-4, 1.9, -3], fov: 62 }, right: { eye: [-.6, 1.6, -.5], at: [4, 1.8, -5], fov: 62 }, along: { eye: [1.4, 1.65, -5], at: [-1.5, 2.6, -16], fov: 60 }, high: { eye: [1.5, 9, 2], at: [-1, 6, -14], fov: 60 } } } };
}
