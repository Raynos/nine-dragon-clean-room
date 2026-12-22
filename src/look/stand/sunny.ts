// A street in the sun for judging hard light, dust and colour, framed like docs/look/noon/c-from-the-roof-walk.jpg: Gold Street,
// high on its cliff, seen from the walk on its roofs. Old pale houses on both sides, half of the street in their shade; on the
// right the houses stop and there is only air, with the other side of the city behind it; a red palace closes the street.
// A test ground: not the city, and not a plan of it.
import { ROOMS } from '../parts/panes';
import { coveredBridge, rail, shop, signBoard } from '../parts/parts';
import { greens } from '../doors/hanging';
import { awningCloth, awningPoles, bananas, birdCage, bougainvillea, cliffRail, fishStrings, gasBottle, handcart, leafPot, stack, stall, vines } from '../things/market';
import type { Paint, Shape, V3 } from '../parts/shape';
import { farWall, patch, type Box, type Skin } from './gorge';
import { dice, type RGB, type Spot } from './street';

/** half the street between its walls, and where the houses on the right begin: before them there is a rail and the drop */
export const SUNNY_HALF = 5;
const HALF = SUNNY_HALF, OPEN = -12, END = -42, NEAR = 9, HIGH = 16, DROP = -80, BACK = 1.7;
/** on a balcony of the roof walk: over the awnings, a little down */
export const SUNNY_SPOT: Spot = { eye: [-.7, 4.5, 11], yaw: -3, pitch: -6.5, fov: 46 };
/** the hour of the clock at which the sun stands to the right and behind the lens, as in the picture: high, and nearly noon */
export const SUNNY_CLOCK = 10.4;

/** eighty years of paint: most of it pale and stained, some pink, some green */
const SKINS: Skin[] = [['concrete-stained', [1.02, 1.06, 1.12]], ['plaster-pink', [.8, .94, .98]], ['concrete-cast', [1, 1.08, 1.2]], ['plaster-teal', [.78, .66, .62]], ['plaster-mossy', [1.04, 1.05, 1.08]], ['concrete-stained', [1.12, 1.06, .92]]];
const PALE: Paint = { scan: 'concrete-stained', tint: [1.75, 1.8, 1.9], grime: .75 }, OLD: Paint = { scan: 'concrete-plain', tint: [1.6, 1.6, 1.65], grime: .7 };
const RED: Paint = { scan: 'plaster-pink', tint: [1.7, .46, .36], grime: .45 }, LACQUER: Paint = { scan: 'plaster-pink', tint: [1.55, .3, .22], grime: .35 }, GREEN: Paint = { scan: 'roof-tiles', tint: [.8, 1.7, 1.2], grime: .75 };

/** the same walls far off, with less colour in them: the air takes it away */
const AWAY: Skin[] = [['concrete-stained', [.72, .7, .66]], ['concrete-cast', [.66, .68, .7]], ['concrete-stained', [.8, .7, .62]], ['plaster-mossy', [.7, .74, .66]], ['concrete-stained', [.6, .62, .62]], ['concrete-cast', [.78, .72, .66]]];

/** the city across the drop: towers one behind the other, their fronts to the sun. x, z, how wide, and the height of their roofs */
const TOWERS: readonly (readonly [number, number, number, number])[] = [[78, -86, 20, 25], [90, -140, 30, 19], [122, -158, 34, 36], [74, -196, 34, 22], [150, -230, 130, 30]];
/** how deep the houses on the right are: the last of them ends here, and then there is only air */
const THICK = 6.2;

/** A house behind the lens, never in the picture: its shade crosses the foreground in one slanting band, with sun on both sides. */
const BEHIND: Box = [[5.5, 0, 12.4], [7.6, 22, 19]];

/** What stands in the way of light: walls, the street's own slab, the palace and the city across the drop. */
export const SUNNY_BOXES: Box[] = [
  [[-HALF - 12, 0, END], [-HALF, HIGH, NEAR + 3]], [[HALF, 0, END], [HALF + THICK, HIGH - 1, OPEN]],
  [[-HALF - 12, DROP, END - 30], [HALF, 0, NEAR + 8]], [[HALF, DROP, END], [HALF + THICK, 0, OPEN]],
  [[-14, 0, END - 13], [14, 16, END - 3.6]],
  // the awnings, all in one on each side
  [[-HALF - .3, 2.6, -33], [-HALF + 2.7, 2.9, -1.6]], [[HALF - 2.7, 2.6, -34.4], [HALF + .3, 2.9, OPEN + 4]],
  BEHIND,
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

/** An old tin roof close to the lens: zinc sheets laid over each other, each with its own rust, running down from `z` 0. */
function tinRoof(s: Shape, wide: number, out: number, drop: number): void {
  const r = dice(77), n = Math.round(wide / .78), step = wide / n, grid = Array.from({ length: 4096 }, () => r()), cell = (x: number, y: number): number => grid[((x % 64 + 64) % 64) + ((y % 64 + 64) % 64) * 64];
  const soft = (x: number, y: number): number => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (cell(i, j) * (1 - u) + cell(i + 1, j) * u) * (1 - v) + (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u) * v; };
  const slope = Math.hypot(out, drop), up: V3 = [0, out / slope, drop / slope], ZINC: RGB = [1.9, 1.85, 1.75], RUST: RGB = [1.7, .72, .3], DEEP: RGB = [.75, .28, .13];
  for (let i = 0; i < n; i++) {
    const x0 = -wide / 2 + i * step - .05, w = step + .1, lift = (i % 2) * .02, lean = (r() - .5) * .05, long = 1 + (r() - .5) * .09, age = r() * .3 - .1, cols = 22, rows = 60, ids: number[] = [];
    for (let b = 0; b <= rows; b++) for (let a = 0; a <= cols; a++) {
      const t = b / rows * long, x = x0 + w * a / cols + lean * t, bent = b === rows ? -.02 * soft(x * 9, i) : 0, X = x * 2.1, T = t * out;
      // rust starts at the edges, the laps and the nails, and runs down with the water
      const far = soft(X + 9, T * .8) * .5 + soft(X * 3.1, T * 1.7 + 5) * .3 + soft(X * 9, T * 3.5) * .2, edge = Math.max(0, 1 - Math.min(a, cols - a) / 4) * .16 + Math.max(0, t / long - .75) * .7, k = Math.min(1, Math.max(0, (far + edge + age - .5) * 5.5)), q = Math.min(1, Math.max(0, (far + edge + age - .72) * 6)), m = .8 + soft(X * 14, T * 2) * .4;
      const tint = [0, 1, 2].map((c) => ((ZINC[c] * (1 - k) + RUST[c] * k) * (1 - q) + DEEP[c] * q) * m) as unknown as RGB;
      ids.push(s.point([x, -drop * t + lift + bent, T], up, x, -t * slope, { scan: 'metal-sheet', tint, grime: .25 }, 9, 9));
    }
    for (let b = 0; b < rows; b++) for (let a = 0; a < cols; a++) { const p = b * (cols + 1) + a, q = p + cols + 1; s.tri(ids[q], ids[q + 1], ids[p + 1]); s.tri(ids[q], ids[p + 1], ids[p]); }
  }
  const under: Paint = { scan: 'metal-sheet', tint: [.8, .5, .35], grime: 1 }; s.quad([wide / 2, -drop - .02, out], [-wide / 2, -drop - .02, out], [-wide / 2, -.02, 0], [wide / 2, -.02, 0], under, { top: 9, base: 9 });
  for (const t of [.12, .55, .95]) s.box([-wide / 2 - .1, -drop * t - .1, out * t - .03], [wide / 2 + .1, -drop * t - .03, out * t + .03], { scan: 'wood-dark', tint: [1.6, 1.4, 1.2], grime: .8 });
  for (const x of [-wide / 2 + .1, wide / 2 - .1]) s.tube([[x, -3.3, out * .93], [x, -drop - .04, out * .93]], .05, { scan: 'wood-dark', tint: [1.6, 1.4, 1.2], grime: .8 }, 8);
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
      // (the gate stands half open on a lit hall)
      if (gate) { s.pane({ at: [x0 - .1, y0, d - .6], wide: x1 - x0 + .2, tall: top - y0, room: ROOMS.corridor, lit: .9 }); for (const q of [x0 + .3, x1 - .3]) s.box([q - .32, y0, d - .5], [q + .32, top, d - .43], LACQUER, { bevel: .02 }); for (const q of [x0, x1]) s.box([q - .05, y0, d - .6], [q + .05, top, d + .5], LACQUER, { bevel: .02 }); continue; }
      s.pane({ at: [x0, y0 + 1, d - .69], wide: x1 - x0, tall: top - y0 - 1, room: ROOMS.living, lit: .25 });
      for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * k / 4, y = y0 + 1 + (top - y0 - 1) * k / 4; s.box([x - .03, y0 + 1, d - .68], [x + .03, top, d - .6], LACQUER, { skip: 'z' }); s.box([x0, y - .03, d - .68], [x1, y + .03, d - .6], LACQUER, { skip: 'z' }); }
    }
    // a painted beam over the columns, and a walk with a rail before the upper floors
    s.box([-w - .2, y1 - .75, d - .25], [w + .2, y1, d + .22], { scan: 'plaster-teal', tint: [.4, .62, .6], grime: .6 }, { bevel: .03 });
    if (f) rail(s, [[-w, y0, d + .7], [w, y0, d + .7]], { every: 1.2, high: .95, paint: LACQUER });
    s.at([0, y1, 0], 0, () => tiled(s, w + 1.7, d + 1.9, f === 2 ? 3 : 1.35, f === 2 ? .12 : .74, f === 2 ? 1.3 : 1));
  });
  s.at([0, 7.2, 5.4], 0, () => signBoard(s, 'day-restaurant', { wide: 1.9, tall: 3.8 }));
  s.at([0, 0, 0], 0, () => { for (let i = 0; i < 4; i++) s.box([-3.4, 0, 5 + i * .32], [3.4, .6 - i * .15, 5.32 + i * .32], OLD, { bevel: .02, skip: 'yz' }); });
}

/** `cloth` and `green` take what the sun shines through: awnings and leaves. Each wears a material of its own. */
export function sunny(s: Shape, ground: Shape = s, cloth: Shape = s, green: Shape = s, goods = true): void {
  const r = dice(41);
  // paving of two ages, a kerb and gutter along the houses
  // (each slab is real, so that the sun finds its edges; under and between them lies dirt)
  ground.quad([-HALF, -.035, NEAR + 6], [HALF + .6, -.035, NEAR + 6], [HALF + .6, -.035, END - 6], [-HALF, -.035, END - 6], { scan: 'concrete-dark', tint: [.5, .48, .44], grime: 1 });
  let lay = 0;
  for (let from = NEAR + 6; from > END - 5; lay++) {
      // every few metres another gang laid them, in another year, at another angle, over the edge of what lay there
    const long = 4 + r() * 5, turn = (lay % 2 ? 1 : -1) * (1.5 + r() * 9) + (lay % 3 === 1 ? 90 : 0), tone = .95 + r() * .12, big = [1.15, 1.5, 1.25, 1.65][lay % 4], mid = from - long / 2, a = turn * Math.PI / 180, far = Math.max(long / 2, HALF) + 2.5;
    // (no rows: whatever stone there was, cut to the gap that was left)
    const cut = (x0: number, z0: number, x1: number, z1: number): void => {
      const w = x1 - x0, d = z1 - z0, most = big * (.8 + r() * .75);
      if (Math.max(w, d * 1.25) > most) { const k = .34 + r() * .32; if (w > d * 1.25) { const x = x0 + w * k; cut(x0, z0, x, z1); cut(x, z0, x1, z1); } else { const z = z0 + d * k; cut(x0, z0, x1, z); cut(x0, z, x1, z1); } return; }
      const k = tone * (.95 + r() * .1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = cx * Math.cos(a) + cz * Math.sin(a), Z = cz * Math.cos(a) - cx * Math.sin(a);
      if (X < -HALF + .1 || X > HALF + .35 || Math.abs(Z) > long / 2 + .3) return;
      ground.at([cx, 0, cz], (r() - .5) * 2, () => ground.box([-w / 2 + .008, -.05, -d / 2 + .008], [w / 2 - .008, r() * .011, d / 2 - .008], { scan: 'concrete-stained', tint: [k * 1.24, k * 1.27, k * 1.38], grime: .6 }, { bevel: .016, skip: 'y', shift: r() * 40 }));
    };
    ground.at([0, (lay % 3) * .004, mid], turn, () => cut(-far, -far, far, far));
    from -= long;
  }
  s.box([-HALF, 0, END], [-HALF + .42, .11, NEAR + 3], OLD, { bevel: .02, skip: 'yzZ' }); s.box([HALF - .42, 0, END], [HALF, .11, OPEN], OLD, { bevel: .02, skip: 'yzZ' });
  // the pavement goes on under the awnings, as far as the shops
  for (const side of [-1, 1] as const) { const a = side * (HALF - .4), b = side * (HALF + BACK), z1 = side < 0 ? NEAR + 3 : OPEN; s.quad([Math.min(a, b), .11, z1], [Math.max(a, b), .11, z1], [Math.max(a, b), .11, END - 3], [Math.min(a, b), .11, END - 3], { scan: 'concrete-stained', tint: [1.1, 1.1, 1.12], grime: 1 }); }
  // the slab the street lies on, where it can be seen from its side
  s.box([HALF, -1.3, OPEN], [HALF + .7, -.002, NEAR + 6], PALE, { skip: 'x' });

  // the houses: shops below, homes above
  const o = { skins: SKINS, day: true };
  s.at([-HALF - BACK, 0, (END - 1.4) / 2], 90, () => farWall(s, -1.4 - END, HIGH, 11, true, -1, true, o));
  s.at([HALF + BACK, 0, (OPEN + END) / 2], -90, () => farWall(s, OPEN - END, HIGH - 1, 12, true, 1, true, o));
  // (on its open end the row on the right goes on downwards, as everything here does)
  s.at([HALF + 3.7, -31, OPEN - 2.4], 0, () => farWall(s, 5, HIGH + 30, 13, true, 0, false, o));
  s.box([HALF - .2, 0, OPEN - 1.6], [HALF + BACK + 1.2, HIGH - 3, OPEN - .1], PALE, { skip: 'yzx' });
  // the nearest house on the left, close to the lens: peeling pink over green, and nothing else on it to look at
  s.box([-HALF - 9, 0, -1.4], [-HALF + .5, 3.9, NEAR + 3], { scan: 'concrete-stained', tint: [1.2, 1.25, 1.2], grime: .9 }, { skip: 'yxZ' });
  s.box([-HALF - 9, 3.9, -1.4], [-HALF + .5, 11, NEAR + 3], { scan: 'plaster-pink', tint: [1.9, 1.75, 1.8], grime: .35 }, { skip: 'yxZ' });
  s.at([-HALF + .5, 0, 0], 90, () => { const t: Paint = { scan: 'plaster-teal', tint: [.72, .9, .74], grime: .4 }; for (const [x, y, w, h] of [[-3.6, 5.6, 1.5, 1], [-1.2, 6.1, 1, .85], [-5.6, 6.4, 1.1, 1.2], [.6, 5.2, .7, .5], [-2.4, 4.5, .5, .35], [-4.7, 4.6, .6, .3], [-6.8, 5, .9, .7], [-2.6, 7.6, .8, .6], [-.4, 4.6, .4, .3], [-7.6, 6.9, .8, .9]] as const) patch(s, x, y, .008, w, h, t, r, true); for (const [x, y] of [[-2.5, 5.1], [-4.8, 5], [-.3, 6.9]] as const) patch(s, x, y, .013, .45, .3, OLD, r, true); });
  for (const [z, seed] of [[1.9, 1], [4.4, 2], [6.7, 3]] as const) s.at([-HALF + .5, 0, z], 90, () => { s.pane({ at: [-.95, 2.5, .012], wide: 1.9, tall: 1.05, room: ROOMS.workshop, lit: 0 }); for (let i = 0; i <= 4; i++) s.box([-.97 + i * .475, 2.45, 0], [-.92 + i * .475, 3.6, .06], { scan: 'wood-dark', tint: [1.7, 2, 1.7], grime: .5 }, { skip: 'z' }); for (const y of [2.45, 3.55]) s.box([-1, y, 0], [1, y + .07, .08], { scan: 'wood-dark', tint: [1.7, 2, 1.7], grime: .5 }, { skip: 'z' }); void seed; });
  s.at([-HALF + .5, 7.1, 1.6], 90, () => greens(s, { wide: 3.4, seed: 81 })); s.box([-HALF, 6.95, -.4], [-HALF + 1.05, 7.1, 3.6], PALE, { bevel: .02 });

  s.box(BEHIND[0], BEHIND[1], PALE, { skip: 'y' });
  // the rail along the drop
  s.at([HALF + .3, 0, (OPEN + NEAR + 6) / 2], -90, () => cliffRail(s, { seed: 7, long: NEAR + 6 - OPEN }));

  // awnings that the sun shines through: red and white on one side, turquoise and white on the other
  const RED_CLOTH: RGB = [.5, .05, .045], WHITE: RGB = [.62, .58, .5], SEA: RGB = [.05, .33, .36], ROSE: RGB = [.55, .2, .2], BLUE: RGB = [.1, .2, .38];
  const hang = (at: V3, turn: number, seed: number, wide: number, out: number, colours: readonly [RGB, RGB]): void => { const q = { seed, wide, out, high: at[1], colours, far: at[2] < -26 }; cloth.at(at, turn, () => awningCloth(cloth, q)); s.at(at, turn, () => awningPoles(s, q)); };
  for (const [i, z] of [OPEN + 2, OPEN - 2.6, OPEN - 7, OPEN - 11.4, OPEN - 15.8, OPEN - 20.4].entries()) hang([HALF + .3, 3.4, z], -90, 60 + i, 3.9, 2.9 + (i % 2) * .25, [[SEA, WHITE], [RED_CLOTH, WHITE], [SEA, WHITE], [ROSE, WHITE], [BLUE, WHITE], [RED_CLOTH, WHITE]][i] as [RGB, RGB]);
  for (const [i, z] of [-3.6, -8, -12.4, -17, -21.4, -26, -31].entries()) hang([-HALF - .2, 3.4, z], 90, 70 + i, 3.9, 2.7 + (i % 3) * .2, [[RED_CLOTH, WHITE], [ROSE, WHITE], [RED_CLOTH, WHITE], [SEA, WHITE], [RED_CLOTH, WHITE], [BLUE, WHITE], [RED_CLOTH, WHITE]][i] as [RGB, RGB]);
  hang([-HALF + .5, 3.45, 4.6], 90, 81, 4, 2.4, [RED_CLOTH, WHITE]);
  s.at([HALF - .4, 0, OPEN + 1.9], -90, () => shop(s, { wide: 3.6, high: 2.7, room: ROOMS.goods, lit: .5, front: 'wood-planks' }));

  // (pots and stems wear the walls' material, leaves one of their own: the sun shines through them a little)
  const plant = <O extends object>(at: V3, turn: number, grow: (s: Shape, o: O & { of: 'stand' | 'leaves' }) => void, o: O): void => { s.at(at, turn, () => grow(s, { ...o, of: 'stand' })); green.at(at, turn, () => grow(green, { ...o, of: 'leaves' })); };
  // a lean-to of tin in the lower right corner, and pots on the wall of our own balcony, close to the lens
  s.at([HALF + .5, 3.35, 5.6], -90, () => tinRoof(s, 4.6, 2.6, .8));
  plant([-1.42, 3.62, 9.85], 20, leafPot, { seed: 5, size: .36, close: true }); plant([-1.1, 3.56, 10.1], 130, leafPot, { seed: 9, size: .28, close: true });
  plant([.52, 3.32, 9.1], 200, bougainvillea, { seed: 3, size: .42, close: true }); plant([.1, 3.35, 9.5], 70, leafPot, { seed: 12, size: .3, close: true });
  // green over the ledges
  for (const [x, y, z, turn, wide, drop, flowers, seed] of [[-HALF + 1.08, 7, 1.6, 90, 3.6, 1.2, .35, 1], [-HALF, 7.4, -7, 90, 3, 2.2, 0, 2], [HALF + .1, 8.6, -15, -90, 3, 2.4, .1, 3], [HALF + 3.6, 9.4, OPEN + .4, 0, 2.6, 3, 0, 4], [-HALF, 9.6, -16, 90, 3, 2.6, .5, 5]] as const) plant([x, y, z], turn, vines, { seed, wide, drop, flowers });

  // painted signs, one word each, as in the picture
  for (const [id, side, z, y, wide, tall] of [['day-teahouse', -1, .2, 4.5, 1.02, 2.1], ['day-roast', -1, -6.2, 3.5, .84, 1.95], ['day-pharmacy', 1, OPEN + .5, 5, .98, 2.3]] as const) {
    const off = side < 0 ? -HALF + 1.25 : HALF + 1.5;
    s.at([off, y, z], 0, () => signBoard(s, id, { wide, tall, both: true })); s.tube([[side < 0 ? -HALF : HALF, y + tall + .12, z], [off + wide * .6, y + tall + .12, z]], .03, { scan: 'metal-flaking', tint: [.8, .6, .5], grime: .8 }, 6);
  }
  // wires from house to house: their shadows lie on the stones (no washing here, it would hang before the palace)
  for (let i = 0; i < 16; i++) { const z = 3 - i * 2.6 - r() * 1.5, deep = Math.max(0, -z - 6) * .11, y0 = 7.2 + deep + r() * 4, y1 = 7.2 + deep + r() * 4, sag = .35 + r() * .5; s.tube(Array.from({ length: 9 }, (_, k): V3 => [-HALF - .8 + (HALF * 2 + 1.6) * k / 8, y0 + (y1 - y0) * k / 8 - Math.sin(k / 8 * Math.PI) * sag, z - k * .32]), .013 + r() * .012, { scan: 'plain', tint: [.03, .03, .03] }, 4); }

  if (goods) {
    // what is sold, and what stands about because somebody will need it in a minute
    s.at([HALF - 1.7, 0, OPEN + 2.1], -90, () => stall(s, { seed: 11, wide: 3, goods: ['melons', 'oranges', 'tomatoes'], bar: 2.2 })); s.at([HALF - 2.1, 2.1, OPEN + 2.9], -90, () => bananas(s, { seed: 4 }));
    for (const [i, z] of [OPEN - 2.6, OPEN - 7, OPEN - 11.4, OPEN - 15.8, OPEN - 20.4].entries()) s.at([HALF - 1.7, 0, z], -90, () => stall(s, { seed: 20 + i, wide: 2.8, far: i > 1 }));
    for (const [i, z] of [-3.6, -8, -12.4, -17, -21.4, -26, -31].entries()) s.at([-HALF + 1.7, 0, z], 90, () => stall(s, { seed: 30 + i, wide: 2.8, far: i > 2 }));
    s.at([-HALF + 1.5, 2.5, -3.6], 90, () => fishStrings(s, { seed: 2, wide: 2.6 }));
    for (const [x, z, turn, of, seed] of [[HALF - 1.9, OPEN + 4.7, -90, 'mixed', 1], [-HALF + 2.2, -1.2, 90, 'baskets', 2], [-HALF + 2.1, -5.8, 90, 'cartons', 3], [HALF - 1.9, OPEN - .4, -90, 'crates', 4], [-HALF + 2, -10.2, 90, 'mixed', 5], [HALF - .9, 3.6, -90, 'crates', 6], [-HALF + 1.9, -14.7, 90, 'baskets', 7], [HALF - 1.8, OPEN - 4.8, -90, 'cartons', 8], [HALF - 1, -2.4, -90, 'mixed', 9], [HALF - 2, OPEN - 9.2, -90, 'baskets', 10], [-HALF + 2, -19.2, 90, 'crates', 11]] as const) s.at([x, 0, z], turn, () => stack(s, of, { seed }));
    // the cook's counter at the rail, with her pots and bowls
    s.box([HALF - 1.25, .86, .2], [HALF - .6, .9, 2.2], { scan: 'metal-sheet', tint: [1.5, 1.5, 1.5], grime: .5 }, { bevel: .01 }); s.box([HALF - 1.2, 0, .26], [HALF - .65, .86, 2.14], { scan: 'wood-planks', tint: [1.1, 1, .9], grime: 1 }, { skip: 'yY' });
    for (const [x, z, q, high] of [[3.95, 1.1, .2, .18], [4.08, 1.68, .16, .15]] as const) { const steel: Paint = { scan: 'plain', tint: [.36, .37, .38], wet: .7, metal: .8 }; s.tube([[x, .9, z], [x, .9 + high, z]], q, steel, 20); s.tube([[x, .9 + high - .035, z], [x, .9 + high - .03, z]], q * .97, { scan: 'plain', tint: [.3, .22, .12], wet: .8 }, 20, true); }
    for (const [x, z] of [[3.92, .42], [4.12, .48], [3.95, .66], [4.15, .72]] as const) s.tube([[x, .9, z], [x, .965, z]], .085, { scan: 'plain', tint: [.55, .57, .6], wet: .5 }, 14, true);
    s.at([HALF - 1.75, 0, OPEN + 5.9], 10, () => gasBottle(s, { seed: 1, colour: 'orange' })); s.at([HALF - 1.35, 0, OPEN + 6.1], 80, () => gasBottle(s, { seed: 2, colour: 'blue' }));
    s.at([-.9, 0, -11.5], -82, () => handcart(s, { seed: 3, load: 'baskets' })); s.at([-HALF + 1.55, 3.9, .9], 30, () => birdCage(s, { seed: 5, bird: 'green' })); s.at([HALF - 1.6, 3, OPEN - .6], 0, () => birdCage(s, { seed: 6, bird: 'yellow' }));
  }

  s.at([0, 0, END - 7], 0, () => palace(s));
  // the other side of the drop, wall behind wall, and a bridge over to it
  TOWERS.forEach(([x, z, wide, top], i) => { const away = { skins: AWAY, day: true, dots: i < 4 }; s.at([x, DROP, z], 0, () => farWall(s, wide, top - DROP, 731 + i, false, -1, false, away)); s.at([x - wide / 2, DROP, z - 8], -90, () => farWall(s, 16, top - DROP, 741 + i, false, 1, false, away)); });
  s.at([92, 3, -112], 0, () => coveredBridge(s, { long: 60, wide: 4, roof: 'tin', seed: 5, lit: 0 })); s.at([112, -24, -170], 0, () => coveredBridge(s, { long: 60, wide: 4, roof: 'tin', seed: 6, lit: 0 }));
}
