// Who works, waits and walks in the Foundry's first street, the most important first: on a phone the end of each list is left out. Data only; an id
// never changes once it is out.
import type { Dye } from '../../town/clothes';
import type { Goes, Stands } from '../../zone/people';
import { CHANNEL, south, spot } from './where';

/** which way they look: down the street, back to the gate, or across it */
const SOUTH = 0, GATE = 180, EAST = 90, WEST = -90, FOUNDER = ['rubber shoes', 'apron'] as const, CARRIER = ['rubber shoes', 'towel'] as const;
/** who works at the melt: a bare head or a cloth round it and an apron, in ochre and brown (no straw hat near liquid iron, and no yellow dress). One or the other, by turns */
const hex = (h: number): [number, number, number] => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2 * .55) as [number, number, number];
const BROWNS: readonly Dye[] = [[0x8a6a45, 0x65371f, 0x383340], [0x6b5236, 0x4a2c1c, 0x2f2c30], [0x9a7a50, 0x5a3420, 0x3b342e], [0x5e4a3a, 0x6a3a22, 0x35323a]].map(([c, m, l]) => ({ coat: hex(c!), trim: hex(m!), legs: hex(l!) }));
const smelts = (i: number): { voice: 'skewer' | 'bun'; dye: Dye } => ({ voice: i % 4 === 2 ? 'bun' : 'skewer', dye: BROWNS[i % BROWNS.length]! });
const at = (s: number, q: number) => { const [x, y, z] = spot(s, q, .015); return { x, y, z }; };
const stand = (id: string, s: number, q: number, turn: number, does: NonNullable<Stands['does']>, role: Stands['role'], wears?: readonly string[]): Stands => ({ id, at: at(s, q), facing: (south(s) + turn) * Math.PI / 180, does, role, ...(wears ? { wears } : {}) });
const way = (from: number, to: number, q: number) => { const n = Math.max(1, Math.round(Math.abs(to - from) / 5)); return Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, q)); };

/** Three whom one meets again and again, each with a day, whose hours join up. She makes the moulds: beside the bed in the morning, at the ladles after noon, and at night she stands over the grille, where it is cool */
const MOULDS: Partial<Stands> = { name: 'Mould maker', is: 'mould-maker', voice: 'bun', dry: true, wears: FOUNDER, dye: { coat: hex(0x4f6670), trim: hex(0x67371f), legs: hex(0x2f2c30) } };
/** he carries coke to the furnace, all day but for his meal, and at night he warms himself at the bed */
const COKE = { name: 'Coke carrier', is: 'coke-carrier', voice: 'porter', dry: true, wears: CARRIER, dye: { coat: hex(0x5b4a3c), trim: hex(0x8a3a30), legs: hex(0x33303a) } } as const;
/** and she picks what iron is left out of the slag, eats at the bend, and carries it up the street to sell */
const SLAG: Partial<Stands> = { name: 'Slag picker', is: 'slag-picker', voice: 'granny', dry: true, dye: { coat: hex(0x7a4436), trim: hex(0x4a3a30), legs: hex(0x2c2a30) } };
const day = (who: Partial<Stands>, from: number, to: number, p: Stands): Stands => ({ ...p, ...who, hours: [from, to] });

export const people: { stands: readonly Stands[]; rounds: readonly Goes[]; work: true } = {
  work: true,
  stands: [
    // two at the channel, who watch the iron come; one at the bed, who counts the moulds
    { ...stand('taps', 32.6, -1.2, WEST, 'hears', 'watcher', FOUNDER), ...smelts(1) }, { ...stand('watches', 34, -1.1, WEST, 'tells', 'watcher', FOUNDER), ...smelts(3) }, { ...stand('counts', 51.4, -.2, WEST, 'over', 'watcher', FOUNDER), ...smelts(0) },
    // the shift: along both kerbs, each with his rod in the melt (its end lies 1.7 m before him)
    ...([[38.3, 1], [42.3, -1], [46.6, 1], [38.9, -1], [42.9, 1], [48.4, -1]] as const).map(([s, side], i) => ({ ...stand(`shift-${i}`, s, CHANNEL.q + side * 1.7, side > 0 ? WEST : EAST, 'rakes', 'watcher', FOUNDER), ...smelts(i) })),
    stand('waits-for-bars', 47.4, 5.2, EAST, 'haggles', 'customer', CARRIER), stand('sells-bars', 47.6, 6.4, WEST, 'tells', 'vendor', FOUNDER), { ...stand('west-smith', 38.4, -5.6, EAST, 'calls', 'vendor', FOUNDER), ...smelts(3) },
    // (the noon meal, on what lies about)
    stand('eats', 41.6, 4.9, GATE, 'eat', 'watcher', FOUNDER), stand('eats-too', 40.6, 4.7, SOUTH, 'bowl', 'watcher', CARRIER),
    // two at the end of the bed, with their rods in it
    { ...stand('bed-one', 55.45, -4, GATE, 'rakes', 'watcher', FOUNDER), ...smelts(2) }, { ...stand('bed-two', 55.35, -2.1, GATE, 'rakes', 'watcher', FOUNDER), ...smelts(0) },
    day(MOULDS, 5, 11, stand('moulds-morning', 49.5, .75, WEST, 'over', 'watcher')), day(MOULDS, 11, 13, stand('moulds-noon', 44.7, 5.2, GATE, 'bowl', 'watcher')), day(MOULDS, 13, 20, stand('moulds-evening', 35.7, -6.3, SOUTH, 'over', 'watcher')), day(MOULDS, 20, 5, stand('moulds-night', 38, 2.35, WEST, 'over', 'watcher')),
    day(COKE, 12, 14, stand('coke-noon', 49.9, -6, EAST, 'eat', 'watcher')), day(COKE, 21, 5, stand('coke-night', 53.2, .35, WEST, 'hip', 'watcher')),
    day(SLAG, 5, 11, stand('slag-morning', 60, 12.2, GATE, 'over', 'watcher')), day(SLAG, 11, 14, stand('slag-noon', 58.6, 7.3, EAST, 'bowl', 'watcher')), day(SLAG, 14, 20, stand('slag-evening', 49.3, 5.3, SOUTH, 'strap', 'watcher')), day(SLAG, 20, 5, stand('slag-night', 57.6, 1.2, GATE, 'hears', 'watcher')),
    // at the slag's railing, and where the castings cool
    stand('looks-down', 63.6, 12.6, EAST, 'rail', 'watcher', FOUNDER), { ...stand('turns-bars', 60.5, -3.2, WEST, 'over', 'watcher', FOUNDER), ...smelts(2) },
  ],
  rounds: [
    { id: 'brings-moulds', voice: 'porter', along: way(28, 57, 3), carries: 'parcel', pace: 1.05, stops: [{ at: 0, secs: 7 }, { at: 4, secs: 8 }], wears: FOUNDER },
    { ...COKE, id: 'brings-coke', along: way(54, 31, -5.1), carries: 'sack', pace: .95, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 9 }], hours: [5, 12] }, { ...COKE, id: 'brings-coke-late', along: way(54, 31, -5.1), carries: 'sack', pace: .9, stops: [{ at: 0, secs: 9 }, { at: 4, secs: 10 }], hours: [14, 21] },
    // one more with empty moulds between the bed and the middle: that side only stood about
    { id: 'brings-crates', along: way(56, 43, 1.9), /* (not 'crate': that one is full of greens and oranges) */ carries: 'parcel', pace: 1, stops: [{ at: 0, secs: 5 }, { at: 3, secs: 6 }], wears: FOUNDER, ...smelts(1) },
    { id: 'brings-bars', voice: 'porter', /* (1.3 m clear of where a stair is to come up, x -57.3) */ along: way(29, 54, 3.9), carries: 'parcel', pace: 1.15, stops: [{ at: 0, secs: 9 }, { at: 5, secs: 6 }], wears: CARRIER },
  ],
};
