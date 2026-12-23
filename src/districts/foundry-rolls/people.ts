// Who works in the rolling street. Data only; an id never changes once it is out.
import type { Dye } from '../../town/clothes';
import type { Goes, Stands } from '../../zone/people';
import { south, spot } from '../foundry/where';
import { TABLE } from './where';

const hex = (h: number): [number, number, number] => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2 * .55) as [number, number, number];
const BROWNS: readonly Dye[] = [[0xb18a62, 0x704027, 0x383340], [0x9a7654, 0x704027, 0x2f2c30], [0x8f7a62, 0x5a3420, 0x3b342e], [0xa87f50, 0x704027, 0x35323a]].map(([c, m, l]) => ({ coat: hex(c!), trim: hex(m!), legs: hex(l!) }));
const at = (s: number, q: number) => { const [x, y, z] = spot(s, q, .015); return { x, y, z }; }, /* (three trades by turns: there are only three bodies of the first, and whoever is left over gets one with a straw hat) */ by = (i: number) => ({ voice: (['skewer', 'porter', 'bun', 'porter', 'skewer'] as const)[i % 5]!, wears: ['rubber shoes', 'apron'] as const, dye: BROWNS[i % 4]! });
const stand = (id: string, s: number, q: number, turn: number, does: NonNullable<Stands['does']>, i: number): Stands => ({ id, at: at(s, q), facing: (south(s) + turn) * Math.PI / 180, does, role: 'watcher', ...by(i) });
const way = (from: number, to: number, q: number) => { const n = Math.max(1, Math.round(Math.abs(to - from) / 5)); return Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, q)); };
const { s: M, q: Q, half: H } = TABLE;

export const people: { stands: readonly Stands[]; rounds: readonly Goes[]; work: true } = {
  work: true,
  stands: [
    // two at each end with a rod, who turn the bar; four behind the table with tongs, whom it lights as it passes; one at the wheel; one who counts, and one who only looks
    stand('north-rod', M - H - 1.75, Q + .5, 0, 'rakes', 0), stand('south-rod', M + H + 1.75, Q - .4, 180, 'rakes', 2), stand('at-the-rolls', M - 1.9, Q - 1.5, 90, 'over', 1), stand('hears-the-wheel', M + 2.6, Q + 2.7, -120, 'hears', 3),
    /* (four along the first 7 m, where one comes from, and one behind the rolls) */ stand('tongs-1', M - 9.2, Q + 1.4, -84, 'rakes', 1), stand('tongs-2', M - 7, Q + 1.45, -96, 'rakes', 3), stand('tongs-3', M - 4.8, Q + 1.4, -84, 'rakes', 4), stand('tongs-4', M - 2.7, Q + 1.45, -96, 'rakes', 2), stand('tongs-5', M + 5.4, Q + 1.45, -90, 'rakes', 5),
    stand('stacks-one', 100.5, -4.7, 170, 'over', 1), stand('stacks-two', 113.4, -4.9, 175, 'over', 3),
    stand('counts-frames', 95.8, -4.1, -90, 'tells', 2), stand('leans', 90.8, 6, -90, 'over', 0),
  ],
  rounds: [
    { id: 'frames-north', along: way(91, 103, 1.6), carries: 'parcel', pace: 1.05, stops: [{ at: 0, secs: 6 }, { at: 2, secs: 7 }], ...by(2) },
    { id: 'frames-east', along: way(99, 107, 6.2), carries: 'sack', pace: .95, stops: [{ at: 0, secs: 7 }, { at: 2, secs: 8 }], ...by(5) },
  ],
};
