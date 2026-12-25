// North of the Kite Roofs' first street: it goes on along the cliff's lip, past the kite makers' hall, whose nine pairs of pillars are open on two sides, to the yard behind it where paper and
// washing dry, and to the ground at the cliff's corner where kites are flown against each other. The houses' walls, the hall and the roof over the yard are the city's own; what is ours is made
// out of this list (../quarter.ts). City metres.
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front } from '../../look/street/plan';
import { at, lineOf, type Piece, type Quarter } from '../quarter';

type XZ = readonly [x: number, z: number];
/** a hair over the city's own slabs */ export const Y = 395.13;
/** the cliff's lip, from the first street to the corner and on to the end of the flying ground */
export const RIM: readonly XZ[] = [[166.8, -178.6], [167, -188], [167.3, -194], [167.7, -203], [168.4, -207.5], [169.6, -212.8], [171.1, -218], [173.2, -223.5], [175.4, -227.4], [176.9, -232], [178.6, -237], [180, -241.4]];
export const rim = lineOf(RIM);
/** the flying ground: from the street's corner to the gardens' wall */
export const GROUND = { x1: 203.9, z0: -241.4, z1: -226 } as const;
/** where two fly against each other, side by side along the lip: his hands' place, the other's to his right, and the way both look (degrees), square to the lip */
export const LINES = { his: [180.6, -233.9], other: [181.76, -237.31], facing: -108.8 } as const;
/** the hall of the kite makers: its pillars stand in pairs, and this is the middle of each; its ceiling */
export const HALL = { x: 180.9, z: -206.5, ceiling: 402.1, pillars: [[176.5, -202.25, 86.5], [180.6, -202, 86.5], [184.7, -201.75, 86.5], [177.25, -207.35, 85], [181.35, -207, 85], [185.4, -206.6, 85], [178.7, -213.2, 83], [182.75, -212.7, 83], [186.85, -212.25, 83]] } as const;
/** the roof over the yard, that one can climb: its middle, half its size and its top inside the parapet */
export const COVER = { x: 191.1, z: -190.2, hx: 5.95, hz: 3.5, top: 401.33 } as const;

/** one of the city's houses: its middle, its size along its own axes, and its turn */
interface House { x: number; z: number; wide: number; deep: number; yaw: number }
const house = (x: number, z: number, wide: number, deep: number, yaw: number): House => ({ x, z, wide, deep, yaw });
/** between the street and the yard, beyond the yard, and the last one before the flying ground */
const BLOCK = [house(179.8, -182.8, 8, 10, 88.6), house(180, -190.6, 7.7, 10, 87.9)] as const, LAST = house(186, -220.8, 5.1, 10, 80.6);
const EAST = [house(203, -182.3, 7.7, 12, 88.6), house(203.2, -189.8, 7.3, 12, 87.9), house(203.5, -197.3, 7, 12, 87.3), house(204, -202.9, 4.2, 12, 85.8), house(205, -207.5, 5.6, 12, 84), house(206.6, -212.2, 5.2, 12, 82.2), house(208.9, -217, 3.9, 12, 80.6)] as const;
const OUT = .04;
/** a side of it, from its left to its right end as one sees it from outside. (Turned by nearly 90 degrees: its own x runs to the north, its own z to the east) */
function side({ x, z, wide, deep, yaw }: House, of: 'west' | 'east' | 'north'): { left: XZ; right: XZ } {
  const t = yaw * Math.PI / 180, n = [Math.cos(t), -Math.sin(t)] as const, e = [Math.sin(t), Math.cos(t)] as const, p = (north: number, east: number): XZ => [x + n[0] * north + e[0] * east, z + n[1] * north + e[1] * east], w = wide / 2, d = deep / 2 + OUT;
  return of === 'west' ? { left: p(w, -d), right: p(-w, -d) } : of === 'east' ? { left: p(-w, d), right: p(w, d) } : { left: p(w + OUT, d), right: p(w + OUT, -d) };
}
const door = (id: string, x: number) => ({ id: `door ${id}`, at: x, y: Y + .03, wide: 1.2, high: 2.5, open: false });
const front = (id: string, at: { left: XZ; right: XZ }, top: number, sells: readonly Trade[] | null, doorAt: number, o: Partial<Front> = {}): Front => ({ id, ...at, foot: [Y, Y], top, deep: 9, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [door(id, doorAt)], ...o });
const SELLS: readonly (readonly [top: number, sells: readonly Trade[] | null])[] = [[409.6, ['cakes']], [412.6, null], [409.6, ['noodles']], [406.6, null], [412.6, ['tea']], [409.6, null], [406.6, null]];
const FRONTS: readonly Front[] = [
  front('lip 0', side(BLOCK[0], 'west'), 409.6, ['tailor', 'hardware'], 6.9), front('lip 1', side(BLOCK[1], 'west'), 409.6, ['hardware'], 1.1),
  front('yard 0', side(BLOCK[0], 'east'), 406.6, null, 1.4), front('yard 1', side(BLOCK[1], 'east'), 406.6, null, 6.2),
  ...EAST.map((h, i) => front(`east ${i}`, side(h, 'west'), SELLS[i]![0], SELLS[i]![1], i % 2 ? h.wide - 1.2 : 1.2)),
  front('last west', side(LAST, 'west'), 406.6, null, 1.4), front('last east', side(LAST, 'east'), 406.6, null, 3.8), front('last north', side(LAST, 'north'), 409.6, ['tea', 'tailor'], 5, { corner: true, /* (the house is no deeper: with 9 m a body that nobody saw stood out behind it) */ deep: LAST.wide }),
];
/** the feet of the houses beyond the yard, from the south to the north */
const FEET: readonly XZ[] = EAST.flatMap((h) => { const { left, right } = side(h, 'west'); return [right, left]; }), feet = lineOf(FEET);
/** and after the last of them the open edge towards the gardens' wall */
const beyond = lineOf([FEET.at(-1)!, [GROUND.x1, -222.6], [GROUND.x1, GROUND.z0]]);
const way = ([[170.6, -179, 3], [170.9, -196, 3], [171.6, -204, 3], [173.4, -213, 3], [177.4, -223, 3], [184, -230, 4], [198, -233, 4], [197, -224, 3], [196, -217, 3], [193.6, -207, 3], [191, -197, 4], [191, -181, 4]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const cuts = [-178.6, -188, -194.6, -203, -207.5, -212.8, -218, -221.2, -226], street = cuts.slice(1).map((z0, i): Piece => [rim, cuts[i]! > -194.5 ? at(176) : z0 >= -221.2 ? feet : beyond, z0, cuts[i]!]);
const PAVED: readonly Piece[] = [...street, [at(184), feet, -188, -178.45], [at(184), feet, -194.6, -188], [rim, at(GROUND.x1), -232, GROUND.z1], [rim, at(GROUND.x1), GROUND.z0, -232]];
export const BENCHES: Quarter['benches'] = [[174, -184.9, -90], [174.3, -192, -90], [186.1, -181.2, 90], [195.7, -199.6, -90], [188.4, -227.1, 180], [195, -227.1, 180]];
export const QUARTER: Quarter = {
  plan: { id: 'kite-makers', seed: 1831, bare: true, way, yard: 3, fronts: FRONTS }, y: Y, ground: PAVED, ends: [], benches: BENCHES,
  // the lip, round the flying ground's corner; the gap between the last houses and the gardens' wall; and the yard's south end over the lane
  rails: [...RIM.slice(1).map(([x, z], i) => [...RIM[i]!, x, z] as const), [...RIM.at(-1)!, GROUND.x1, GROUND.z0], [GROUND.x1, -222.6, FEET.at(-1)![0], FEET.at(-1)![1] - .1], [FEET[0]![0] - .1, -178.45, 185, -178.45]],
  lamps: [...[-186, -199, -210.6, -220.6, -231].map((z) => [rim(z) + .5, z, 90] as const), [186.2, -186, 90], [196.2, -191.5, -90], [191.6, -228, 180], [203.2, -238.5, -90], [190, -240.8, 0]],
  lines: [[185, -180.4, 196.7, -181.6, 4.9], [186, -219, 173.6, -222.8, 4.8], [185.4, -196, 197.2, -197.4, 5]],
  goods: [
    ['pot', 174.2, -179.6, 0, 61], ['crates', 174.3, -188, -90, 15], ['pot', 174.6, -194, 0, 66], ['carton', 174.4, -188.7, 20, 7], ['cart', 187.3, -199.6, 4, 9], ['pot', 186, -194.1, 0, 70], ['pot', 186.1, -187, 0, 74], ['basket', 186.2, -189, 0, 16],
    ['crates', 196.4, -193.8, -90, 20], ['gas', 186, -184.2, 90, 6], ['pot', 198.2, -208.8, 0, 79], ['carton', 197.4, -205, 50, 8], ['pot', 192, -222.4, 0, 83], ['pot', 182.6, -224.9, 0, 87], ['pot', 203, -227.4, 0, 90], ['crates', 202.9, -231, -90, 23],
  ],
  things: [['porters-board', 187.4, -224.2, 170], ['loading-basket', 187.2, -192.2, 100], ['hamper', 186.2, -189.7, 90], ['rope-coils', 186.4, -188.2, 80], ['back-basket', 197.6, -204.4, -90], ['jute-sack', 174.6, -187.2, 90]],
};
