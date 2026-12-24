// The street under the rails, for the street kit (src/look/street): along the comb's back, through the gate, over the square where the railway's
// pier stands between four blocks. The walls are those of the city's own blocks, 5 cm before them. The city's metres.
import type { Front, StreetPlan } from '../../look/street/plan';
import { FOOT } from './card';

type V2 = readonly [number, number];
const front = (id: string, left: V2, right: V2, top: number, o: Partial<Front> = {}): Front => ({ id, left, right, foot: [FOOT, FOOT], top, deep: 3, doors: [], ground: 'homes', ...o });
const rail = (id: string, left: V2, right: V2): Front => ({ id, kind: 'rail', left, right, foot: [FOOT, FOOT], top: FOOT, deep: 0, doors: [] });
/** the roofs of the low and of the high blocks, and the gate: its ceiling, and where its homes begin */
export const TOPS = { low: 269.4, high: 288, ceiling: 255.2, homes: 257 } as const;
export const PLAN: StreetPlan = {
  id: 'kitchen-line', seed: 3077,
  way: [
    { at: [-141.6, FOOT, -53.6], free: 6.8 }, { at: [-144.4, FOOT, -47], free: 6.8 }, { at: [-147, FOOT, -40.2], free: 6.8 }, { at: [-152.94, FOOT, -36.13], free: 7.2 }, { at: [-155.89, FOOT, -33.91], free: 7.2 }, { at: [-158.44, FOOT, -31.02], free: 7.2 }, { at: [-160.96, FOOT, -27.12], free: 7.2 }, { at: [-163.07, FOOT, -23.24], free: 6.4 }, { at: [-165.55, FOOT, -18.4], free: 5.6 },
    { at: [-167.4, FOOT, -14.5], free: 5.6, over: 5 }, { at: [-169.9, FOOT, -8.68], free: 5.6, over: 5 }, { at: [-171.3, FOOT, -5.6], free: 5.4 }, { at: [-174.2, FOOT, 0.4], free: 4.4 }, { at: [-174.6, FOOT, 6], free: 1.6 }, { at: [-178.2, FOOT, 13], free: 5 }, { at: [-184.2, FOOT, 21.27], free: 6.4 },
  ],
  fronts: [
    // the square: south-east, south-west and north-west of the pier
    front('noodle row', [-173.15, 4.6], [-173.15, 16.6], TOPS.low, { ground: 'shops', sells: ['noodles', 'cakes', 'tea'] }),
    front('high house south', [-185.95, 16.6], [-185.95, 4.6], TOPS.high, { ground: 'shops', sells: ['roast', 'hardware', 'fruit'] }),
    front('high house north', [-185.95, -6], [-185.95, -18], TOPS.high, { ground: 'shops', sells: ['herbs', 'noodles', 'fish'] }),
    // the gate: two walls under a block
    front('gate, west wall', [-173.92, -10.42], [-170.24, -18.31], TOPS.ceiling, { deep: 1.2, ground: 'shops', sells: ['noodles', 'roast'] }), front('gate, east wall', [-163.85, -14.88], [-167.5, -7.02], TOPS.ceiling, { deep: 1.2, ground: 'shops', sells: ['cakes', 'tea'] }),
    front('valley house', [-152.5, -18.05], [-161.5, -18.05], TOPS.low, { ground: 'shops', sells: ['tea', 'fish'] }),
    // the cooks' own houses, behind their yard: low, with the comb's great walls over them
    front('cooks 1', [-182.6, -16.6], [-180.1, -24.1], 256.4, { /* (a room's door is there: indoors.ts) */ tidy: true, doors: [{ id: 'no-soup', at: 3.8, y: FOOT, wide: 1.2, high: 2.27, open: false }] }), front('cooks 2', [-180, -24.4], [-177.5, -31.9], 259.6), front('cooks 3', [-177.4, -32.2], [-174.9, -39.7], 257),
    // the northern end: a low row before the high trestle's plinth. Before the long house stand the hairdresser and the repairs (NORTH in where.ts)
    front('north, tea', [-160.6, -39.4], [-157.38, -41.6], 256.8, { ground: 'shops', sells: ['tea'] }), front('north, homes', [-157.38, -41.6], [-150.95, -45.98], 259.4, { ground: 'blank' }),
    // and a row at the cliff's foot, or one looks from there at the bare rock
    front('north, cliff', [-160.5, -55], [-155.6, -62.3], 263.4, { ground: 'shops', sells: ['noodles'] }), front('north, cliff homes', [-155.6, -62.3], [-150.5, -69.9], 259.4, { ground: 'blank' }),
    // the edge over the valley
    // from the cliff's last house to the shutter on the road north: behind it lies bare ground
    rail('north, end', [-150.5, -69.9], [-138.4, -64.5]),
    // the notch between the square and the terrace of the long tables, open down to the gorge (its terrace side is in the other half's plan)
    rail('notch 0', [-171.5, 16.9], [-171.5, 22.9]), rail('notch 1', [-171.5, 22.9], [-179.6, 22.9]), rail('notch 2', [-179.6, 22.9], [-179.4, 24.3]),
    // the deck's end, east of the square
    rail('deck', [-150.3, -5.9], [-150.3, 4.3]),
    rail('edge 0', [-143.4, -37.4], [-150.38, -32.42]), rail('edge 1', [-150.38, -32.42], [-153.34, -30.82]), rail('edge 2', [-153.34, -30.82], [-155.13, -28.35]), rail('edge 3', [-155.13, -28.35], [-157.49, -25.12]), rail('edge 4', [-157.49, -25.12], [-159.46, -21.5]),
    // and on to the shutter before the public stair: round its end one slipped on to the bare landing behind it, 262 m over the ground
    rail('edge 5', [-141.35, -38.85], [-143.4, -37.4]), rail('edge 6', [-140.15, -39.95], [-141.35, -38.85]),
    // and from there to the railing of the public stair's passage: 2 m stood open to a tongue of bare floor over the gorge
    rail('edge 7', [-138.78, -41.48], [-140.15, -39.95]),
  ],
};
