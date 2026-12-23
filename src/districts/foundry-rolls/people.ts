// Who works in the rolling street. Data only; an id never changes once it is out.
import type { Dye } from '../../town/clothes';
import type { Goes, Stands } from '../../zone/people';
import { south, spot } from '../foundry/where';
import { TABLE } from './where';

const hex = (h: number): [number, number, number] => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2 * .55) as [number, number, number];
const BROWNS: readonly Dye[] = [[0xa88a62, 0x67371f, 0x383340], [0x354675, 0x67371f, 0x2f2c30], [0xa8804a, 0x5a3420, 0x3b342e], [0x8a3a30, 0x4a2c1c, 0x35323a]].map(([c, m, l]) => ({ coat: hex(c!), trim: hex(m!), legs: hex(l!) }));
const at = (s: number, q: number) => { const [x, y, z] = spot(s, q, .015); return { x, y, z }; }, by = (i: number) => ({ voice: 'skewer' as const, wears: ['rubber shoes', 'apron'] as const, dye: BROWNS[i % 4]! });
const stand = (id: string, s: number, q: number, turn: number, does: NonNullable<Stands['does']>, i: number): Stands => ({ id, at: at(s, q), facing: (south(s) + turn) * Math.PI / 180, does, role: 'watcher', ...by(i) });
const way = (from: number, to: number, q: number) => { const n = Math.max(1, Math.round(Math.abs(to - from) / 5)); return Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, q)); };
const { s: M, q: Q, half: H } = TABLE;

export const people: { stands: readonly Stands[]; rounds: readonly Goes[]; work: true } = {
  work: true,
  stands: [
    // two at each end with a rod, who turn the bar; four behind the table with tongs, whom it lights as it passes; one at the wheel; one who counts, and one who only looks
    stand('north-rod', M - H - 1.75, Q + .5, 0, 'rakes', 0), stand('south-rod', M + H + 1.75, Q - .4, 180, 'rakes', 2), stand('at-the-rolls', M - 1.9, Q - 1.5, 90, 'over', 1), stand('hears-the-wheel', M + 2.6, Q + 2.7, -120, 'hears', 3),
    stand('tongs-1', M - 8.4, Q + 1.45, -90, 'rakes', 1), stand('tongs-2', M - 4.6, Q + 1.5, -80, 'rakes', 3), stand('tongs-3', M + 5.2, Q + 1.45, -100, 'rakes', 0), stand('tongs-4', M + 8.8, Q + 1.5, -90, 'rakes', 2),
    stand('stacks-one', 100.5, -4.7, 170, 'over', 1), stand('stacks-two', 113.4, -4.9, 175, 'over', 3),
    stand('counts-frames', 96.4, -3.1, -90, 'tells', 2), stand('leans', 90.8, 6, -90, 'over', 0),
  ],
  rounds: [
    { id: 'frames-north', along: way(91, 103, 1.6), carries: 'parcel', pace: 1.05, stops: [{ at: 0, secs: 6 }, { at: 2, secs: 7 }], ...by(2) },
    { id: 'frames-east', along: way(99, 107, 6.2), carries: 'sack', pace: .95, stops: [{ at: 0, secs: 7 }, { at: 2, secs: 8 }], ...by(5) },
  ],
};
