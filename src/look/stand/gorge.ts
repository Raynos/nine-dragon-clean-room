// A deep street for judging depth, haze and light, framed like the approved picture 02b: shops near, then a dozen layers of
// walls, windows and bridges, each farther back and higher. A test ground: not the city, and not a plan of it.
import { ROOMS } from '../parts/panes';
import { GOLD, GREEN, PINK, RED, TEAL, VIOLET, WARM, arch, awning, balcony, coveredBridge, hangSign, lantern, neonSign, rail, shop, stool } from '../parts/parts';
import type { Paint, Shape, V3 } from '../parts/shape';
import type { Steam } from '../parts/steam';
import { BAY, dice, house, type Kind, type RGB, type Spot } from './street';

export type Box = readonly [low: V3, high: V3];
/** half the street, how far the shops go, and how high they stand */
const HALF = 6.4, SHOPS = 5, FLOORS = 2, TALL = 3.7 + FLOORS * 2.95, NEAR = 6, LAYERS = 11, STEP = 15;
const BACK = NEAR - SHOPS * BAY;

export const GORGE_SPOT: Spot = { eye: [.6, 1.45, 3.4], yaw: 1, pitch: 14, fov: 66 };

interface Block { side: 1 | -1; x: number; z0: number; z1: number; high: number; seed: number }
/** The far walls step in and out by turns, so that every second front shows its windows, and rise as they go back. */
const BLOCKS: Block[] = (() => {
  const r = dice(77), out: Block[] = [];
  for (let i = 0; i < LAYERS; i++) for (const side of [-1, 1] as const) out.push({ side, x: 7.6 + ((i + (side > 0 ? 1 : 0)) % 2) * 4.6 + i * .35 + r() * 1.6, z0: BACK - i * STEP, z1: BACK - (i + 1) * STEP, high: 40 + i * 5 + r() * 24, seed: i * 2 + (side > 0 ? 1 : 0) });
  return out;
})();
/** The gorge bends: what closes the view is more city, wall behind wall, each higher than the one before. */
const ENDS = [{ x: -13, wide: 24, z: BACK - 7 * STEP, high: 46 }, { x: 15, wide: 26, z: BACK - 8.5 * STEP, high: 60 }, { x: -4, wide: 56, z: BACK - LAYERS * STEP, high: 84 }, { x: 24, wide: 60, z: BACK - (LAYERS + 3) * STEP, high: 112 }] as const;
interface Way { z: number; y: number; kind: 'arch' | 'covered' }
const WAYS: Way[] = (() => {
  const r = dice(5), out: Way[] = [{ z: -24, y: 13, kind: 'arch' }];
  for (let i = 0; i < LAYERS; i++) for (let k = 0; k < 1 + (i & 1); k++) out.push({ z: BACK - i * STEP - 2 - r() * 11, y: 16 + k * 21 + r() * 12 + i * 2.2, kind: r() < .24 ? 'covered' : 'arch' });
  return out;
})();

/** What stands in the way of light: walls, bridges and the ground. Low corner and high corner, metres. */
export const GORGE_BOXES: Box[] = [
  [[-HALF - 14, 0, BACK], [-HALF, TALL, NEAR]], [[HALF, 0, BACK], [HALF + 14, TALL, NEAR]],
  ...BLOCKS.map((b): Box => b.side < 0 ? [[-b.x - 22, 0, b.z1], [-b.x, b.high, b.z0]] : [[b.x, 0, b.z1], [b.x + 22, b.high, b.z0]]),
  ...ENDS.map((e): Box => [[e.x - e.wide / 2, 0, e.z - 12], [e.x + e.wide / 2, e.high, e.z]]),
  ...WAYS.map((w): Box => [[-16, w.y - .7, w.z - 1.4], [16, w.y + .4, w.z + 1.4]]),
  [[-40, -1, BACK - LAYERS * STEP], [40, 0, 12]],
];

const SKINS: [string, RGB][] = [['concrete-stained', [.62, .66, .7]], ['concrete-cast', [.6, .64, .7]], ['plaster-mossy', [.56, .6, .6]], ['concrete-boards', [.62, .65, .7]]];

const LIT: RGB[] = [[1.5, .92, .46], [1.5, 1, .55], [1.45, 1.08, .7], [1.5, .8, .36], [.8, 1.15, 1.4]];
/**
 * One far wall: every home is a box of its own, stuck out by 0 to 1.2 m, with a roof, a cage or a box on its front and one to
 * three windows of uneven size. `toEye` is the end of the wall (-1 or 1 along x) that faces those who walk up the street.
 */
function farWall(s: Shape, wide: number, high: number, seed: number, near: boolean, toEye: -1 | 0 | 1): void {
  const r = dice(seed + 400), skin = SKINS[Math.floor(r() * SKINS.length)], paint: Paint = { scan: skin[0], tint: skin[1], wet: .6, grime: 1 }, h = wide / 2, floor = 2.65, bays = Math.max(2, Math.round(wide / 2.3)), w = wide / bays;
  s.quad([-h, 0, 0], [h, 0, 0], [h, high, 0], [-h, high, 0], paint);
  const windowAt = (x: number, y: number, z: number, wd: number, tl: number, right?: V3): void => s.pane({ at: [x, y, z], right, wide: wd, tall: tl, room: Math.floor(r() * 8), lit: r() < .8 ? .7 + r() * 1.5 : 0, colour: LIT[Math.floor(r() * LIT.length)] });
  for (let y = 3.2, f = 0; y < high - 2; y += floor, f++) for (let b = 0; b < bays; b++) {
    const x = -h + b * w, out = r() < .22 ? .06 : .3 + r() * .95, x0 = x + r() * .22, x1 = x + w - r() * .22, y0 = y + r() * .16, y1 = y + floor - .12 - r() * .3, q = r();
    const coat: Paint = r() < .5 ? paint : { scan: ['metal-sheet', 'plaster-mossy', 'roof-tin', 'wood-planks', 'concrete-dark'][Math.floor(r() * 5)], tint: [.56, .6, .64], wet: .7, grime: 1 };
    s.box([x0, y0, 0], [x1, y1, out], coat, { skip: 'z' });
    if (q < .4) s.box([x0 - .14, y1, 0], [x1 + .14, y1 + .06, out + .3], { scan: 'roof-tin', tint: [.8, .9, 1], wet: 1, grime: .8 }, { skip: 'z' });
    const n = r() < .4 ? 1 : 2, step = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const wd = step * (.45 + r() * .38), tl = .7 + r() * .75; windowAt(x0 + step * i + (step - wd) / 2, y0 + .6 + r() * .25, out + .012, wd, tl); }
    // the side that looks down the street has its window too: seen along a wall, those are the ones that show
    if (toEye && out > .72) { const wd = out - .28; windowAt(toEye < 0 ? x0 - .012 : x1 + .012, y0 + .65, toEye < 0 ? .16 : out - .12, wd, .7 + r() * .6, toEye < 0 ? [0, 0, 1] : [0, 0, -1]); }
    if (near && q > .62) s.box([x0 + .3, y0 + .02, out], [x0 + 1.05, y0 + .5, out + .4], { scan: 'metal-sheet', tint: [1, 1, .95], wet: .8, grime: 1 }, { skip: 'z' });
    else if (near && q > .46) s.at([(x0 + x1) / 2, y0, out], 0, () => balcony(s, { wide: (x1 - x0) * .85, out: .6, kind: q > .54 ? 'cage' : 'rail', plants: q > .58 ? 2 : 0, seed: f * 7 + b }));
  }
  // the street floor is shops, side by side, open to the street: one band of warm light to the very back
  for (let b = 0; b < Math.round(wide / 3.6); b++) {
    const w3 = wide / Math.round(wide / 3.6), x = -h + b * w3; if (r() < .16) continue;
    const room = [ROOMS.roast, ROOMS.goods, ROOMS.tea, ROOMS.tailor, ROOMS.noodleShop][Math.floor(r() * 5)], cloth = ([[.8, .22, .18], [.5, .5, .46], [.35, .45, .4], [.85, .5, .3]] as RGB[])[Math.floor(r() * 4)];
    if (near) s.at([x + w3 / 2, 0, .8], 0, () => { shop(s, { wide: w3 - .3, high: 2.7, room, lit: 1, front: ['tile-brown', 'wood-dark', 'tile-white'][Math.floor(r() * 3)] }); s.at([0, 3.05, 0], 0, () => awning(s, { wide: w3 - .1, out: 1.2, drop: .4, tint: cloth })); });
    else { s.pane({ at: [x + .15, .1, .06], wide: w3 - .3, tall: 2.6, room, lit: .8 + r() * .5 }); s.box([x + .15, 0, .06], [x + w3 - .9, .95, .6], { scan: 'wood-dark', tint: [.8, .7, .6], wet: .4 }, { skip: 'yz' }); const c: Paint = { scan: 'plaster-pink', tint: cloth, wet: 1 }; s.quad([x, 2.7, 1.2], [x + w3, 2.7, 1.2], [x + w3, 3.1, 0], [x, 3.1, 0], c); if (b % 2 === 0) s.lamp({ at: [x + w3 / 2, 2.1, 1.1], colour: WARM, power: 26, reach: 8, kind: 'room' }); }
    if (near) for (const q of [x, x + w3 - .15]) s.box([q, 0, 0], [q + .15, 3.1, .86], paint, { skip: 'yz' });
  }
  // pipes down the whole wall, and what stands on the roof
  for (let i = 0; i < 2; i++) { const x = -h + wide * (.15 + r() * .7); s.tube([[x, 0, 1.2], [x, high, 1.2]], .08 + r() * .07, { scan: 'metal-flaking', tint: [.7, .7, .72], wet: .9, grime: .8 }, 6); }
  s.box([-h, high, -3], [h, high + .9, .2], paint, { skip: 'y' });
  for (let i = 0; i < 3; i++) { const x = -h + wide * (.1 + r() * .7), t = 1.6 + r() * 4; s.box([x, high, -3], [x + 1.2 + r() * 2, high + t, -.6], { scan: ['metal-sheet', 'concrete-dark', 'roof-tin'][i], tint: [.7, .7, .7], wet: .8, grime: .8 }, { skip: 'y' }); if (i) s.tube([[x + .4, high + t, -1.4], [x + .4, high + t + 2 + r() * 2.5, -1.4]], .03, { scan: 'metal-flaking', tint: [.5, .5, .5] }, 4); }
}

/** An arched bridge from wall to wall, its deck at y = 0: rails, and a warm edge of light under the deck. */
function crossing(s: Shape, span: number, seed: number, near: boolean): void {
  const r = dice(seed + 60), rise = Math.min(4.4, span * .2), top = rise + .55, half = span / 2;
  s.at([0, -top, 0], 0, () => arch(s, { span: span - .4, rise, deep: 2.2, over: .55, foot: .4, steps: near ? 20 : 14 }));
  for (const z of [-1.05, 1.05]) rail(s, [[-half, .22, z], [half, .22, z]], { every: near ? 1.5 : 2.4, paint: { scan: 'metal-flaking', tint: [.6, .62, .66], wet: 1, grime: .5 } });
  s.box([-half, .02, 1.25], [half, .055, 1.29], { scan: 'plain', tint: [1, .66, .34], glow: .1 });
}

export function gorge(s: Shape, wet: Shape = s): void {
  const left: Kind[] = ['shop', 'shop', 'shop', 'open', 'shop'], right: Kind[] = ['shop', 'shop', 'shop', 'shop', 'closed'], full = { rich: true };
  s.at([-HALF, 0, NEAR], 90, () => house(s, SHOPS, FLOORS, 21, left, { ...full, kitchen: 2 }));
  s.at([HALF, 0, BACK], -90, () => house(s, SHOPS, FLOORS, 34, Array.from({ length: SHOPS }, (_, i) => right[(SHOPS - 1 - i) % right.length]), full));
  wet.quad([-HALF, 0, 12], [HALF, 0, 12], [HALF, 0, BACK], [-HALF, 0, BACK], { scan: 'paving-slabs', tint: [.62, .64, .7], wet: 1, grime: .55 });
  wet.quad([-24, 0, BACK], [24, 0, BACK], [24, 0, BACK - LAYERS * STEP], [-24, 0, BACK - LAYERS * STEP], { scan: 'paving-slabs', tint: [.62, .64, .7], wet: 1, grime: .55 });
  for (const x of [-HALF, HALF - .5]) s.box([x, 0, BACK], [x + .5, .12, 12], { scan: 'concrete-plain', tint: [.7, .7, .74], wet: 1, grime: .8 }, { bevel: .02, skip: 'yzZ' });

  // big single characters on brackets over the street
  const signs: [string, RGB, RGB, number, number, number, number][] = [['麵', RED, RED, -1, -5.6, 4.7, 1.75], ['茶', PINK, PINK, -1, -12.5, 4.5, 1.25], ['藥', PINK, VIOLET, 1, -14.2, 4.6, 1.35], ['酒', GREEN, GREEN, 1, -10, 5.9, 1.3], ['押', GOLD, RED, 1, -5, 4.9, 1.5], ['冰', TEAL, TEAL, -1, -15.6, 5.6, 1.2]];
  for (const [text, colour, edge, side, z, y, size] of signs) s.at([side * HALF, y, z], side < 0 ? 90 : -90, () => hangSign(s, text, { size, colour, edge, off: 1.75, turn: side < 0 ? 52 : -52, board: { scan: 'wood-planks', tint: colour === GREEN || colour === TEAL ? [.2, .34, .3] : colour === GOLD ? [.5, .34, .16] : [.42, .16, .15], wet: .9, grime: 1 } }));

  for (const b of BLOCKS) {
    const long = b.z0 - b.z1, mid = (b.z0 + b.z1) / 2, near = b.seed < 8;
    s.at([b.side * b.x, 0, mid], b.side < 0 ? 90 : -90, () => farWall(s, long, b.high, b.seed, near, b.side < 0 ? -1 : 1));
    s.at([b.side * (b.x + 11), 0, b.z0], 0, () => farWall(s, 22, b.high, b.seed + 50, near, 0));
    const r = dice(b.seed + 900);
    // signs of the far shops: bent tubes as long as one can read them, then small upright boards, dimmer with the distance
    for (let i = 0; i < 3; i++) {
      const c = [PINK, RED, TEAL, GOLD, VIOLET][Math.floor(r() * 5)], word = ['茶', '麵', '藥房', '旅館', '酒家', '冰室'][Math.floor(r() * 6)], y = 4 + r() * 8, z = b.z0 - 2 - r() * (long - 4), x = b.side * (b.x - 1.9);
      if (near) s.at([x, y, z], 0, () => { neonSign(s, word, { size: .8 + r() * .5, colour: c, upright: true, power: 9, glow: .4 }); });
      else { s.box([x - .32, y, z - .08], [x + .32, y + 1.5 + r(), z], { scan: 'metal-flaking', tint: [.3, .3, .32], wet: .8, grime: 1 }); s.box([x - .2, y + .15, z], [x + .2, y + 1.3, z + .02], { scan: 'plain', tint: c, glow: .09 }); s.lamp({ at: [x, y + 1, z + .8], colour: c, power: 14, reach: 9, kind: 'sign' }); }
    }
  }
  ENDS.forEach((e, i) => s.at([e.x, 0, e.z], 0, () => farWall(s, e.wide, e.high, 700 + i, false, 0)));
  for (const [i, w] of WAYS.entries()) {
    const at = BLOCKS.filter((b) => w.z <= b.z0 && w.z > b.z1), span = at.length ? at[0].x + at[1].x : HALF * 2, mid = at.length ? (at[1].x - at[0].x) / 2 : 0;
    if (w.kind === 'covered') s.at([mid, w.y, w.z], 0, () => coveredBridge(s, { long: span + .8, wide: 2.8, seed: i, roof: i % 2 ? 'tin' : 'tiles' }));
    else s.at([mid, w.y, w.z], 0, () => crossing(s, span + 1.2, i, w.z > -90));
    if (i) s.lamp({ at: [mid, w.y - 1.2, w.z + 1.6], colour: WARM, power: 24, reach: 10, kind: 'lamp' });
  }

  // tables in front of the noodle shop, lanterns on wires, a kerb of stools
  for (const [x, z] of [[-4.3, -1.2], [-4.1, -4.4]] as const) { s.box([x - .45, .7, z - .7], [x + .45, .76, z + .7], { scan: 'wood-planks', tint: [.8, .6, .5], wet: .7 }, { bevel: .012 }); for (const a of [-1, 1]) for (const b of [-1, 1]) s.box([x + a * .38 - .03, 0, z + b * .6 - .03], [x + a * .38 + .03, .7, z + b * .6 + .03], { scan: 'wood-dark', tint: [1.2, .7, .5], wet: .5 }, { skip: 'yY' }); for (const b of [-.35, .4]) s.at([x + .85, 0, z + b], 0, () => stool(s)); }
  const r = dice(12);
  for (let i = 0; i < 4; i++) { const z = -7 - i * 4, y = 6.2 + r() * 4, n = 14, p = (k: number): V3 => [-HALF + HALF * 2 * k / n, y - Math.sin(k / n * Math.PI) * .7, z + k * .05]; s.tube(Array.from({ length: n + 1 }, (_, k) => p(k)), .012, { scan: 'plain', tint: [.02, .02, .02] }, 4); if (i % 2 === 0) for (const k of [2, 5, 9, 12]) { const q = p(k); s.at([q[0], q[1] - .62, q[2]], 0, () => lantern(s, { size: .26 })); } }
}

/** Pots that boil in the open fronts, and drains that breathe. */
export const GORGE_STEAM: Steam[] = [
  { at: [-6.05, 1.2, -4.1], high: 2.4, wide: .8, thick: 1 }, { at: [-6.35, 1.15, -5.7], high: 2.2, wide: .5, thick: .7 }, { at: [6.3, 1.15, -4.6], high: 2.3, wide: .5, thick: .6 }, { at: [6.3, 1.15, -9.6], high: 2.4, wide: .55, thick: .7 },
  { at: [-6.3, 1.15, -14.6], high: 2.6, wide: .6, thick: .7 }, { at: [3.6, .05, -12], high: 3, wide: .7, thick: .45 }, { at: [-3.4, .05, -20], high: 3.6, wide: .9, thick: .5 }, { at: [5.4, .05, -30], high: 5, wide: 1.5, thick: .55 }, { at: [-5.5, .05, -44], high: 6, wide: 1.9, thick: .5 },
];
