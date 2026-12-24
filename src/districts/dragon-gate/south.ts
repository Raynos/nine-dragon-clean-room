// The south side of Dragon Gate Square: the city's rock terrace behind the temple, paved, and closed by a row of houses. The street south leaves
// under a house (the passage); the bridge to the West Market leaves in the south-west, the one to the New Tower in the south-east.
import type { Solid } from '../../core/place';
import { lanterns, signShape } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { tableLamp, type TableAt } from '../../life/table-look';
import { CARDS } from '../../zone/city/district';
import { drop } from './drop';
import { LEDGE } from './rim';
import { FLOOR, HOUSES } from './plan';

/** the paved ground: x0, x1, z0, z1. Its floor is the rock, level at 250 */
export const TERRACE = [-31.4, 34, 145.2, 151.6] as const;
/** the house over the street south, and the passage under it: x0, x1 and its height */
export const OVER = [-6, 8, 151.3, 157, 262] as const, PASSAGE = [-1.7, 3.7, 4.2] as const;
const STONE: Paint = { scan: 'concrete-stained', tint: [.86, .8, .72], wet: .8, grime: .8 }, RED: Paint = { scan: 'plaster-pink', tint: [1.05, .18, .11], wet: .9, grime: .5 }, KERB: Paint = { scan: 'paving-granite', tint: [.86, .8, .72], wet: .85, grime: .45 }, GOLD: Paint = { scan: 'plaster-pink', tint: [1.5, .95, .3], wet: .8, grime: .3 };
const WARM = [1, .62, .3] as const, RAD = Math.PI / 180;
/** the wall between the bridge to the west and the first house: from, to */ const WALL = [[-29, 151.7], [-35.4, 153]] as const;
/** the gate in it: from, to (metres along it) and how high */ const GATE = [1.5, 5, 2.9] as const;
/** the wall between the last house of the row and the slanted one: x0, x1, z0, z1 */ const NOOK = [17.1, 18.9, 155.1, 155.4] as const;

/** the slanted house's end that looks at the tower's bridge, as one sees it: left, right */ const END = [[34.62, 155.22], [30.62, 148.29]] as const;

/** where they play at dice, under a cloth on two poles: he sits in the west and looks along the row. The lamp's wire is tied to the pole across */
export const DICE: TableAt = { id: 'square', at: { x: -22.6, y: FLOOR, z: 147.8 }, turn: Math.PI, hangs: 3.3 }; const TENT = 1.75;
/** and at cards, 5 m farther along, under a tin roof on four posts */
export const CARD_TABLE: TableAt = { id: 'square cards', at: { x: -17.6, y: FLOOR, z: 147.8 }, turn: Math.PI, hangs: 3.3 }; const TIN = 1.7;

/** The barrier before the bridge to the west, as long as nobody may go over: its middle, half its length and its turn (it looks at the square). The city's shutter stands 0.9 m behind it */
const BARRIER = { at: [-32.57, 150.32], half: 3.1, turn: 54.3 } as const, shut = (): boolean => !CARDS.some((c) => c.id === 'west-market' && c.open);
function barrier(b: Block): void {
  const s = b.walls, { at: [x, z], half, turn } = BARRIER, PALE: Paint = { scan: 'wood-planks', tint: [1.5, 1.35, 1.1], wet: .5, grime: .6 }, STRIPE: Paint = { scan: 'wood-planks', tint: [1, .13, .08], wet: .5, grime: .55 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.3, 1, .8], wet: .5, grime: .6 };
  s.at([x, FLOOR, z], turn, () => {
    // three trestles, two striped planks over them
    for (const u of [-half + .35, 0, half - .35]) for (const k of [-1, 1]) s.tube([[u, 0, k * .34], [u, 1.16, k * .04]], .045, WOOD, 6, true);
    const n = 12, step = half * 2 / n; for (const y of [.5, .92]) for (let i = 0; i < n; i++) s.box([-half + i * step, y, .1], [-half + (i + 1) * step, y + .2, .14], i % 2 ? PALE : STRIPE);
    // the board on two posts, and a red lamp at each end
    for (const u of [-1.25, 1.25]) s.box([u - .05, 0, -.06], [u + .05, 2.5, .04], WOOD, { skip: 'y', bevel: .01 }); s.box([-1.5, 1.3, .04], [1.5, 2.4, .1], WOOD, { bevel: .015 });
    const wide = 2.1, tall = wide / signShape('bridge-closed'); s.board({ id: 'bridge-closed', at: [-wide / 2, 1.85 - tall / 2, .108], wide, tall, glow: .25 });
    s.tube([[0, 2.4, .05], [0, 2.75, .1], [0, 2.72, .5]], .015, WOOD, 5); s.lamp({ at: [0, 2.6, .75], colour: WARM, power: 26, reach: 5, kind: 'sign' });
    for (const u of [-half + .35, half - .35]) { s.tube([[u, 1.14, .1], [u, 1.36, .1]], .075, { scan: 'plain', tint: [1, .16, .05], glow: .9 }, 8, true); s.lamp({ at: [u, 1.35, .4], colour: [1, .2, .08], power: 9, reach: 3.5, kind: 'lamp' }); }
  });
}

export function south(b: Block): void {
  const s = b.walls, y = FLOOR, [x0, x1, z0, z1, top] = OVER, [p0, p1, high] = PASSAGE;
  // the seam between deck and terrace
  s.box([-30.4, y - .1, 144.95], [32.4, y + .04, 145.45], KERB, { skip: 'y', bevel: .02 }); drop(b);
  // the city's slab of the street south lies 10 cm higher: a step of granite from its edge on
  s.box([-5.06, y - .1, 149.94], [7.06, y + .12, z1 + .2], KERB, { skip: 'y', bevel: .03 });
  // the house over the street: two feet of wall, red posts, a beam with gold, and its storeys above
  for (const [a, c] of [[x0, p0], [p1, x1]] as const) s.box([a, y, z0], [c, y + high, z1], STONE, { skip: 'yY' });
  for (const x of [p0, p1]) s.box([x - .22, y, z0 - .14], [x + .22, y + high, z0 + .3], RED, { bevel: .04 });
  s.box([p0, y + high, z0], [p1, y + high + .02, z1], STONE, { skip: 'Y' }); s.box([x0, y + high, z0 - .16], [x1, y + high + .5, z0 + .02], RED, { bevel: .03 }); s.box([x0, y + high + .5, z0 - .2], [x1, y + high + .6, z0 + .02], GOLD);
  facade(b, { left: [x1, z0 - .03], right: [x0, z0 - .03], from: y + high + .6, top, seed: 977, reach: 1 }); s.box([x0, y + high, z0 + .02], [x1, top - .02, z1], STONE, { skip: 'y' });
  for (const x of [p0 + .8, p1 - .8]) s.lamp({ at: [x, y + high - .5, z0 - .3], colour: WARM, power: 34, reach: 8, kind: 'lamp' });
  lanterns(s, [p0, y + high - .1, z0 - .35], [p1, y + high - .1, z0 - .35], { seed: 91, count: 5 });
  for (const [x, sign] of [[-3.9, 'store'], [5.9, 'pharmacy']] as const) b.draw('board', [x, y + 2.75, z0 - .02], 180, { seed: Math.round(x) + 50, wide: 3, sign, open: true });
  // the wall that ends the terrace in the west
  const [[ax, az], [bx, bz]] = WALL, long = Math.hypot(bx - ax, bz - az);
  // with the gate to the terrace over the gorge (../lantern-terrace): red posts, a beam, its board and lanterns
  s.at([ax, y, az], Math.atan2(-(bz - az), bx - ax) / RAD, () => {
    const [g0, g1, up] = GATE; for (const [a, c] of [[0, g0], [g1, long]] as const) s.box([a, -.4, -.2], [c, 3.4, .2], STONE, { skip: 'y' }); s.box([g0, up, -.2], [g1, 3.4, .2], STONE, { skip: 'xX' }); s.box([-.05, 3.4, -.32], [long + .05, 3.55, .32], RED);
    for (const x of [g0, g1]) s.box([x - .17, 0, -.3], [x + .17, up + .1, .3], RED, { bevel: .04 }); s.box([g0, up - .02, -.3], [g1, up + .16, .3], RED, { bevel: .03 }); s.box([g0, -.1, -.3], [g1, .1, .3], KERB, { skip: 'y', bevel: .03 });
    lanterns(s, [g0 + .2, up - .05, -.36], [g1 - .2, up - .05, -.36], { seed: 97, count: 3 });
  });
  // (the rock between the terrace, the wall and the bridge is the city's, and bare)
  s.quad([-28.9, y + .015, 151.75], [-31.5, y + .015, 146.9], [-35.8, y + .015, 150.2], [-35.4, y + .015, 153], { ...KERB, scan: 'paving-slabs' });
  // the wall is where the porters' notices hang: two boards under a lamp each, crates and green at its foot
  s.at([ax, y, az], Math.atan2(-(bz - az), bx - ax) / RAD + 180, () => { for (const x of [-.95, -5.75]) { s.tube([[x, 3.05, .2], [x, 3.12, .75]], .02, { scan: 'metal-green', tint: [.35, .5, .45], wet: .8, grime: .6 }, 5); s.lamp({ at: [x, 2.85, .75], colour: WARM, power: 26, reach: 6, kind: 'lamp' }); } });
  { const turn = Math.atan2(-(bz - az), bx - ax) / RAD + 180, on = (d: number, up: number, out: number): V3 => { const k = d / long; return [ax + (bx - ax) * k - (bz - az) / long * -out, y + up, az + (bz - az) * k + (bx - ax) / long * out]; };
    b.draw('board', on(5.75, 1.75, .22), turn, { seed: 64, wide: 1.5, high: 1, sign: 'store', open: true });
    b.draw('crates', on(.75, 0, .75), turn, { seed: 7 }); b.draw('pot', on(5.9, 0, .5), 80, { seed: 34, high: .6 }); }
  // and one in the cleft beside the slanted house, through which he would get behind the row
  s.box([NOOK[0], y - .1, NOOK[2]], [NOOK[1], y + 3.4, NOOK[3]], STONE, { skip: 'y' }); s.box([NOOK[0], y + 3.4, NOOK[2] - .12], [NOOK[1], y + 3.55, NOOK[3] + .12], RED);
  // the slanted house's end towards the tower's bridge, and the ground before it up to the gate south
  for (const q of [[[34.12, 151.55], [32.42, 151.55], [34.57, 155.25], [36.7, 155.87]], [[36.7, 155.87], [34.57, 155.25], [34.57, 156.3], [36.7, 156.3]]] as const) s.quad([q[0][0], y + .015, q[0][1]], [q[1][0], y + .015, q[1][1]], [q[2][0], y + .015, q[2][1]], [q[3][0], y + .015, q[3][1]], { ...KERB, scan: 'paving-slabs' });
  const [[ex, ez], [fx, fz]] = END, wide = Math.hypot(fx - ex, fz - ez), way = Math.atan2(-(fz - ez), fx - ex) / RAD;
  s.at([ex, y, ez], way, () => { s.box([0, -.1, -.02], [wide, 3.2, .1], { scan: 'tile-worn', tint: [.8, .84, .74], wet: .8, grime: .7 }, { skip: 'y' }); s.box([-.04, 3.2, -.02], [wide + .04, 3.36, .34], RED, { bevel: .03 }); s.box([0, -.1, .1], [wide, .32, .16], KERB, { bevel: .02 });
    for (const x of [2.1, 5.9]) { s.tube([[x, 3.1, .1], [x, 3.16, .62]], .02, { scan: 'metal-green', tint: [.35, .5, .45], wet: .8, grime: .6 }, 5); s.lamp({ at: [x, 2.9, .75], colour: WARM, power: 30, reach: 7, kind: 'lamp' }); } });
  facade(b, { left: [ex, ez], right: [fx, fz], from: y + 3.36, top: 257.3, seed: 1213, reach: .8 });
  { const on = (d: number, up: number, out: number): V3 => { const c = Math.cos(way * RAD), n = Math.sin(way * RAD); return [ex + c * d + n * out, y + up, ez - n * d + c * out]; };
    b.draw('board', on(2.1, 1.8, .14), way, { seed: 83, wide: 2, high: 1.1, sign: 'pharmacy', open: true }); b.draw('board', on(5.9, 1.8, .14), way, { seed: 86, wide: 2.2, high: 1.1, sign: 'tea', open: true });
    b.draw('crates', on(3.9, 0, .62), way, { seed: 9 }); b.draw('pot', on(.5, 0, .5), 40, { seed: 37, high: .8 }); b.draw('pot', on(6.3, 0, .5), 10, { seed: 39, high: .7 }); }
  // the players' roof
  { const { x, z } = DICE.at, high = 3.35, pole: Paint = { scan: 'metal-green', tint: [.35, .5, .45], wet: .8, grime: .6 };
    for (const e of [-1, 1]) { s.tube([[x, y, z + e * TENT], [x, y + high, z + e * TENT]], .045, pole, 7); s.box([x - .2, y, z + e * TENT - .2], [x + .2, y + .14, z + e * TENT + .2], KERB, { skip: 'y', bevel: .02 }); } s.tube([[x, y + high, z - TENT - .1], [x, y + high, z + TENT + .1]], .035, pole, 6);
    for (const k of [90, 270]) b.draw('awning', [x, y + high, z], k, { seed: 131, wide: 3.7, reach: 1.9 });
    lanterns(s, [x, y + high - .1, z - TENT], [x, y + high - .1, z + TENT], { seed: 73, count: 2 }); s.lamp(tableLamp(DICE)); }
  { const { x, z } = CARD_TABLE.at, low = 2.95, high = 3.5, post: Paint = { scan: 'wood-dark', tint: [1.3, 1, .8], wet: .5, grime: .6 };
    for (const u of [-1, 1]) for (const e of [-1, 1]) { const top = e < 0 ? high : low; s.box([x + u * TIN - .05, y, z + e * TIN - .05], [x + u * TIN + .05, y + top, z + e * TIN + .05], post, { skip: 'y' }); s.box([x + u * TIN - .15, y, z + e * TIN - .15], [x + u * TIN + .15, y + .12, z + e * TIN + .15], KERB, { skip: 'y', bevel: .02 }); }
    for (const e of [-1, 1]) { const top = e < 0 ? high : low; s.box([x - TIN - .25, y + top - .1, z + e * TIN - .05], [x + TIN + .25, y + top, z + e * TIN + .05], post); }
    // five sheets, no two alike, each a little over the next
    for (let i = 0; i < 5; i++) { const a = x - 2.15 + i * .86, c = a + .9, k = i % 2 * .025, h = (q: number): number => y + (high + low) / 2 + .03 + k - q / TIN * (high - low) / 2, f = -2.15 - i % 3 * .06, g = 2.2 + i % 2 * .12, t = [1, .72, .9, 1.1, .8][i]!, tin: Paint = { scan: 'roof-tin', tint: [t, t * .92, t * .82], wet: .7, grime: .8 };
      s.quad([a, h(g), z + g], [c, h(g), z + g], [c, h(f), z + f], [a, h(f), z + f], tin); s.quad([a, h(f) - .02, z + f], [c, h(f) - .02, z + f], [c, h(g) - .02, z + g], [a, h(g) - .02, z + g], tin); }
    lanterns(s, [x - TIN, y + high - .15, z - TIN], [x + TIN, y + high - .15, z - TIN], { seed: 75, count: 3 }); s.lamp(tableLamp(CARD_TABLE)); }
  if (shut()) barrier(b);
  // rails where the terrace ends over the drop, beside the two bridges
  b.draw('rail', [-30.75, y, 145.6], 60, { seed: 21, wide: 1.6 }); b.draw('rail', [LEDGE.x, y, (LEDGE.z0 + LEDGE.z1) / 2], 90, { seed: 22, wide: LEDGE.z1 - LEDGE.z0 }); b.draw('rail', [(32.05 + LEDGE.x) / 2, y, LEDGE.z0], 0, { seed: 23, wide: LEDGE.x - 32.05 });
  for (const [x, z, i] of [[-24.6, 150.6, 1], [-17.4, 150.7, 2]] as const) b.draw('crates', [x, y, z], i * 50, { seed: i });
  b.draw('cart', [-9.6, y, 148.6], 80, { seed: 12 });
}
/** solid: the house over the street, the new house in the west, the wall and the rails (the other houses are the city's) */
export function southStops(): Solid[] {
  const [x0, x1, z0, z1, top] = OVER, [p0, p1, high] = PASSAGE, [hx0, hx1, hz0, hz1, htop] = HOUSES.south0!;
  const box = (a: number, c: number, lo: number, hi: number, e: number, f: number, yaw = 0): Solid => ({ tone: 'wall', x: (a + c) / 2, y: (lo + hi) / 2, z: (e + f) / 2, hx: (c - a) / 2, hy: (hi - lo) / 2, hz: (f - e) / 2, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
  const [[ax, az], [bx, bz]] = WALL, long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax);
  return [
    /* (the strip outside the terrace in the east: it was drawn, and held nobody) */ { ...box(31.6, TERRACE[1], FLOOR - .4, FLOOR, TERRACE[2], 148.6), tone: 'floor' },
    box(x0, p0, FLOOR, top, z0, z1), box(p1, x1, FLOOR, top, z0, z1), box(p0, p1, FLOOR + high, top, z0, z1), box(hx0, hx1, FLOOR, htop, hz0, hz1), /* (far higher than it is drawn: he would climb over it and fall) */ ...([[0, GATE[0], 0], [GATE[0], GATE[1], GATE[2]], [GATE[1], long, 0]] as const).map(([a, c, up]) => { const k = (a + c) / 2 / long, x = ax + (bx - ax) * k, z = az + (bz - az) * k; return box(x - (c - a) / 2, x + (c - a) / 2, FLOOR + up, FLOOR + 12, z - .2, z + .2, turn); }),
    ...(shut() ? [box(BARRIER.at[0] - BARRIER.half, BARRIER.at[0] + BARRIER.half, FLOOR, FLOOR + 1.2, BARRIER.at[1] - .3, BARRIER.at[1] + .3, BARRIER.turn * RAD)] : []), ...[-1, 1].map((e) => box(DICE.at.x - .12, DICE.at.x + .12, FLOOR, FLOOR + 3.3, DICE.at.z + e * TENT - .12, DICE.at.z + e * TENT + .12)), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, e]) => box(CARD_TABLE.at.x + u! * TIN - .09, CARD_TABLE.at.x + u! * TIN + .09, FLOOR, FLOOR + 3, CARD_TABLE.at.z + e! * TIN - .09, CARD_TABLE.at.z + e! * TIN + .09)), box(NOOK[0], NOOK[1], FLOOR, FLOOR + 3.5, NOOK[2], NOOK[3]), box(-31.55, -29.95, FLOOR, FLOOR + 1.1, 145.53, 145.67, 60 * RAD), box(LEDGE.x - .07, LEDGE.x + .07, FLOOR, FLOOR + 1.1, LEDGE.z0, LEDGE.z1), box(32.05, LEDGE.x, FLOOR, FLOOR + 1.1, LEDGE.z0 - .07, LEDGE.z0 + .07),
  ];
}
