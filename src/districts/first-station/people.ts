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
/** a place at the tables that the lengths above leave free: which row, which length, how many places along */
const free = (id: string, row: 0 | 1, length: 0 | 1 | 2 | 3, k: number, does: Does, more: Partial<Stands>): Stands => stand(id, TABLE.rows[row] - TABLE.bench, L[length][0] + 0.8 + k * 1.24, 90, does, 'sitter', { seat: TABLE.seat, ...more });
// Three of them, and their day. She has the soup on before the first shift is up, eats when everybody else has eaten, and doesn't sleep much; she mends
// till noon and till supper; and he carries rice from the front door to the stores, sits down twice, and at night stands by what came last.
const SOUP: Partial<Stands> = { name: 'Soup seller', voice: 'granny' }, MENDS: Partial<Stands> = { name: 'Mender', voice: 'shop' }, RICE = { name: 'Rice carrier', voice: 'porter' } as const, RICE_WAY = [on(-59.2, 5.4), on(-58.4, 1.5), on(-58.4, -7), on(-58.4, -14), on(-58.4, -20.4)], RICE_STOPS = [{ at: 0, secs: 9 }, { at: 4, secs: 12 }];

export const people: People = {
  // (40 m under a river there is no evening sky, and who eats here comes from work)
  sky: 0.08, work: true,
  stands: [
    stand('soup', -67, -2.05, 0, 'pot', 'vendor', { ...SOUP, hours: [5, 11] }), stand('cook-1', -67, -2.05, 0, 'pot', 'vendor', { voice: 'bun', hours: [11, 5] }), free('soup-eats', 0, 3, 0, 'eat', { ...SOUP, hours: [17, 21] }), stand('soup-night', -76.1, -3, 90, 'cup', 'watcher', { ...SOUP, hours: [21, 5] }),
    free('rice-noon', 1, 3, 0, 'eat', { ...RICE, hours: [12, 14] }), stand('rice-evening', -57, -13.9, -90, 'cup', 'watcher', { ...RICE, hours: [20, 24] }), stand('rice-night', -60.9, 3.3, 180, 'pockets', 'watcher', { ...RICE, hours: [0, 5] }),
    { id: 'noodles-keeper', ...card.spots['noodles-keeper']!, does: 'pot', role: 'vendor', dry: true }, ...table(1, L[3], 0), ...table(0, L[3], 2),
    { id: 'trader-keeper', ...card.spots['trader-keeper']!, does: 'sell', role: 'vendor', dry: true }, keeper('east', 3), stand('buys-1', -57.3, -11.3, 90, 'over', 'customer'), ...table(0, L[2], 1), ...table(1, L[2], 3), keeper('west', 1),
    stand('talk-1', -58.3, -7.9, 200, 'tells', 'watcher'), stand('talk-2', -58.7, -9, 20, 'hears', 'watcher'),
    // the stores' street, along the east wall: two before the notices on the pier, one of whom reads them out, and a porter who ties up his load
    stand('reads-1', -59.1, -23.75, -100, 'over', 'customer'), stand('reads-2', -58.75, -22.65, -145, 'tells', 'watcher'), stand('loads', -59.2, -13.5, 60, 'strap', 'watcher'), stand('stores-talk', -57.1, -19.3, -120, 'phone', 'watcher'),
    ...table(1, L[1], 1), ...table(0, L[1], 0), keeper('west', 0), ...table(0, L[0], 3), ...table(1, L[0], 2),
    // (at the bench by the third pier, with her back to the west wall)
    stand('mender', -76.15, -33, 90, 'fold', 'vendor', { ...MENDS, hours: [6, 12] }), free('mender-noon', 0, 1, 0, 'eat', { ...MENDS, hours: [12, 14] }), stand('mender-late', -76.15, -33, 90, 'fold', 'vendor', { ...MENDS, hours: [14, 19] }),
    free('mender-evening', 0, 0, 1, 'chats', { ...MENDS, hours: [19, 23] }), stand('mender-night', -78.2, -27.3, 90, 'pockets', 'watcher', { ...MENDS, hours: [23, 6] }),
  ],
  // (nobody has a stop within 1.5 m of where he arrives, nor on the line from the doors; and nobody walks past the switchboard, or a hat hides him while he reads what work there is)
  rounds: [
    goes('rice-1', RICE_WAY, 0.9, { ...RICE, carries: 'sack', stops: RICE_STOPS, hours: [5, 12] }), goes('rice-late', RICE_WAY, 0.9, { ...RICE, carries: 'sack', stops: RICE_STOPS, hours: [14, 20] }),
    // (at noon she takes the bowls along the tables herself)
    goes('soup-noon', [on(-67.5, -10.4), on(-67.5, -17.5), on(-67.5, -26)], 0.6, { ...SOUP, carries: 'bowl', stops: [{ at: 0, secs: 8 }, { at: 1, secs: 10 }, { at: 2, secs: 10 }], hours: [11, 17] }),
    goes('bowls', [on(-70, -5.4), on(-67.5, -9.6), on(-67.5, -17.5), on(-67.5, -26), on(-67.5, -34), on(-67.5, -43.4)], 1, { carries: 'crate', stops: [{ at: 0, secs: 10 }, { at: 5, secs: 9 }] }),
    goes('round', [on(-71, -5.6), on(-63.8, -5.6), on(-58.7, -6), on(-58.7, -21), on(-61.6, -21)], 0.95, { stops: [{ at: 0, secs: 8 }, { at: 4, secs: 14, does: 'behind' }] }),
    goes('stores-1', [on(-57.5, 5), on(-57.5, -4), on(-57.6, -9), on(-58.2, -12), on(-58.1, -20.3)], 1, { carries: 'pole', stops: [{ at: 0, secs: 9, does: 'strap' }, { at: 4, secs: 8, does: 'up' }] }),
    goes('stores-2', [on(-58, -19.6), on(-58.2, -14.6), on(-57.7, -9), on(-57.5, 1)], 0.9, { carries: 'crate', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 14, does: 'tells' }] }),
    goes('child', [on(-58.4, -3.6), on(-58.8, -9), on(-59, -13), on(-62.4, -13.2)], 1.3, { child: true, stops: [{ at: 0, secs: 6 }, { at: 3, secs: 8 }] }),
  ],
};
