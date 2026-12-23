// Who lives in the First Station: they eat together, cook, mend, and carry rice in. The nearest to where he arrives come first: on a phone the end of
// each list is left out. Data only; an id never changes once it is out. The people of the story are the missions'.
import type { Vec } from '../../core/hook';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { card } from './card';
import { FLOOR, HALL, SHOPS, TABLE } from './where';

const RAD = Math.PI / 180, on = (x: number, z: number): Vec => ({ x, y: FLOOR + 0.03, z });
const stand = (id: string, x: number, z: number, deg: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, at: on(x, z), facing: deg * RAD, does, role, dry: true, ...more });
/** at a table: which row, on which side of it, how far along the hall */
const eats = (row: 0 | 1, side: -1 | 1, z: number, does: Does = 'eat', more: Partial<Stands> = {}): Stands => stand(`table-${row}${side < 0 ? 'w' : 'e'}${Math.round(-z * 10)}`, TABLE.rows[row] + side * TABLE.bench, z, side < 0 ? 90 : -90, does, 'sitter', { seat: TABLE.seat, ...more });
const TALK: readonly Does[] = ['eat', 'chats', 'eat', 'eat', 'chats'];
/** one length of a table with most of its places taken */
const table = (row: 0 | 1, [from, to]: readonly [number, number], first: number): Stands[] => {
  const out: Stands[] = [];
  // (from the doors he comes along the east table's outer bench, with a metre to the piers: nobody sits there in the first two lengths)
  const walk = row === 1 && to < -26;
  for (let z = from + 0.8, i = first; z < to - 0.5; z += 1.24, i++) for (const side of [-1, 1] as const) if (!(walk && side > 0) && (i * 2 + (side > 0 ? 1 : 0)) % 4) out.push(eats(row, side, z, TALK[(i + side + 5) % 5], (i + side) % 7 === 3 ? { child: true } : {}));
  return out;
};
const KEEPS: readonly Does[] = ['pot', 'fold', 'sell', 'wash'];
const keeper = (side: 'west' | 'east', i: number): Stands => { const [z] = SHOPS[side][i]!, west = side === 'west'; return stand(`shop-${side}-${i}`, west ? HALL.x0 - 0.95 : HALL.x1 + 0.95, z, west ? 90 : -90, KEEPS[(i + (west ? 0 : 2)) % 4]!, 'vendor'); };
const goes = (id: string, along: Vec[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along, pace, dry: true, ...more });
const L = TABLE.lengths;

export const people: People = {
  // (40 m under a river there is no evening sky, and who eats here comes from work)
  sky: 0.08, work: true,
  stands: [
    stand('cook-1', -67, -2.05, 0, 'pot', 'vendor'), { id: 'noodles-keeper', ...card.spots['noodles-keeper']!, does: 'pot', role: 'vendor', dry: true }, ...table(1, L[3], 0), ...table(0, L[3], 2),
    { id: 'trader-keeper', ...card.spots['trader-keeper']!, does: 'sell', role: 'vendor', dry: true }, keeper('east', 3), stand('buys-1', -57.3, -11.3, 90, 'over', 'customer'), ...table(0, L[2], 1), ...table(1, L[2], 3), keeper('east', 4), keeper('west', 2),
    stand('talk-1', -58.3, -7.9, 200, 'tells', 'watcher'), stand('talk-2', -58.7, -9, 20, 'hears', 'watcher'),
    ...table(1, L[1], 1), ...table(0, L[1], 0), keeper('west', 1), keeper('west', 0), ...table(0, L[0], 3), ...table(1, L[0], 2),
    // (at the bench by the third pier, with her back to the west wall)
    stand('mender', -76.15, -33, 90, 'fold', 'vendor'),
  ],
  // (nobody has a stop within 1.5 m of where he arrives, nor on the line from the doors; and nobody walks past the switchboard, or a hat hides him while he reads what work there is)
  rounds: [
    goes('rice-1', [on(-59.2, 5.4), on(-58.4, 1.5), on(-58.4, -7), on(-58.4, -14), on(-58.4, -20.4)], 0.9, { carries: 'sack', stops: [{ at: 0, secs: 9 }, { at: 4, secs: 12 }] }),
    goes('bowls', [on(-70, -5.4), on(-67.5, -9.6), on(-67.5, -17.5), on(-67.5, -26), on(-67.5, -34), on(-67.5, -43.4)], 1, { carries: 'crate', stops: [{ at: 0, secs: 10 }, { at: 5, secs: 9 }] }),
    goes('round', [on(-71, -5.6), on(-63.8, -5.6), on(-58.7, -6), on(-58.7, -21), on(-61.6, -21)], 0.95, { stops: [{ at: 0, secs: 8 }, { at: 4, secs: 14, does: 'behind' }] }),
    goes('child', [on(-58.4, -3.6), on(-58.8, -9), on(-59, -13), on(-62.4, -13.2)], 1.3, { child: true, stops: [{ at: 0, secs: 6 }, { at: 3, secs: 8 }] }),
  ],
};
