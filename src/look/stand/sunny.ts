// A street in the sun for judging hard light, dust and colour, framed like docs/look/noon/c-from-the-roof-walk.jpg: Gold Street,
// high on its cliff, seen from the walk on its roofs. Old pale houses on both sides, half of the street in their shade; on the
// right the houses stop and there is only air, with the other side of the city behind it; a red palace closes the street.
// A test ground: not the city, and not a plan of it.
import { ROOMS } from '../parts/panes';
import { awning, coveredBridge, plant, rail, shop, signBoard } from '../parts/parts';
import { greens, line } from '../doors/hanging';
import type { Paint, Shape, V3 } from '../parts/shape';
import { farWall, type Box, type Skin } from './gorge';
import { dice, type RGB, type Spot } from './street';

/** half the street between its walls, and where the houses on the right begin: before them there is a rail and the drop */
export const SUNNY_HALF = 5;
const HALF = SUNNY_HALF, OPEN = -12, END = -42, NEAR = 9, HIGH = 16, DROP = -80, BACK = 1.7;
/** on a balcony of the roof walk: over the awnings, a little down */
export const SUNNY_SPOT: Spot = { eye: [-.7, 5.3, 8.4], yaw: -3, pitch: -9, fov: 50 };
/** the hour of the clock at which the sun stands to the right and behind the lens, as in the picture: high, and nearly noon */
export const SUNNY_CLOCK = 10.4;

/** eighty years of paint: most of it pale and stained, some pink, some green */
const SKINS: Skin[] = [['concrete-stained', [.82, .86, .92]], ['plaster-pink', [.66, .8, .84]], ['concrete-cast', [.8, .88, 1]], ['plaster-teal', [.62, .5, .46]], ['plaster-mossy', [.84, .86, .9]], ['concrete-stained', [.9, .86, .74]]];
const PALE: Paint = { scan: 'concrete-stained', tint: [1.75, 1.8, 1.9], grime: .75 }, OLD: Paint = { scan: 'concrete-plain', tint: [1.6, 1.6, 1.65], grime: .7 };
const RED: Paint = { scan: 'plaster-pink', tint: [.95, .3, .24], grime: .55 }, LACQUER: Paint = { scan: 'wood-dark', tint: [2, .42, .3], grime: .5 }, GREEN: Paint = { scan: 'roof-tiles', tint: [.62, 1.75, 1.15], grime: .5 };

/** the city across the drop: towers one behind the other, their fronts to the sun. x, z, how wide, and the height of their roofs */
const TOWERS: readonly (readonly [number, number, number, number])[] = [[27, -92, 15, 6], [38, -74, 15, 20], [52, -58, 17, 33], [30, -128, 30, 15], [63, -104, 32, 38], [42, -165, 70, 27]];

/** What stands in the way of light: walls, the street's own slab, the palace and the city across the drop. */
export const SUNNY_BOXES: Box[] = [
  [[-HALF - 12, 0, END], [-HALF, HIGH, NEAR + 3]], [[HALF, 0, END], [HALF + 11, HIGH - 1, OPEN]],
  [[-HALF - 12, DROP, END - 30], [HALF, 0, NEAR + 8]], [[HALF, DROP, END], [HALF + 11, 0, OPEN]],
  [[-14, 0, END - 13], [14, 16, END - 3.6]],
  // the awnings, all in one on each side
  [[-HALF - .3, 2.5, END + 16], [-HALF + 1.7, 2.8, -2.5]], [[HALF - 1.8, 2.4, OPEN - 16], [HALF + .3, 2.7, OPEN + 4]],
  ...TOWERS.map(([x, z, wide, top]): Box => [[x - wide / 2, DROP, z - 16], [x + wide / 2, top, z]]),
];

/** One tiled roof with its corners bent up: `w` and `d` are half its width and depth at the eaves, `top` how much is left of them above. */
function tiled(s: Shape, w: number, d: number, high: number, top: number, out = 1): void {
  const n = 7, rows = 4;
  // t runs from the ridge to the eaves; the slope flattens as it goes out, and lifts towards the corners
  const at = (side: number, u: number, t: number): V3 => {
    const k = top + (1 - top) * t, fall = high * (1 - Math.pow(1 - t, 1.7)), lift = Math.pow(Math.abs(u), 3) * t * t * high * .34, x = u * w * k, z = d * k;
    const p: V3 = side === 0 ? [x, high - fall + lift, z] : side === 1 ? [w * k, high - fall + lift, -u * d * k] : side === 2 ? [-x, high - fall + lift, -z] : [-w * k, high - fall + lift, u * d * k];
    return p;
  };
  for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const u0 = -1 + 2 * i / n, u1 = -1 + 2 * (i + 1) / n, t0 = j / rows, t1 = (j + 1) / rows, long = side % 2 ? d : w;
    s.quad(at(side, u0, t1), at(side, u1, t1), at(side, u1, t0), at(side, u0, t0), GREEN, { u0: u0 * long, v0: -t1 * high * 1.6, top: 9, base: 9 });
    if (j === rows - 1) { // the red boards under the eaves
      const a = at(side, u0, 1), b = at(side, u1, 1), c = at(side, u1, .55), e = at(side, u0, .55), low = (q: V3): V3 => [q[0], q[1] - .16, q[2]];
      s.quad(low(b), low(a), low(e), low(c), LACQUER, { top: 9, base: 9 }); s.quad(low(a), low(b), b, a, LACQUER, { top: 9, base: 9 });
    }
  }
  for (let side = 0; side < 4; side++) s.tube(Array.from({ length: 6 }, (_, j) => { const q = at(side, 1, j / 5); return [q[0], q[1] + .06, q[2]] as V3; }), .1 * out, GREEN, 6, true);
  s.box([-w * top - .1, high - .1, -d * top - .1], [w * top + .1, high + .22, d * top + .1], GREEN, { bevel: .06 });
}

/** The red palace at the end of the street: three floors of lacquered columns and lattice, each under its own green roof. */
function palace(s: Shape): void {
  const floors: [half: number, y0: number, y1: number, deep: number][] = [[8.6, 0, 5.6, 5], [7.2, 6.6, 10.6, 4.2], [4.4, 11.9, 15.2, 3]];
  floors.forEach(([w, y0, y1, d], f) => {
    s.box([-w, y0, -d], [w, y1, d - .7], RED, { skip: 'y' });
    const n = Math.round(w * 2 / 1.9);
    for (let i = 0; i <= n; i++) { const x = -w + w * 2 * i / n; s.tube([[x, y0, d], [x, y1, d]], .19, LACQUER, 9); }
    for (let i = 0; i < n; i++) {
      const x0 = -w + w * 2 * i / n + .28, x1 = -w + w * 2 * (i + 1) / n - .28, gate = f === 0 && Math.abs((x0 + x1) / 2) < 2.2, top = y1 - 1;
      s.pane({ at: [x0, y0 + (gate ? 0 : 1), d - .69], wide: x1 - x0, tall: top - y0 - (gate ? 0 : 1), room: gate ? ROOMS.corridor : ROOMS.tea, lit: .5 });
      if (!gate) for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * k / 4, y = y0 + 1 + (top - y0 - 1) * k / 4; s.box([x - .03, y0 + 1, d - .68], [x + .03, top, d - .6], LACQUER, { skip: 'z' }); s.box([x0, y - .03, d - .68], [x1, y + .03, d - .6], LACQUER, { skip: 'z' }); }
    }
    // a painted beam over the columns, and a walk with a rail before the upper floors
    s.box([-w - .2, y1 - .75, d - .25], [w + .2, y1, d + .22], { scan: 'plaster-teal', tint: [.4, .62, .6], grime: .6 }, { bevel: .03 });
    if (f) rail(s, [[-w, y0, d + .7], [w, y0, d + .7]], { every: 1.2, high: .95, paint: LACQUER });
    s.at([0, y1, 0], 0, () => tiled(s, w + 1.7, d + 1.9, f === 2 ? 3 : 1.35, f === 2 ? .12 : .74, f === 2 ? 1.3 : 1));
  });
  s.at([0, 7.2, 5.4], 0, () => signBoard(s, 'day-restaurant', { wide: 1.9, tall: 3.8 }));
  s.at([0, 0, 0], 0, () => { for (let i = 0; i < 4; i++) s.box([-3.4, 0, 5 + i * .32], [3.4, .6 - i * .15, 5.32 + i * .32], OLD, { bevel: .02, skip: 'yz' }); });
}

/** Old paint that came off, or that never did: a torn patch of another colour on a wall facing +z. */
function patch(s: Shape, x: number, y: number, z: number, w: number, h: number, paint: Paint, r: () => number): void {
  const n = 30, a = r() * 9, b = r() * 9, edge = Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, k = .72 + .16 * Math.sin(t * 3 + a) + .1 * Math.sin(t * 7 + b) + r() * .16; return s.point([x + Math.cos(t) * w * k, y + Math.sin(t) * h * k, z], [0, 0, 1], x + Math.cos(t) * w * k, y + Math.sin(t) * h * k, paint); }), mid = s.point([x, y, z], [0, 0, 1], x, y, paint);
  for (let i = 0; i < n; i++) s.tri(mid, edge[i], edge[(i + 1) % n]);
}

/** A post of old concrete with a cap. */
const post = (s: Shape, z: number): void => { s.box([-.16, -.1, z - .16], [.16, 1.18, z + .16], PALE, { bevel: .02 }); s.box([-.21, 1.18, z - .21], [.21, 1.27, z + .21], PALE, { bevel: .02 }); };

/** `cloth` takes what the sun shines through: it wears a material of its own. */
export function sunny(s: Shape, ground: Shape = s, cloth: Shape = s): void {
  const r = dice(41);
  // paving of two ages, a kerb and gutter along the houses
  const stones: Paint[] = [{ scan: 'paving-slabs', tint: [.92, .92, .95], grime: 1 }, { scan: 'paving-blocks', tint: [1.05, 1.3, 1.6], grime: 1 }, { scan: 'paving-granite', tint: [.95, .93, .9], grime: 1 }];
  for (let z = NEAR + 6, i = 0; z > END - 6; i++) { const long = 5 + r() * 9, z1 = Math.max(END - 6, z - long), split = -HALF + 2 * HALF * (.3 + r() * .45); ground.quad([-HALF, 0, z], [split, 0, z], [split, 0, z1], [-HALF, 0, z1], stones[i % 3], { u0: i * 1.3, v0: -z }); ground.quad([split, 0, z], [HALF + .6, 0, z], [HALF + .6, 0, z1], [split, 0, z1], stones[(i + (r() < .5 ? 2 : 0)) % 3], { u0: i * 2.1, v0: -z }); z = z1; }
  // slabs that were lifted and laid again, in whatever was at hand
  for (let i = 0; i < 26; i++) { const x = -HALF + .7 + r() * (HALF * 2 - 2.4), z = NEAR - r() * (NEAR - END), w = .6 + r() * 1.5, d = .5 + r() * 1.3, k = .55 + r() * .75; ground.box([x, -.02, z - d], [x + w, .012 + r() * .014, z], { scan: ['paving-slabs', 'concrete-stained', 'concrete-plain', 'paving-granite'][i % 4], tint: [k, k, k * 1.03], grime: 1 }, { bevel: .008, skip: 'y' }); }
  s.box([-HALF, 0, END], [-HALF + .42, .11, NEAR + 3], OLD, { bevel: .02, skip: 'yzZ' }); s.box([HALF - .42, 0, END], [HALF, .11, OPEN], OLD, { bevel: .02, skip: 'yzZ' });
  // the slab the street lies on, where it can be seen from its side
  s.box([HALF, -1.3, OPEN], [HALF + .7, -.002, NEAR + 6], PALE, { skip: 'x' });

  // the houses: shops below, homes above
  const o = { skins: SKINS, day: true };
  s.at([-HALF - BACK, 0, (END - 1.4) / 2], 90, () => farWall(s, -1.4 - END, HIGH, 11, true, -1, true, o));
  s.at([HALF + BACK, 0, (OPEN + END) / 2], -90, () => farWall(s, OPEN - END, HIGH - 1, 12, true, 1, true, o));
  // (on its open end the row on the right goes on downwards, as everything here does)
  s.at([HALF + BACK + 4.4, -31, OPEN - 2.4], 0, () => farWall(s, 9, HIGH + 30, 13, true, 0, false, o));
  s.box([HALF - .2, 0, OPEN - 1.6], [HALF + BACK + 1.2, HIGH - 3, OPEN - .1], PALE, { skip: 'yzx' });
  // the nearest house on the left, close to the lens: peeling pink over green, and nothing else on it to look at
  s.box([-HALF - 9, 0, -1.4], [-HALF + .5, 3.9, NEAR + 3], { scan: 'concrete-stained', tint: [1.2, 1.25, 1.2], grime: .9 }, { skip: 'yxZ' });
  s.box([-HALF - 9, 3.9, -1.4], [-HALF + .5, 11, NEAR + 3], { scan: 'plaster-pink', tint: [1.5, 1.75, 1.8], grime: .45 }, { skip: 'yxZ' });
  s.at([-HALF + .5, 0, 0], 90, () => { const t: Paint = { scan: 'plaster-teal', tint: [.9, .82, .72], grime: .5 }; for (const [x, y, w, h] of [[-3.6, 5.6, 1.6, 1.1], [-1.2, 6.1, 1.1, .9], [-5.6, 6.4, 1.1, 1.2], [.6, 5.2, .7, .5]] as const) patch(s, x, y, .008, w, h, t, r); for (const [x, y] of [[-2.5, 5.1], [-4.8, 5], [-.3, 6.9]] as const) patch(s, x, y, .013, .45, .3, OLD, r); });
  for (const [z, seed] of [[1.9, 1], [4.4, 2], [6.7, 3]] as const) s.at([-HALF + .5, 0, z], 90, () => { s.pane({ at: [-.95, 2.5, .012], wide: 1.9, tall: 1.05, room: ROOMS.workshop, lit: 0 }); for (let i = 0; i <= 4; i++) s.box([-.97 + i * .475, 2.45, 0], [-.92 + i * .475, 3.6, .06], { scan: 'wood-dark', tint: [1.7, 2, 1.7], grime: .5 }, { skip: 'z' }); for (const y of [2.45, 3.55]) s.box([-1, y, 0], [1, y + .07, .08], { scan: 'wood-dark', tint: [1.7, 2, 1.7], grime: .5 }, { skip: 'z' }); void seed; });
  s.at([-HALF + .5, 7.1, 1.6], 90, () => greens(s, { wide: 3.4, seed: 81 })); s.box([-HALF, 6.95, -.4], [-HALF + 1.05, 7.1, 3.6], PALE, { bevel: .02 });

  // the rail along the drop
  for (let z = OPEN + .2; z < NEAR + 6; z += 2.6) s.at([HALF + .3, 0, 0], 0, () => post(s, z));
  rail(s, [[HALF + .3, 0, OPEN], [HALF + .3, 0, NEAR + 6]], { every: .42, high: 1.06, paint: { scan: 'metal-flaking', tint: [1.1, .8, .66], grime: .6 } });

  // two stalls on the right where the houses begin, and awnings that the sun shines through
  const stripes: RGB[] = [[.35, .85, .92], [1.35, .42, .38], [1.5, 1.3, 1], [1.4, .55, .46]];
  for (const [i, z] of [OPEN + 2.2, OPEN - 3.4, OPEN - 8.6, OPEN - 14].entries()) cloth.at([HALF + .35, 3.05, z], -90, () => awning(cloth, { wide: i ? 4.4 : 4, out: 2.3, drop: .75, tint: stripes[i % 4] }));
  for (const [i, z] of [-4.6, -9.4, -14.6, -20, -25.4].entries()) cloth.at([-HALF - .3, 3.1, z], 90, () => awning(cloth, { wide: 4.2, out: 1.9 + r() * .5, drop: .7, tint: stripes[(i + 1) % 4] }));
  cloth.at([-HALF + .5, 3.35, 2.4], 90, () => awning(cloth, { wide: 5.4, out: 2.1, drop: .85, tint: stripes[1] }));
  s.at([HALF - .4, 0, OPEN + 1.9], -90, () => shop(s, { wide: 3.6, high: 2.7, room: ROOMS.goods, lit: .5, front: 'wood-planks' }));

  // a lean-to of tin in the lower right corner, over the kitchen, and pots on the wall of our own balcony
  s.at([HALF + .5, 3.5, 2.6], -90, () => awning(s, { wide: 4.6, out: 2.6, drop: .8, tin: true, tint: [1.5, .95, .7] }));
  for (const [x, y, z, size, seed] of [[-2.75, 3.62, 5.6, .62, 3], [-2.1, 3.5, 5.9, .5, 8], [1.75, 3.62, 5.5, .6, 5], [2.3, 3.7, 5.2, .7, 9]] as const) s.at([x, y, z], seed * 40, () => plant(s, { size, seed }));

  // painted signs, one word each, as in the picture
  for (const [id, side, z, y, wide, tall] of [['day-teahouse', -1, .2, 4.5, 1.02, 2.1], ['day-roast', -1, -6.2, 3.5, .84, 1.95], ['day-pharmacy', 1, OPEN + .5, 5, .98, 2.3]] as const) {
    const off = side < 0 ? -HALF + 1.25 : HALF + 1.5;
    s.at([off, y, z], 0, () => signBoard(s, id, { wide, tall, both: true })); s.tube([[side < 0 ? -HALF : HALF, y + tall + .12, z], [off + wide * .6, y + tall + .12, z]], .03, { scan: 'metal-flaking', tint: [.8, .6, .5], grime: .8 }, 6);
  }
  // wires from house to house, and washing: their shadows lie on the stones
  for (let i = 0; i < 16; i++) { const z = 3 - i * 2.6 - r() * 1.5, y0 = 6 + r() * 4, y1 = 6 + r() * 4.5, sag = .35 + r() * .5; s.tube(Array.from({ length: 9 }, (_, k): V3 => [-HALF - .8 + (HALF * 2 + 1.6) * k / 8, y0 + (y1 - y0) * k / 8 - Math.sin(k / 8 * Math.PI) * sag, z - k * .32]), .013 + r() * .012, { scan: 'plain', tint: [.03, .03, .03] }, 4); }
  for (const [z, y, seed] of [[-17, 7.6, 91], [-26, 9.4, 92], [-35, 8.2, 93]] as const) line(s, [-HALF - .8, y, z], [HALF + .8, y + .7, z - .8], { seed });

  s.at([0, 0, END - 7], 0, () => palace(s));
  // the other side of the drop, wall behind wall, and a bridge over to it
  TOWERS.forEach(([x, z, wide, top], i) => { s.at([x, DROP, z], 0, () => farWall(s, wide, top - DROP, 731 + i, false, -1, false, o)); s.at([x - wide / 2, DROP, z - 8], -90, () => farWall(s, 16, top - DROP, 741 + i, false, 1, false, o)); });
  s.at([30, 2, -66], 0, () => coveredBridge(s, { long: 42, wide: 3, roof: 'tin', seed: 5, lit: 0 }));
}
