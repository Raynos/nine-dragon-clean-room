// East Cliff station from the road: glazed piers, tall dirty windows with light behind them, an iron canopy with bulbs, the lit name and a clock, and
// the small hall one walks into under it. The city's own hall stays solid and is not drawn (bake.ts covers it), so everything here keeps to its boxes.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { awning, cooler, pipes, wallWith, window, type Hole } from '../../look/parts/parts';
import { BLACK, BRASS, INOX, RED_WOOD, RUB, painted, plain, turned, wire } from '../../look/things/make';
import { dice } from '../../look/stand/street';

/** the hall's box in the city: its floor lies at `y` */
export const STATION = { x0: 190.3, x1: 196.8, z0: 5, z1: 18.8, y: 251.4, mid: 11.9 } as const;
/** the piers along the road (z), as the city has them, and the doorway between two of them */
const PIERS = [5.4, 8, 10.7, 13.4, 16.1, 18.4] as const, DOOR = [10.7, 13.4] as const;
const TILE: Paint = { scan: 'tile-brown', tint: [1.35, .52, .4], wet: .7, grime: .85 }, CREAM: Paint = { scan: 'tile-white', tint: [.72, .68, .55], wet: .5, grime: .95 }, GRANITE: Paint = { scan: 'paving-granite', tint: [.62, .62, .62], wet: .8, grime: .9 }, CAST: Paint = { scan: 'concrete-stained', tint: [.72, .7, .66], wet: .7, grime: .95 }, SLATE: Paint = { scan: 'roof-tin', tint: [.42, .62, .56], wet: 1, grime: .8 }, CEILING: Paint = { scan: 'plaster-mossy', tint: [.9, .86, .74], grime: .7 }, FLOOR: Paint = { scan: 'tile-worn', tint: [1.5, 1.4, 1.25], wet: .19, grime: .8 };
const IRON = painted([.035, .085, .07], { wet: .7, grime: .7 }), BULB = plain([1, .76, .44], { glow: .75 }), GREEN: [number, number, number] = [.6, .95, .8];
const pipesUp = (s: Shape, x: number, high: number): void => s.at([x, 0, .08], 0, () => pipes(s, { from: .1, to: high, count: 2, radius: .055 }));

/** the wall that looks to the road: x runs to the south from the hall's middle, y from its floor, z out over the forecourt */
function front(s: Shape): void {
  const X = (z: number): number => z - STATION.mid, r = dice(1931), HIGH = 26.5, holes: Hole[] = [];
  PIERS.slice(1).forEach((z, i) => { const a = X(PIERS[i]!) + .32, b = X(z) - .32; if (PIERS[i] === DOOR[0]) holes.push([a, 0, b, 4.6], [a, 5, b, 6.6]); else holes.push([a + .12, 1.1, b - .12, 4.6], [a + .12, 5, b - .12, 6.6]); for (const y of [9.3, 18.4]) holes.push([a + .12, y, b - .12, y + 6.4]); });
  wallWith(s, [X(STATION.z0), 0, X(STATION.z1), HIGH], holes, CREAM, .3, CAST);
  // tall windows of many small panes. Behind some a lamp is on; the glass is so dirty that one sees no more than that
  holes.forEach(([a, y, b, Y], i) => {
    if (y === 0) return; const w = b - a, tall = Y - y, lit = y < 7 ? 1.5 : r() < .62 ? .7 + r() * .8 : .1, rows = Math.max(2, Math.round(tall / .62));
    window(s, { at: [a, y], wide: w, tall, lit, room: i % 4, panes: 4, sill: true, tint: GREEN }); for (let k = 1; k < rows; k++) s.box([a, y + tall * k / rows - .02, -.15], [b, y + tall * k / rows + .02, -.09], IRON, { skip: 'xXz' });
    if (tall > 6) for (const k of [.34, .67]) s.box([a, y + tall * k - .05, -.16], [b, y + tall * k + .05, -.04], IRON, { skip: 'xXz' });
  });
  // the piers: a granite foot, a glazed shaft, a band at each storey
  for (const z of PIERS) { const x = X(z); s.box([x - .4, -.02, -.1], [x + .4, .95, .72], GRANITE, { bevel: .04 }); s.box([x - .3, .95, -.1], [x + .3, HIGH + 7, .62], TILE, { bevel: .05 }); for (const y of [7, 16.4, 25.4]) s.box([x - .38, y, -.1], [x + .38, y + .35, .72], CAST, { bevel: .04 }); s.box([x - .36, 8.35, .1], [x + .36, 8.5, .7], CAST, { bevel: .03 }); }
  for (const y of [7.05, 16.5, 25.5]) s.box([X(STATION.z0), y, -.05], [X(STATION.z1), y + .5, .34], CAST, { bevel: .04 });
  for (const x of [-5.82, 6.05]) pipesUp(s, x, HIGH);
  for (const [x, y] of [[-3.9, 8.4], [4.3, 17.6]] as const) s.at([x, y, .3], 0, () => cooler(s));
}

/** the canopy over the forecourt on tie rods, tin on an iron frame, a scalloped edge and bulbs along it */
function canopy(s: Shape): void {
  const W = 7.5, y = 7.82, O = 3.35; for (let i = 0; i <= 6; i++) { const x = -W + 2 * W * i / 6; s.box([x - .05, y - .1, 0], [x + .05, y + .06, O], IRON, { bevel: .01 }); s.tube([[x, y, O * .86], [x, y + 3.1, .3]], .022, IRON, 5); s.tube([[x, y - .06, O * .6], [x, y - .5, O * .32], [x, y - 1.25, .3]], .035, IRON, 6); }
  s.quad([-W, y + .07, O], [W, y + .07, O], [W, y + .3, 0], [-W, y + .3, 0], SLATE); s.quad([-W, y + .28, 0], [W, y + .28, 0], [W, y + .05, O], [-W, y + .05, O], { ...IRON, grime: .9 }); s.box([-W - .04, y - .16, O - .03], [W + .04, y + .24, O + .05], IRON, { bevel: .015 });
  const n = 46; for (let i = 0; i < n; i++) { const x = -W + 2 * W * (i + .5) / n, h = i % 2 ? .3 : .2; s.box([x - W / n + .012, y - .16 - h, O], [x + W / n - .012, y - .16, O + .02], painted([.2, .05, .035], { grime: .8 }), { skip: 'zY' }); }
  for (let i = 0; i < 12; i++) { const x = -W + 2 * W * (i + .5) / 12; s.tube([[x, y - .1, O - .35], [x, y - .24, O - .35]], .02, BLACK, 5); turned(s, [x, y - .4, O - .35], [[0, 0], [.045, .015], [.065, .07], [.045, .13], [.025, .17]], BULB, 8); }
  for (const x of [-5, 0, 5]) s.lamp({ at: [x, y - .75, O - .3], colour: [1, .74, .42], power: 46, reach: 9, kind: 'lamp' });
  for (const [up, out] of [[17.2, 2.35], [25.8, 2.35]] as const) { s.quad([-W, up, out], [W, up, out], [W, up + .45, 0], [-W, up + .45, 0], SLATE); s.quad([-W, up + .4, 0], [W, up + .4, 0], [W, up - .03, out], [-W, up - .03, out], IRON); s.box([-W, up - .14, out - .02], [W, up + .06, out + .05], IRON); for (let i = 0; i <= 5; i++) { const x = -W + .3 + (2 * W - .6) * i / 5; s.tube([[x, up, out - .1], [x, up - 1.1, .3]], .028, IRON, 5); } }
}

/** the big name on the canopy's edge, the clock over it, and the upright boards at both corners. Their faces are in signs.ts */
export const NAME = { at: [186.86, 260.47, STATION.mid] as V3, wide: 9.6, tall: 1.7 } as const, CLOCK = { at: [186.7, 262.42, STATION.mid] as V3, half: .82 } as const, BLADES = { x: 188.6, y: 262.1, z: [19.35, 4.4], wide: 1.25, tall: 4.4 } as const;
function names(s: Shape): void {
  const z = 3.43, y = 8.22, { wide: w, tall: h } = NAME; s.box([-w / 2 - .09, y - .09, z - .16], [w / 2 + .09, y + h + .09, z - .012], painted([.05, .03, .025]), { bevel: .02 });
  for (let i = 0; i <= 4; i++) { const x = -w / 2 + w * i / 4; s.tube([[x, y - .2, z - .2], [x, y + h - .1, z - .2]], .03, IRON, 5); s.tube([[x, y + h - .3, z - .2], [x, y - .1, z - 1.5]], .022, IRON, 5); }
  const c = 11.02, R = CLOCK.half; drum(s, [0, c, z - .02], R + .1, .3); for (const x of [-.5, .5]) s.tube([[x, y + h, z - .1], [x, c - .5, z - .1]], .04, IRON, 6); s.tube([[0, c + R, z - .1], [0, c + R + .5, z - .1], [0, c + R + .55, z - .1]], .03, BRASS, 6, true);
}
/** a drum that looks to +z, with a brass rim */
function drum(s: Shape, at: V3, R: number, deep: number): void {
  const n = 28, on = (i: number, q: number, z: number): V3 => { const a = i / n * Math.PI * 2; return [at[0] + Math.cos(a) * q, at[1] + Math.sin(a) * q, at[2] + z]; };
  for (let i = 0; i < n; i++) { s.quad(on(i + 1, R, -deep / 2), on(i + 1, R, deep / 2), on(i, R, deep / 2), on(i, R, -deep / 2), IRON); s.quad(on(i, R - .11, deep / 2), on(i, R, deep / 2), on(i + 1, R, deep / 2), on(i + 1, R - .11, deep / 2), BRASS); s.quad(on(i, R, -deep / 2), on(i, .01, -deep / 2), on(i + 1, .01, -deep / 2), on(i + 1, R, -deep / 2), IRON); }
}

/** the two ends of the building: the south one carries the big painting, the north one its windows */
function ends(s: Shape): void {
  const deep = STATION.x1 - STATION.x0, H = 26.5;
  s.at([STATION.x0, STATION.y, STATION.z1 + .02], 0, () => {
    const holes: Hole[] = [[4.6, 3, 5.7, 4.6], [4.6, 18.6, 5.7, 20.4], [1, 18.6, 2.1, 20.4]]; wallWith(s, [0, 0, deep, H], holes, CREAM, .3, CAST); holes.forEach(([a, y, b, Y], i) => window(s, { at: [a, y], wide: b - a, tall: Y - y, lit: [1.1, .9, 0][i]!, room: i, cage: i === 0, tint: GREEN }));
    s.box([-.1, 0, -.02], [deep, .95, .08], GRANITE, { bevel: .02 }); for (const y of [7.05, 16.5, 25.5]) s.box([-.1, y, -.02], [deep, y + .4, .22], CAST, { bevel: .03 }); pipesUp(s, 6.2, H); s.at([3, 2.9, .04], 0, () => awning(s, { wide: 2.6, out: 1.2, tint: [.3, .42, .3] }));
  });
  // three lamps on long arms light the painting
  for (const x of [1.4, 3.2, 5]) s.at([STATION.x0 + x, STATION.y + 16.3, STATION.z1], 0, () => { s.tube([[0, 0, 0], [0, .5, .7], [0, .5, 1.5], [0, .25, 1.75]], .025, IRON, 6, true); turned(s, [0, .1, 1.75], [[.26, 0], [.27, .012], [.18, .1], [.06, .2], [0, .24]], IRON, 12); turned(s, [0, .08, 1.75], [[0, 0], [.05, .02], [.05, .1]], BULB, 8); s.lamp({ at: [0, -.15, 1.75], colour: [1, .82, .58], power: 60, reach: 11, kind: 'lamp' }); });
  s.at([STATION.x1, STATION.y, STATION.z0 - .02], 180, () => {
    const holes: Hole[] = [.9, 3, 5.1].flatMap((x) => [3, 10.4, 13, 18.6, 22].map((y): Hole => [x - .5, y, x + .5, y + 1.6])); wallWith(s, [0, 0, deep, H], holes, CREAM, .3, CAST); holes.forEach(([a, y, b, Y], i) => window(s, { at: [a, y], wide: b - a, tall: Y - y, lit: i % 3 ? 0 : 1, room: i % 4, cage: i % 4 === 1, cool: i % 5 === 2, tint: GREEN }));
    for (const y of [7.05, 16.5, 25.5]) s.box([0, y, -.02], [deep + .1, y + .4, .22], CAST, { bevel: .03 });
  });
}

const BACK: Hole = [-1.2, 0, 1.2, 2.4];
/** the hall behind the doorway: tiles, columns, a lit back wall and lamps on long rods. x to the south, z towards the road from its back wall */
function inside(s: Shape): void {
  const W = 6.6, D = 6.1, H = 6.9; s.quad([-W, .012, D], [W, .012, D], [W, .012, 0], [-W, .012, 0], FLOOR); s.quad([-W, H, 0], [W, H, 0], [W, H, D], [-W, H, D], CEILING);
  const holes: Hole[] = [-4.4, 0, 4.4].map((x): Hole => [x - 1.3, 3, x + 1.3, 5.9]); wallWith(s, [-W, 0, W, H], [...holes, BACK], CREAM, .3); for (const [i, h] of holes.entries()) window(s, { at: [h[0], h[1]], wide: 2.6, tall: 2.9, lit: 1.1, room: i, panes: 5, tint: GREEN }); for (const [a, b] of [[-W, BACK[0]], [BACK[2], W]] as const) { s.box([a, 0, 0], [b, 1.35, .05], TILE, { skip: 'xXyz' }); s.box([a, 1.35, 0], [b, 1.43, .08], CAST, { bevel: .01 }); }
  // the back door, to the porters' stair that goes up to the platform
  for (const x of [BACK[0], BACK[2]]) s.box([x - .07, 0, -.32], [x + .07, BACK[3], .1], RED_WOOD, { bevel: .012 }); s.box([BACK[0] - .07, BACK[3], -.32], [BACK[2] + .07, BACK[3] + .14, .1], RED_WOOD, { bevel: .012 }); s.lamp({ at: [0, 2.9, -1.2], colour: [1, .76, .46], power: 26, reach: 7, kind: 'lamp' });
  for (const a of [-1, 1]) s.at([a * W, 0, D / 2], -a * 90, () => { s.quad([-D / 2, 0, 0], [D / 2, 0, 0], [D / 2, H, 0], [-D / 2, H, 0], CREAM); s.box([-D / 2, 0, 0], [D / 2, 1.35, .05], TILE, { skip: 'xXyz' }); });
  for (const x of [-3.31, 0, 3.31]) { s.box([x - .5, 0, 2.7], [x + .5, .3, 3.7], GRANITE, { bevel: .03 }); s.box([x - .45, .3, 2.8], [x + .45, H - .5, 3.6], TILE, { bevel: .05 }); s.box([x - .55, H - .55, 2.65], [x + .55, H, 3.75], CAST, { bevel: .04 }); } s.box([-W, H - .4, 2.6], [W, H, 3.8], CAST, { skip: 'xXY' });
  for (const x of [-4.6, 1.65, 4.6]) { s.tube([[x, H, 4.8], [x, 4.4, 4.8]], .014, BLACK, 4); turned(s, [x, 4.1, 4.8], [[.3, 0], [.31, .012], [.22, .1], [.07, .2], [.04, .3], [0, .31]], IRON, 14); turned(s, [x, 4.07, 4.8], [[0, 0], [.05, .02], [.05, .1], [.02, .15]], BULB, 8); s.lamp({ at: [x, 3.9, 4.8], colour: [1, .8, .52], power: 34, reach: 7, kind: 'lamp' }); }
  // the frame of the doorway
  for (const x of [-.86, 1.16]) s.box([x - .05, 0, D + .02], [x + .05, 4.6, D + .24], RED_WOOD, { bevel: .01 });
}

export function station(s: Shape): void {
  s.at([STATION.x0, STATION.y, STATION.mid], -90, () => { front(s); canopy(s); names(s); });
  ends(s); s.at([STATION.x1 - .1, STATION.y, STATION.mid], -90, () => inside(s));
  // the foot, clad in granite, a mat in the doorway, and the boards' frames at both corners
  const { x0, y, z0, z1 } = STATION; s.box([x0 - .46, y - 1.3, z0 - .46], [x0 + .2, y + .004, z1 + .46], GRANITE, { bevel: .04, skip: 'X' }); s.box([x0, y - 1.3, z1 + .1], [STATION.x1 + .4, y + .003, z1 + .46], GRANITE, { bevel: .04 }); s.box([x0 - .02, y + .012, DOOR[0] + .4], [x0 + .9, y + .03, DOOR[1] - .4], RUB);
  for (const z of BLADES.z) { const { x, y: Y, wide: w, tall: h } = BLADES; s.box([x - w / 2 - .06, Y - .06, z - .1], [x + w / 2 + .06, Y + h + .06, z + .1], painted([.05, .03, .025]), { bevel: .02 }); for (const k of [.12, .88]) s.box([x + w / 2, Y + h * k - .03, z - .03], [x0 + .1, Y + h * k + .03, z + .03], IRON); wire(s, [x - w / 2, Y + h, z], [x0, Y + h + 1.3, z], 0, .012, INOX, 2); }
  // up at the platform: what the city paints red, in the station's own tiles
  const X = 190.75; for (const z of [5.45, 9.9, 14.3]) s.box([X - .45, 279.1, z - .45], [X + .45, 282.8, z + .45], TILE, { bevel: .05 }); s.box([193.25, 279.1, 5], [194.15, 282.8, 5.9], TILE, { bevel: .05 });
  s.box([190.3, 282.8, 5], [191.2, 284.4, 18.3], CAST, { bevel: .04 }); s.box([191.15, 282.8, 5], [196.25, 284.4, 5.9], CAST, { bevel: .04 }); s.box([190.3, 279.1, 18.3], [196.3, 284.4, 18.8], CREAM); s.box([196.3, 279.1, 5], [196.8, 284.4, 18.8], CREAM); s.box([190.2, 277.9, 5], [196.8, 279.1, 18.8], CAST, { bevel: .04 }); s.box([190.2, 284.4, 5], [196.8, 285.4, 18.8], CAST, { bevel: .04 });
  for (const z of [7.6, 12.1, 16.4]) s.lamp({ at: [193, 281.8, z], colour: [1, .78, .5], power: 30, reach: 8, kind: 'lamp' });
}
/** The railway's portals 7, before the hall, and 6, in the drop beyond the railing: two piers and a girder each, the city's own boxes. Stained concrete cast in lifts, bands of
 *  rusty iron with their bolts, streaks of rust under them; and the steps up to the hall. A number in enamel is on every pier (signs.ts) */
const PORTAL = { x: 186, z: [6.9, -8.3], foot: 3.23, half: 1.665, low: 252, top: 269.4 } as const;
const CONCRETE: Paint = { scan: 'concrete-cast', tint: [.62, .6, .56], wet: .9, grime: 1 }, MASONRY: Paint = { scan: 'paving-blocks', tint: [.8, .74, .66], wet: .8, grime: 1 }, RUST: Paint = { scan: 'metal-flaking', tint: [.95, .5, .32], wet: .7, grime: 1 }, STREAK: Paint = { scan: 'concrete-stained', tint: [.5, .27, .15], wet: .8, grime: 1 };
/** one pier from `low` to `top`: seams every 1.45 m, a band every 5.8 m */
function shaft(s: Shape, x: number, z: number, half: number, low: number, top: number): void {
  s.box([x - half, low, z - half], [x + half, top, z + half], CONCRETE, { bevel: .12, skip: 'yY' }); const r = dice(Math.round(x * 7 + z * 13));
  for (const turn of [0, 90, 180, 270]) s.at([x, low, z], turn, () => {
    const w = half - .13; for (let y = 1.45; y < top - low - .5; y += 1.45) s.box([-w, y - .02, half - .01], [w, y + .02, half + .012], CAST, { skip: 'z' });
    for (let y = 4.6; y < top - low - 1; y += 5.8) {
      s.box([-half - .05, y, half - .05], [half + .05, y + .26, half + .05], RUST, { bevel: .015, skip: 'z' }); for (let i = 0; i < 8; i++) s.box([-w + i * w * 2 / 7 - .035, y + .095, half + .05], [-w + i * w * 2 / 7 + .035, y + .165, half + .085], IRON, { skip: 'z' });
      for (let i = 0; i < 4; i++) { const a = -w + r() * w * 1.8, b = .05 + r() * .14, l = .5 + r() * 1.6; s.quad([a + b * .3, y - l, half + .006], [a + b * .7, y - l, half + .006], [a + b, y, half + .006], [a, y, half + .006], STREAK); }
    }
  });
}
/** a riveted girder along z */
function girder(s: Shape, x: number, half: number, y0: number, y1: number, z0: number, z1: number): void {
  s.box([x - half, y0, z0], [x + half, y1, z1], RUST, { bevel: .03 }); for (const e of [-1, 1]) { s.box([x + e * half - .09, y0 - .03, z0], [x + e * half + .09, y0 + .13, z1], RUST, { bevel: .02 }); s.box([x + e * half - .09, y1 - .13, z0], [x + e * half + .09, y1 + .02, z1], RUST, { bevel: .02 }); for (let z = z0 + .2; z < z1; z += 1.5) s.box([x + e * (half + .04) - .04, y0 + .1, z - .05], [x + e * (half + .04) + .04, y1 - .1, z + .05], RUST, { skip: 'yY' }); }
}
export function portal(s: Shape): void {
  const { x, foot: F, half: H, low, top } = PORTAL;
  for (const z of PORTAL.z) {
    s.box([x - F, 249.4, z - F], [x + F, low - .3, z + F], MASONRY, { bevel: .05 }); s.box([x - F - .08, low - .3, z - F - .08], [x + F + .08, low, z + F + .08], CAST, { bevel: .05 });
    shaft(s, x, z, H, low, top); s.box([x - H - .22, low, z - H - .22], [x + H + .22, low + .9, z + H + .22], CAST, { bevel: .08 }); s.box([x - H - .2, top - .9, z - H - .2], [x + H + .2, top, z + H + .2], CAST, { bevel: .08 });
    // the side to the road: pipes, a caged ladder from the footing up, a lamp on a bracket
    s.at([x - H - .02, low, z], -90, () => { s.at([1.15, 0, 0], 0, () => pipes(s, { from: .9, to: top - low - 1, count: 3, radius: .06 })); for (const a of [-1.2, -.78]) s.box([a - .02, .2, .16], [a + .02, 16, .2], IRON); for (let y = .5; y < 16; y += .34) s.tube([[-1.2, y, .18], [-.78, y, .18]], .012, IRON, 4); for (let y = 2; y < 16; y += 3) for (const a of [-1.2, -.78]) s.box([a - .015, y, 0], [a + .015, y + .04, .18], IRON); s.tube([[.1, 4.4, 0], [.1, 4.9, .35], [.1, 4.9, .85], [.1, 4.62, .95]], .028, IRON, 6, true); turned(s, [.1, 4.3, .95], [[.3, 0], [.31, .012], [.22, .1], [.07, .2], [.04, .3], [0, .31]], IRON, 14); turned(s, [.1, 4.27, .95], [[0, 0], [.05, .02], [.05, .1], [.02, .15]], BULB, 8); s.lamp({ at: [.1, 4.1, .95], colour: [1, .76, .46], power: 46, reach: 9, kind: 'lamp' }); });
    // portal 6 comes up out of the deep: what one sees of it from the railing, and some way down
    shaft(s, 146, z, 1.651, 254.5, top); shaft(s, 146, z, 1.753, 239.6, 254.5); shaft(s, 146, z, 1.855, 224.7, 239.6); for (const [y, h] of [[254.5, 1.753], [239.6, 1.855]] as const) s.box([146 - h - .06, y - .25, z - h - .06], [146 + h + .06, y + .04, z + h + .06], CAST, { bevel: .05 }); s.box([146 - 1.9, top - .9, z - 1.9], [146 + 1.9, top, z + 1.9], CAST, { bevel: .08 });
  }
  for (const at of [x, 146]) girder(s, at, 2.1, top, 271.5, -10, 8.6);
  for (const [sx, h] of [[188.43, .28], [188.85, .56], [189.27, .84], [189.69, 1.12]] as const) s.box([sx - .24, 249.9, 10.3], [sx + .21, 250 + h, 16.3], GRANITE, { bevel: .025, skip: 'y' });
}

/** the bays that are walls now: in the city's own hall one could walk through them */
export const bays = (): Solid[] => PIERS.slice(1).flatMap((b, i): Solid[] => { const a = PIERS[i]!; return a === DOOR[0] ? [] : [{ x: STATION.x0 + .15, y: STATION.y + 3.4, z: (a + b) / 2, hx: .16, hy: 3.4, hz: (b - a) / 2, tone: 'wall' }]; });
