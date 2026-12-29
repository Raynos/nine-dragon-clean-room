// The temple stores the parade poles between dances. Its dressed walls and the empty room in
// city piece 3398 share the same dimensions. Cut the room first, then the door in its front wall.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';

export const ROOM = { min: { x: -6.25, y: 250, z: 133.3 }, max: { x: 8.25, y: 254.45, z: 140.7 } };
export const DOOR = { min: { x: -.35, y: 250, z: 133 }, max: { x: 2.35, y: 253.5, z: 133.3 } };
export const OLD_POST = { min: { x: .65, y: 249.95, z: 131.45 }, max: { x: 1.35, y: 255.25, z: 132.15 } };
export const JAMBS = [-.75, 2.75] as const;
const { min: a, max: b } = ROOM;
const CLAY: Paint = { scan: 'tile-worn', tint: [.72, .44, .32], wet: .12, grime: .2 };
const WOOD: Paint = { scan: 'wood-dark', tint: [.91, .67, .56], wet: .15, grime: .32 };
const BEAM: Paint = { scan: 'wood-planks', tint: [.84, .29, .19], wet: .3, grime: .35 };
const JADE: Paint = { scan: 'plain', tint: [.032, .18, .136], wet: .22 };
const CANE: Paint = { scan: 'plain', tint: [.58, .34, .12], wet: .23, grime: .15 };
const GOLD: Paint = { scan: 'plain', tint: [.78, .49, .14], metal: .75, wet: .55 };
const PAPER: Paint = { scan: 'plain', tint: [1, .65, .4], glow: .085 };
const WICK: Paint = { scan: 'plain', tint: [1, .69, .25], glow: .55 };
const Y = a.y + .08;
const volume = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });

/** The roof and each wall stop the lamp on their side. The threshold admits light. */
export const hallShade = [
  volume(-6.5, 8.5, b.y, 255.2, 133, 141), volume(-6.5, a.x, a.y, b.y, 133, 141),
  volume(b.x, 8.5, a.y, b.y, 133, 141), volume(a.x, b.x, a.y, b.y, b.z, 141),
  volume(a.x, DOOR.min.x, a.y, b.y, 133, a.z), volume(DOOR.max.x, b.x, a.y, b.y, 133, a.z),
  volume(DOOR.min.x, DOOR.max.x, DOOR.max.y, b.y, 133, a.z),
].map(q => ({ ...q, yaw: 0 }));

const benches = [
  volume(-1.05, 3.05, Y, Y + .92, 139.55, 140.54),
  volume(-5.95, -5.18, Y, Y + .45, 135, 139.62),
  volume(7.14, 8.06, Y, Y + 2.96, 134.54, 139.5),
];
export function hallStops(): Solid[] {
  const walls = [...benches, ...JAMBS.map(x => volume(x - .32, x + .32, a.y, 255.2, 131.48, 132.12))];
  return [
    { ...volume(a.x, b.x, a.y, Y, a.z, b.z), tone: 'floor' },
    { ...volume(-.4, 2.4, a.y, a.y + .16, 132.8, 133.31), tone: 'floor' },
    ...walls.map((q): Solid => ({ ...q, tone: 'wall' })),
  ];
}

/** Two bands of repairs on the floor. The damp one narrows as feet dry on the way inside. */
function tiles(s: Shape, near: Shape): void {
  const w = (b.x - a.x) / 16, d = (b.z - a.z) / 8;
  s.box([a.x, Y - .05, a.z], [b.x, Y - .012, b.z], WOOD, { skip: 'yxXzZ' });
  for (let i = 0; i < 16; i++) for (let k = 0; k < 8; k++) {
    const x = a.x + i * w, z = a.z + k * d, damp = Math.abs(x + w / 2 - 1) < 1.1 - .085 * k;
    const tone = (.86 + (i * 19 + k * 7) % 9 * .028) * (damp ? .68 : 1);
    s.box([x + .006, Y - .014, z + .006], [x + w - .006, Y, z + d - .006],
      { ...CLAY, tint: [.86 * tone, .55 * tone, .39 * tone], wet: damp ? .82 : .13 }, { skip: 'yxXzZ' });
  }
  for (let k = 0; k < 9; k++) {
    const x = 1 + (k % 2 ? -.1 : .1) + .15 * Math.sin(k * .8), z = 133.75 + k * .52;
    const wet: Paint = { ...CLAY, tint: [.23 + k * .031, .15 + k * .016, .11 + k * .012], wet: .92 - .07 * k };
    near.at([x, Y, z], k % 2 ? -8 : 8, () => {
      near.box([-.05, 0, -.12], [.05, .003, -.05], wet, { skip: 'yxXzZ' });
      near.box([-.055, 0, -.025], [.055, .003, .12], wet, { skip: 'yxXzZ' });
    });
  }
}

/** Both faces of the four paper windows. The outer carved lattice belongs to temple.ts. */
function windows(s: Shape, near: Shape): void {
  for (const x of [-5, -2, 4, 7]) {
    s.box([x - 1.17, Y + 1.02, a.z], [x + 1.17, Y + 3.17, a.z + .025], PAPER, { skip: 'xXzyY' });
    for (const dx of [-1.18, 0, 1.18]) s.box([x + dx - .04, Y, a.z], [x + dx + .04, Y + 3.8, a.z + .11], BEAM, { skip: 'zyY' });
    for (const dy of [1, 3.19]) s.box([x - 1.2, Y + dy - .05, a.z], [x + 1.2, Y + dy + .05, a.z + .12], BEAM, { skip: 'zxX' });
    for (const dx of [-.8, -.4, .4, .8]) near.box([x + dx - .015, Y + 1, a.z + .035], [x + dx + .015, Y + 3.19, a.z + .065], WOOD, { skip: 'zyY' });
    for (const dy of [1.52, 2.08, 2.63]) near.box([x - 1.16, Y + dy, a.z + .03], [x + 1.16, Y + dy + .032, a.z + .06], WOOD, { skip: 'zxX' });
  }
}

export function hall(s: Shape, near: Shape): void {
  tiles(s, near);
  // The plaster faces into the room. Four panels behind the table and the two door leaves have real thickness.
  const wall: Paint = { scan: 'plaster-pink', tint: [.68, .38, .26], wet: .04, grime: .25 };
  for (const { x, y, z, hx, hy, hz } of hallShade)
    s.box([x - hx + .005, y - hy + .005, z - hz + .005], [x + hx - .005, y + hy - .005, z + hz - .005], wall);
  windows(s, near);
  for (const side of [-1, 1]) {
    const x = 1 + 1.29 * side;
    s.box([x - .05, Y, a.z - .26], [x + .05, Y + 3.34, a.z + 1.04], BEAM, { skip: 'y' });
    for (const dy of [.28, 1.64, 2.99]) near.box([x - .063, Y + dy, a.z - .25], [x + .063, Y + dy + .09, a.z + 1], GOLD);
    near.tube([[x, Y + 1.16, a.z + .73], [x - side * .11, Y + 1.16, a.z + .73], [x - side * .11, Y + 1.03, a.z + .73], [x, Y + 1.03, a.z + .73]], .018, GOLD, 6);
  }
  for (const z of [133.72, 135.86, 138.1, 140.27]) {
    s.box([a.x, b.y - .28, z - .12], [b.x, b.y, z + .12], BEAM, { skip: 'xXY' });
    for (const x of [a.x, b.x - .21]) s.box([x, Y, z - .11], [x + .21, b.y - .28, z + .11], WOOD, { skip: 'yY' });
  }
  // The two lamps reuse the hall's existing pools.
  for (const z of [134.5, 139.5]) {
    s.tube([[1, 253.5, z], [1, b.y, z]], .021, WOOD, 5);
    s.tube([[1, 253, z], [1, 253.57, z]], .28, PAPER, 10, true);
    for (const y of [253, 253.51]) s.tube([[1, y, z], [1, y + .06, z]], .29, GOLD, 10);
  }
  // The west bench and the offering table. The front edges of both are worn through to bare wood.
  for (const { x, y, z, hx, hy, hz } of benches.slice(0, 2)) {
    const top = y + hy;
    s.box([x - hx, top - .12, z - hz], [x + hx, top, z + hz], BEAM, { top: WOOD });
    for (const dx of [hx - .11, .11 - hx]) for (const dz of [hz - .11, .11 - hz])
      s.box([x + dx - .06, Y, z + dz - .06], [x + dx + .06, top - .12, z + dz + .06], WOOD, { skip: 'yY' });
  }
  for (const [i, x] of [-.55, .48, 1.52, 2.55].entries()) {
    s.box([x - .48, Y + 1.1, 140.55], [x + .48, Y + 3.5, 140.68], BEAM);
    // A reed in four seasons. The last panel has only one gold leaf left.
    const side = i < 2 ? 1 : -1, height = [2.5, 2.93, 2.8, 2.61][i];
    near.box([x - .413, Y + 1.19, 140.53], [x + .413, Y + 3.41, 140.55], i === 1 ? JADE : WOOD);
    for (const h of [1.23, 3.34]) near.box([x - .39, Y + h, 140.519], [x + .39, Y + h + .025, 140.53], GOLD);
    near.tube([[x - side * .13, Y + 1.44, 140.511], [x, Y + 2.21, 140.507], [x + side * .11, Y + height, 140.51]], .018, GOLD, 4);
    for (let k = 0; k < [4, 6, 5, 1][i]; k++) {
      const d = side * (k % 2 ? -1 : 1), h = Y + 1.74 + k * .18, u = x + (k - 2.5) * side * .028;
      near.tube([[u, h, 140.51], [u + d * .14, h + .17, 140.51], [u + d * .24, h + .2, 140.51]], .032, k % 3 ? GOLD : CANE, 4);
    }
    const tip = Y + 1.19 - .018 * (i * 7 % 4);
    near.tube([[x, Y + .92, 139.87], [x, tip, 139.87]], .048, RUST, 8);
    near.tube([[x, tip, 139.87], [x, tip + .07, 139.87]], .014, WICK, 5, true);
  }
  offerings(near);
  // East wall. The loops on the used poles are at hand height, the uncut bamboo still has its nodes.
  for (const z of [134.66, 139.38]) s.box([7.3, Y, z - .07], [7.45, Y + 2.8, z + .07], BEAM);
  for (const dy of [.1, 1.26, 2.52]) s.box([7.31, Y + dy, 134.6], [7.85, Y + dy + .11, 139.45], WOOD);
  for (let k = 0; k < 13; k++) {
    const z = 134.99 + k * .33, x = 7.46 + .08 * Math.sin(k), high = Y + 2.65 + k % 4 * .13;
    s.tube([[x, Y + .2, z], [x + .17, high, z]], .039, k % 4 ? CANE : BEAM, 6, true);
    for (const dy of [.48, .95, 1.4, 2.11]) {
      const u = x + .17 * (dy - .2) / (high - Y - .2);
      near.tube([[u, Y + dy, z], [u, Y + dy + .036, z]], .044, k % 4 ? WOOD : JADE, 6);
    }
    if (k % 4 === 0) near.tube([[x, Y + 1.42, z], [x - .14, Y + 1.24, z], [x - .1, Y + 1.1, z], [x, Y + 1.41, z]], .017, GOLD, 4);
  }
}

const RUST: Paint = { scan: 'plain', tint: [.65, .06, .03], wet: .32 };

function offerings(s: Shape): void {
  // The vessels stay with the close detail. Their lips catch the two hanging lamps.
  const floor = Y + .92, green: Paint = { scan: 'plain', tint: [.19, .56, .43], wet: .7 };
  const fruit: Paint = { scan: 'plain', tint: [.93, .23, .025], wet: .3 };
  function pot(x: number, z: number, paint: Paint, rings: [number, number][], sides = 10): void {
    const ring = (i: number, k: number): V3 => {
      const [h, r] = rings[k], a = i * 2 * Math.PI / sides;
      return [x + r * Math.cos(a), floor + h, z + r * Math.sin(a)];
    };
    for (let i = 0; i < sides; i++) for (let k = 1; k < rings.length; k++)
      s.quad(ring(i, k - 1), ring(i, k), ring(i + 1, k), ring(i + 1, k - 1), paint);
  }
  pot(1, 140, GOLD, [[0, .13], [.07, .11], [.11, .208], [.245, .202], [.27, .225], [.28, .192], [.225, .181]]);
  s.tube([[1, floor + .203, 140], [1, floor + .229, 140]], .184, CANE, 10, true);
  for (const i of [-2, -1, 0, 1, 2]) {
    const x = 1 + i * .052, h = floor + .74 - .037 * Math.abs(i);
    s.tube([[1 + i * .027, floor + .221, 140], [x, h, 140]], .009, RUST, 4);
    s.tube([[x, h, 140], [x, h + .022, 140]], .01, WICK, 4);
  }
  for (const x of [-.77, 2.77]) {
    pot(x, 140.23, green, [[0, .1], [.17, .16], [.31, .14], [.36, .064], [.51, .064], [.52, .097], [.54, .079]]);
    for (const d of [-1, 1]) {
      s.tube([[x, floor + .32, 140.23], [x + d * .09, floor + .79, 140.25], [x + d * .19, floor + .94, 140.24]], .014, CANE, 4);
      s.tube([[x + d * .13, floor + .84, 140.24], [x + d * .204, floor + .9, 140.24]], .06, RUST, 6, true);
    }
  }
  for (const x of [-.04, 2.05]) {
    pot(x, 139.98, PAPER, [[0, .115], [.074, .228], [.082, .218], [.045, .1]]);
    for (const [dx, dz, h] of [[0, -.08, .043], [-.092, .05, .053], [.09, .06, .049], [0, .02, .184]])
      pot(x + dx, 139.98 + dz, fruit, [[h, .033], [h + .064, .09], [h + .112, .079], [h + .16, .02]], 7);
  }
  for (let k = 0; k < 3; k++) {
    const x = 1.62 + k * .082, h = floor + .006 * k;
    s.box([x, h, 140.12], [x + .121, h + .006, 140.35], k === 1 ? RUST : PAPER);
    for (const z of [140.175, 140.24, 140.305]) s.box([x + .02, h + .006, z], [x + .038, h + .009, z + .034], WOOD);
  }
  // The replacement corner is visibly bluer. The teacher's end of the bench stays clear.
  s.box([.2, floor - .69, 139.525], [1.8, floor, 139.55], RUST);
  s.box([.2, floor - .69, 139.514], [.54, floor - .46, 139.528], JADE);
  for (let i = 0; i < 14; i++) {
    const x = .244 + i * .112;
    s.box([x, floor - .621, 139.505], [x + .065, floor - .604, 139.524], GOLD);
  }
  s.box([-5.01, Y + .025, 140.61], [6.16, Y + .76, 140.67], WOOD);
  s.box([-5.02, Y + .76, 140.55], [6.17, Y + .82, 140.68], BEAM);
}
