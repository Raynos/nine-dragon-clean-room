// The roofs across the gap, as one sees them from the upper rows: huts of sheets and boards, some on stilts over others, two tin gables, aerials and washing.
// The huts stand where the city's plain ones do, for those keep their bodies. What else stands there comes out of the art set (things.ts).
import type { HangingVillageName } from '../../look/catalogue/hanging-village';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import type { Box } from '../../zone/city/district';

/** A house's top: from x to x, from z to z, and how high its walls end */
interface Top { x0: number; x1: number; z0: number; z1: number; y: number }
const TOPS: readonly Top[] = [
  { x0: -164, x1: -153.3, z0: -188.2, z1: -171.6, y: 352.7 }, { x0: -164.7, x1: -153.4, z0: -170.8, z1: -157.9, y: 349.3 }, { x0: -164, x1: -153.5, z0: -157.8, z1: -144.9, y: 342.5 }, { x0: -164.6, x1: -153.8, z0: -144.8, z1: -131.9, y: 349.3 },
  { x0: -165.7, x1: -154.4, z0: -131.8, z1: -119, y: 345.9 }, { x0: -164.9, x1: -155.2, z0: -117.6, z1: -109.8, y: 349.3 }, { x0: -167, x1: -156.3, z0: -108.8, z1: -95.9, y: 352.7 }, { x0: -167.7, x1: -157.7, z0: -96.8, z1: -88.8, y: 352.7 }, { x0: -170.9, x1: -160.2, z0: -90.9, z1: -81.2, y: 349.3 },
];
/** what the card hides there: whole things only, from just under the edge of each roof upward */
export const HIDDEN: readonly Box[] = TOPS.map(({ x0, x1, z0, z1, y }) => ({ min: { x: x0 - 1.6, y: y - .35, z: z0 - 1 }, max: { x: x1 + .75, y: y + 9.6, z: z1 + 1 } }));
/** A hut: the middle of its floor; along x and z, how high, degrees; `on`: the roof under it, if it stands on stilts */
export interface Hut { x: number; y: number; z: number; deep: number; wide: number; high: number; turn: number; on?: number }
export const HUTS: readonly Hut[] = ([[-159.4, 342.52, -150.3, 4.8, 9.1, 2.8, -88.6], [-160.1, 349.52, -134.6, 6.1, 4.8, 3.1, -86.2], [-160.2, 352.9, -140.5, 6.5, 5.8, 2.7, -93.5, 349.3], [-160.5, 349.52, -112.6, 6.3, 5.1, 2.9, -93.1], [-160.6, 352.75, -115, 3.1, 5, 2.4, -93.1, 349.3], [-161.8, 355.5, -112.6, 4.8, 2.9, 2.6, -93.5, 352.4],
  [-164.1, 352.72, -101.7, 3.8, 9.7, 3, -90], [-163.6, 352.72, -93.4, 6.2, 3.6, 3.4, -88.5], [-164.4, 349.52, -87.7, 4, 3.8, 2.9, -94.2], [-163.2, 349.52, -83.2, 4, 5.6, 2.6, -94.2]] as const).map(([x, y, z, deep, wide, high, turn, on]) => ({ x, y, z, deep, wide, high, turn, ...(on === undefined ? {} : { on }) }));
/** two gables of tin: the middle, half as wide, half as long, the eaves and the ridge */
const GABLES = [{ x: -159, z: -164.4, w: 6.3, l: 6.9, y: 349.35, top: 352.9 }, { x: -160, z: -125.4, w: 6.35, l: 6.9, y: 345.95, top: 349.5 }] as const;
/** the art set's things up there: what, x, y, z, and where its front looks */
export const ON_ROOFS: readonly (readonly [HangingVillageName, number, number, number, number])[] = [
  ['chimney', -162.2, 350.6, -161.2, 270], ['stove-pipe', -163.5, 350.2, -167.2, 0], ['chimney', -162.9, 347.4, -128.4, 270], ['stove-pipe', -164.3, 346.7, -121.4, 90],
  ['pigeon-loft', -163, 342.52, -146.7, 270], ['weighed-tarp', -162.9, 342.52, -149.6, 85], ['cistern', -163, 342.52, -156.2, 0], ['vent-cowl', -163, 342.52, -153.4, 270],
  ['tank', -162.4, 349.32, -141.8, 270], ['turbine', -163.8, 349.32, -137.7, 0], ['tank', -163.4, 349.32, -116.5, 270], ['cistern', -165.6, 352.72, -107.6, 0], ['turbine', -164, 355.95, -98.4, 0], ['pigeon-loft', -165.9, 352.72, -90.3, 270],
];
type RGB = readonly [number, number, number];
const TINS: readonly RGB[] = [[.92, .5, .38], [.7, .82, .82], [1.05, .98, .9], [.6, .74, .66]], tin = (k: number): Paint => ({ scan: 'roof-tin', tint: TINS[k % 4]! as Paint['tint'] & RGB, wet: .6, grime: .7 });
const WALL: readonly Paint[] = [{ scan: 'metal-sheet', tint: [.62, .8, .76], wet: .5, grime: .8 }, { scan: 'wood-planks', tint: [1.25, 1.1, .92], wet: .3, grime: .6 }, { scan: 'metal-sheet', tint: [.95, .62, .48], wet: .5, grime: .8 }, { scan: 'plaster-mossy', tint: [1.05, 1, .9], wet: .4, grime: .8 }];
const DARK: Paint = { scan: 'wood-dark', tint: [1, .82, .68], wet: .3, grime: .5 }, FELT: Paint = { scan: 'concrete-dark', tint: [.8, .8, .8], wet: .8, grime: .9 };
/** a window in a wall that looks to +z, `lit` or dark, with its frame */
function pane(s: Shape, x: number, y: number, z: number, w: number, h: number, room: number, lit: number): void {
  s.pane({ at: [x, y, z + .02], wide: w, tall: h, room, lit, colour: [1, .72, .42] }); for (const [a, c, e, f] of [[-.07, -.08, w + .07, 0], [-.07, h, w + .07, h + .07], [-.07, 0, 0, h], [w, 0, w + .07, h], [w / 2 - .03, 0, w / 2 + .03, h]] as const) s.box([x + a, y + c, z], [x + e, y + f, z + .07], DARK, { skip: 'z' });
}
function hut(s: Shape, h: Hut, i: number): void {
  const X = h.wide / 2, Z = h.deep / 2, H = h.high, own = WALL[(i * 3 + 1) % 4]!, seed = i * 7;
  s.at([h.x, h.y, h.z], h.turn, () => {
    s.box([-X, 0, -Z], [X, H, Z], own, { skip: 'Y' }); for (const a of [-1, 1]) for (const c of [-1, 1]) s.box([a * X - .07, 0, c * Z - .07], [a * X + .07, H, c * Z + .07], DARK, { skip: 'yY' });
    // the roof leans toward the gap, two sheets lie over the others
    const o = .5, lean = .42, roof = (x0: number, x1: number, up: number, by: Paint): void => { s.quad([x0, H + .05 + up, Z + o], [x1, H + .05 + up, Z + o], [x1, H + .05 + lean + up, -Z - o], [x0, H + .05 + lean + up, -Z - o], by); }; roof(-X - o, X + o, 0, tin(i)); roof(-X + .4, -X + 1.3, .03, tin(i + 1)); roof(X - 1.5, X - .5, .03, tin(i + 2));
    s.quad([-X - o, H, -Z - o], [X + o, H, -Z - o], [X + o, H, Z + o], [-X - o, H, Z + o], DARK); s.box([-X - o, H - .08, Z + o - .05], [X + o, H + .08, Z + o + .03], DARK);
    // toward the gap: a door, one window with light in it, the others dark; a shutter over the light
    const n = Math.max(2, Math.round(h.wide / 2.1)), step = h.wide / n, bright = (i * 2 + 1) % n; for (let k = 0; k < n; k++) { const x = -X + step * (k + .5); if (k === (bright + 1) % n) s.box([x - .45, .02, Z], [x + .45, 2, Z + .06], DARK, { skip: 'z' }); else pane(s, x - .5, .95, Z, 1, .95, (seed + k) % 8, k === bright ? 1 : 0); }
    s.at([-X + step * (bright + .5), 1.98, Z], 0, () => { s.quad([-.7, -.12, .62], [.7, -.12, .62], [.7, .12, 0], [-.7, .12, 0], tin(i + 1)); s.quad([-.7, .1, 0], [.7, .1, 0], [.7, -.14, .62], [-.7, -.14, .62], tin(i + 1)); });
    for (const e of [-1, 1]) s.at([0, 0, 0], e * 90, () => pane(s, -.5, 1, X, 1, .8, (seed + e + 3) % 8, 0));
    // stilts, and what holds them together
    if (h.on !== undefined) { const low = h.on - h.y, x = X - .25, z = Z - .25; for (const a of [-1, 1]) for (const c of [-1, 1]) s.tube([[a * x, low, c * z], [a * x, 0, c * z]], .1, DARK, 6); for (const c of [-1, 1]) { s.box([-X, -.24, c * z - .09], [X, 0, c * z + .09], DARK); s.tube([[-x, low + .3, c * z], [x, -.3, c * z]], .06, DARK, 5); } s.quad([-X, -.02, -Z], [X, -.02, -Z], [X, -.02, Z], [-X, -.02, Z], WALL[1]!); }
  });
}
function gable(s: Shape, { x, z, w, l, y, top }: (typeof GABLES)[number], i: number): void {
  const n = 7; for (const e of [-1, 1]) for (let k = 0; k < n; k++) { const z0 = z - l + 2 * l * k / n, z1 = z0 + 2 * l / n + .06, up = k % 2 * .025, by = tin(k % 3 === 1 ? i + 2 : i), low: [V3, V3] = [[x + e * w, y + up, z0], [x + e * w, y + up, z1]], high: [V3, V3] = [[x, top + up, z0], [x, top + up, z1]]; if (e < 0) s.quad(low[0], low[1], high[1], high[0], by); else s.quad(low[1], low[0], high[0], high[1], by); }
  s.box([x - .16, top - .06, z - l - .05], [x + .16, top + .1, z + l + .05], tin(i + 1)); for (const e of [-1, 1]) { const q = z + e * (l - .5), a: V3 = [x - w + .4, y - .1, q], b: V3 = [x + w - .4, y - .1, q], c: V3 = [x, top - .1, q]; if (e > 0) s.quad(a, b, c, c, WALL[3]!); else s.quad(b, a, c, c, WALL[3]!); }
  // a room under the tin, with its window out of the slope
  for (const [dz, lit] of [[-2.6, i ? 0 : 1], [2.4, i ? 1 : 0]] as const) s.at([x - w * .62, y + (top - y) * .3, z + dz], -90, () => { s.box([-.95, -.4, -1.9], [.95, 1.45, .2], WALL[(i + 1) % 4]!, { skip: 'yz' }); pane(s, -.55, .15, .2, 1.1, .95, 2 + i, lit); s.box([-1.2, 1.45, -2.4], [1.2, 1.53, .6], tin(i + 1)); });
}
export function tops(b: Block): void {
  const s = b.walls; for (const { x0, x1, z0, z1, y } of TOPS) s.box([x0 + .1, y - .1, z0 + .05], [x1 - .1, y + .02, z1 - .05], FELT, { skip: 'yxXzZ' });
  HUTS.forEach((h, i) => hut(s, h, i)); GABLES.forEach((g, i) => gable(s, g, i));
  for (const [i, [x, y, z]] of ([[-159, 353, -162], [-160, 349.6, -122.4], [-160.4, 345.7, -154], [-161.2, 358.5, -112.8], [-163.4, 356.6, -94]] as const).entries()) b.draw('aerial', [x, y, z], i * 70, { seed: 650 + i });
  b.draw('line', [-163.7, 344.8, -152.6], -90, { seed: 671, to: [5.4, .1, .2] }); b.draw('line', [-163.9, 351.9, -143.3], -90, { seed: 672, to: [5.6, .1, .1] }); b.draw('line', [-166.4, 354.9, -108.4], -90, { seed: 673, to: [2.2, .1, .3] }); b.draw('line', [-164.6, 351.5, -117.3], -90, { seed: 674, to: [2.6, .2, .4] });
}
