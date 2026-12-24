// The low bridge: an arcade in the rock, a bridge of forty-six metres, and the northern half of the main tower's ring at 160 m. Its platforms, homes and the stair on from it are the city's own; what is ours
// is made out of this list (../quarter.ts) and in deck.ts.
import type { Trade } from '../../look/doors/fronts';
import type { Front } from '../../look/street/plan';
import type { Quarter } from '../quarter';
import { floors, own, solids } from './deck';
import { ARCADE, BENCHES, BRIDGE, by, DECK, FOOT, FROM, inn, LANE, ring, RING, SLANT, STALLS, TEA, TO, Y, type XZ } from './where';

/** the homes that look at the ring, by their middle: what they sell, and how high they are */
const ROWS: readonly (readonly [deg: number, sells: readonly Trade[], high: number])[] = [[-118.1, ['tea', 'cakes'], 4], [-129.4, ['tailor'], 4], [-140.6, ['noodles'], 6.4], [-151.9, ['herbs', 'fruit'], 9.4], [-163.1, ['hardware'], 6.4], [-174.4, ['electric'], 9.4]];
/** a front's corner: so far to the right of whoever looks at it */
const corner = (deg: number, right: number): XZ => { const [x, z] = ring(deg, RING.front), t = deg * Math.PI / 180; return [x - Math.cos(t) * right, z + Math.sin(t) * right]; };
const FRONTS: readonly Front[] = ROWS.map(([deg, sells, high], i): Front => ({ id: `ring ${i}`, left: corner(deg, -3.25), right: corner(deg, 3.25), foot: [Y, Y], top: Y + high, deep: 1.6, corner: true, ground: 'shops', sells, doors: [{ id: `ring door ${i}`, at: i % 2 ? 1.2 : 5.3, y: Y, wide: 1.1, high: 2.4, open: false }] }));
const run = (f: typeof ARCADE, x0: number, z0: number, x1: number, z1: number) => [...by(f, x0, z0), ...by(f, x1, z1)] as const;
/** the ring's edge from degree to degree, in straight pieces as the city's own slabs have them */
const edge = (from: number, to: number) => { const n = Math.max(1, Math.round((to - from) / 5.6)); return Array.from({ length: n }, (_, i) => [...ring(from + (to - from) * i / n, RING.edge), ...ring(from + (to - from) * (i + 1) / n, RING.edge)] as const); };
const S = SLANT, B = BRIDGE, WAY: readonly (readonly [XZ, number])[] = [[by(ARCADE, -.6, 4), 1.4], [by(ARCADE, -.6, 13), 1.4], [by(DECK, 6, -1), 2], [[-95, -.7], 2.2], [[-71, -.7], 2.2], [[-47, -.7], 1.6], ...LANE.map((p) => [p, 1.5] as const)];
const post = (deg: number): readonly [number, number, number] => [...ring(deg, RING.edge + .5), deg];
export const QUARTER: Quarter = {
  plan: { id: 'low-bridge', seed: 1609, bare: true, way: WAY.map(([[x, z], free]) => ({ at: [x, Y, z], free })), yard: 3, fronts: FRONTS },
  y: Y, ground: [], benches: BENCHES, ends: [],
  lines: [[-88, -3.4, -80, 2, 4.4], [-74, 2, -66, -3.4, 4.4], [-60, -3.4, -52, 2, 4.4], ...[-103, -125, -147, -169, -189].map((d) => [...ring(d, RING.edge + .4), ...ring(d - 6, RING.front + .4), 4.1] as const)],
  rails: [
    // the arcade's openings, the boards to the deck, the deck, the slanting piece, the bridge
    run(ARCADE, 2.35, .95, 2.35, 6.5), run(ARCADE, 2.35, 8.3, 2.35, 13.9), run(ARCADE, .95, 14.7, .95, 17.2), run(ARCADE, -2.5, 17.2, -2.5, 14.8),
    run(DECK, 6.6, -3.4, 8.2, -3.4), run(DECK, 1.3, -3.4, 2.7, -3.4), run(DECK, 1.3, 3.4, 1.3, -3.4), run(DECK, 8.2, 3.4, 1.3, 3.4), run(S, -S.long + .7, -S.half, S.long + .3, -S.half), run(S, S.long - .7, S.half, -S.long, S.half),
    [B.x0 + .9, B.z - B.half, -49.6, B.z - B.half], [-49.6, B.z + B.half, B.x0 + .2, B.z + B.half],
    // round the ring, open at the foot of the stair; and across it where the dressed part ends
    ...edge(FOOT + 2.4, FROM), ...edge(TO, FOOT - 2.4), [...ring(FROM, RING.edge), ...ring(FROM, RING.wall)], [...ring(TO, RING.wall), ...ring(TO, RING.edge)],
  ],
  lamps: [[...by(ARCADE, 1.9, 7.4), ARCADE.turn - 90], [...by(DECK, 7.7, -2.9), DECK.turn], [-83.5, -3.3, 0], [-66, 1.9, 180], [-54, -3.3, 0], post(-101), post(-128.5), post(-144.5), post(-161), post(-181), post(-207), [...ring(-190.5, 43.6), inn(-190.5)], [...ring(-202, 43.6), inn(-202)]],
  goods: [
    ...STALLS.map(([d, r], i) => ['stall', ...ring(d, r), inn(d), 22 + i * 5] as const), ['cart', ...by(ARCADE, -3.1, 9.6), ARCADE.turn, 28], ['crates', ...ring(-111, 45.2), inn(-111), 33], ['crates', ...ring(-189.6, 45.4), inn(-189.6), 37], ['crates', ...ring(-203, 45.4), inn(-203), 41], ['crates', ...ring(-161, 37.8), inn(-161), 44],
    ['basket', ...ring(-128.2, 38), 0, 8], ['basket', ...ring(-154, 37.8), 0, 12], ['gas', ...ring(-145.9, 38), 0, 3], ['carton', ...ring(-103.2, 43.2), 25, 5], ['carton', ...by(DECK, 1.9, -2.6), 10, 9],
    ['pot', ...by(ARCADE, 1.9, 2.2), 0, 43], ['pot', ...by(ARCADE, 1.9, 13.4), 0, 46], ['pot', -93.4, 1.8, 0, 48], ['pot', ...ring(-99, 33.8), 0, 51], ['pot', ...ring(-113.4, 33.8), 0, 54], ['pot', ...ring(-152.6, 33.8), 0, 57], ['pot', ...ring(-179, 33.8), 0, 61], ['pot', -50.2, -3.1, 0, 63],
  ],
  things: [['tea-counter', ...TEA], ['hamper', ...by(DECK, 5.6, 2.7), 40], ['jute-sack', ...ring(-159, 38), 20], ['grain-bins', ...ring(-149.6, 37.9), inn(-149.6)], ['loading-basket', ...ring(-199.5, 44.6), 30]],
  more: own, also: () => [...floors(), ...solids()],
};
