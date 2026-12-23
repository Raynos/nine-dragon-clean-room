// The first piece of Goodnight Bridge as the street kit takes it: two homes before the gap, the red gate house's feet, and the row of stalls between the
// studio's frames. The deck, the railings, the frames and the studio are ours (deck.ts, studio.ts).
import type { Front, StreetPlan, WayPoint } from '../../look/street/plan';
import { BAYS, DECK, FIN, FRAMES, FROM, GATE, HOMES, MID, STALL, TO } from './where';

type V2 = readonly [number, number];
/** a front on one side of the way, seen from the middle of it: on the side of the square (1) x runs from right to left */
const ends = (side: 1 | -1, x0: number, x1: number, q: number): { left: V2; right: V2 } => (side > 0 ? { left: [x1, MID + q], right: [x0, MID + q] } : { left: [x0, MID - q], right: [x1, MID - q] });
/** what the show needs, and what its guests need */
const SELLS: readonly NonNullable<Front['sells']>[] = [['tailor'], ['hardware'], ['cakes'], ['electric'], ['tailor'], ['tea'], ['hardware'], ['noodles'], ['tailor'], ['electric'], ['herbs'], ['cakes']];
const way = (x: number, free: number, over?: number): WayPoint => ({ at: [x, DECK, MID], free, ...(over ? { over } : {}) });
const floor = [DECK, DECK] as const;
export const PLAN: StreetPlan = {
  id: 'goodnight-bridge-1', seed: 2222, bare: true, yard: 6,
  way: [way(FROM, 6, 6.4), way(GATE.x + GATE.half, 6), way(-50.8, 6), way(-42, 6), way(FRAMES[0]!, 6, FIN.beam - DECK), way(-16.8, 6, FIN.beam - DECK), way(0, 6, FIN.beam - DECK), way(16.8, 6, FIN.beam - DECK), way(TO, 6)],
  fronts: [
    ...HOMES.map((h): Front => ({ id: h.id, ...ends(h.side, h.x0, h.x1, h.from), foot: floor, top: h.top, deep: h.to - h.from, doors: [], ground: h.side > 0 ? 'shops' : 'homes', sells: ['tea'] })),
    ...([1, -1] as const).map((side): Front => ({ id: `gate house ${side}`, ...ends(side, GATE.x - GATE.half, GATE.x + GATE.half, GATE.from), foot: floor, top: GATE.ceiling, deep: 6, doors: [], lid: false, ground: 'homes' })),
    ...BAYS.map(({ x, side }, i): Front => ({ id: `stall ${x} ${side}`, ...ends(side, x - STALL.half, x + STALL.half, STALL.from + .1), foot: floor, top: STALL.top, deep: STALL.to - STALL.from - .1, doors: [], ground: 'shops', lid: false, sells: SELLS[i % SELLS.length]! })),
  ],
};
