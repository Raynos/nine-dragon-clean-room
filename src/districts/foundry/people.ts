// Who works, waits and walks in the Foundry's first street, the most important first: on a phone the end of each list is left out. Data only; an id
// never changes once it is out.
import type { Round, Stands } from '../west-market/people';
import { CHANNEL, south, spot } from './where';

/** which way they look: down the street, back to the gate, or across it */
const SOUTH = 0, GATE = 180, EAST = 90, WEST = -90, FOUNDER = ['rubber shoes', 'apron'] as const, CARRIER = ['rubber shoes', 'towel'] as const;
const at = (s: number, q: number) => { const [x, y, z] = spot(s, q, .015); return { x, y, z }; };
const stand = (id: string, s: number, q: number, turn: number, does: string, role: Stands['role'], wears?: readonly string[]): Stands => ({ id, at: at(s, q), facing: (south(s) + turn) * Math.PI / 180, does, role, ...(wears ? { wears } : {}) });
const way = (from: number, to: number, q: number) => { const n = Math.max(1, Math.round(Math.abs(to - from) / 5)); return Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, q)); };

export const people: { stands: readonly Stands[]; rounds: readonly Round[]; work: true } = {
  work: true,
  stands: [
    // two at the channel, who watch the iron come; one at the bed, who counts the moulds
    stand('taps', 32.6, -1.2, WEST, 'hears', 'watcher', FOUNDER), stand('watches', 34, -1.1, WEST, 'tells', 'watcher', FOUNDER), stand('counts', 51.4, -.2, WEST, 'over', 'watcher', FOUNDER),
    // the shift: along both kerbs, each with his rod in the melt (its end lies 1.7 m before him)
    ...([[38.3, 1], [42.3, -1], [46.6, 1], [38.9, -1], [42.9, 1], [48.4, -1]] as const).map(([s, side], i) => stand(`shift-${i}`, s, CHANNEL.q + side * 1.7, side > 0 ? WEST : EAST, 'rakes', 'watcher', FOUNDER)),
    stand('waits-for-bars', 47.4, 5.2, EAST, 'haggles', 'customer', CARRIER), stand('sells-bars', 47.6, 6.4, WEST, 'tells', 'vendor', FOUNDER), stand('west-smith', 38.4, -5.6, EAST, 'calls', 'vendor', FOUNDER),
    // (the noon meal, on what lies about)
    stand('eats', 41.6, 4.9, GATE, 'eat', 'watcher', FOUNDER), stand('eats-too', 40.6, 4.7, SOUTH, 'bowl', 'watcher', CARRIER),
    // at the slag's railing, and where the castings cool
    stand('looks-down', 63.6, 12.6, EAST, 'rail', 'watcher', FOUNDER), stand('turns-bars', 60.5, -3.2, WEST, 'over', 'watcher', FOUNDER),
  ],
  rounds: [
    { id: 'brings-moulds', along: way(28, 57, 3.4), carries: 'parcel', pace: 1.05, stops: [{ at: 0, secs: 7 }, { at: 4, secs: 8 }], wears: FOUNDER },
    { id: 'brings-coke', along: way(54, 31, -5.1), carries: 'sack', pace: .95, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 9 }], wears: CARRIER },
    { id: 'brings-bars', along: way(29, 54, 4.4), carries: 'parcel', pace: 1.15, stops: [{ at: 0, secs: 9 }, { at: 5, secs: 6 }], wears: CARRIER },
  ],
};
