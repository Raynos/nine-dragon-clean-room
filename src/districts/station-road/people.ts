// Who stands and walks on Station Road: passengers round the hall, porters at the lorries, guests at the noodle cart. The most important first: on a phone, or
// where the picture gets slow, the end of each list is left out. Data only; an id never changes once it is out. What reads it is the street life's (row O12).
import type { Dye } from '../../town/clothes';
import type { Gathering } from '../../zone/gather';
import { byLuggage, LOOKS_OUT } from './luggage';
import { byStall } from './stall';
import { on } from './things';

interface At { x: number; y: number; z: number }
interface Stands { id: string; at: At; /** 0 looks along +z, a quarter turn along +x */ facing: number; does: string; role: 'vendor' | 'customer' | 'sitter' | 'watcher'; seat?: number; wears?: readonly string[]; dye?: Dye; /** a trade, shown over them: all entries with it are one person */ name?: string; voice?: 'porter' | 'tiles' | 'granny'; /** when they are there, by the city's clock */ hours?: readonly [from: number, to: number] }
interface Round { id: string; along: readonly At[]; carries?: string; /** m a second */ pace: number; stops: readonly { at: number; secs: number; does?: string }[]; wears?: readonly string[]; dye?: Dye; crowd?: true }
const PORTER = ['rubber shoes', 'towel'] as const, ROAD = 250.13, PAVED = 250.23;
type XZ = readonly [number, number];
/** somebody at x, z who looks at another place */
const stand = (id: string, [x, z]: XZ, to: XZ, does: string, role: Stands['role'], more: { y?: number; seat?: number; wears?: readonly string[]; dye?: Dye } = {}): Stands => ({ id, at: { x, y: more.y ?? PAVED, z }, facing: Math.atan2(to[0] - x, to[1] - z), does, role, ...(more.seat ? { seat: more.seat } : {}), ...(more.wears ? { wears: more.wears } : {}), ...(more.dye ? { dye: more.dye } : {}) });
/** a place in metres along the road and across it */
const spot = (along: number, across: number): XZ => { const { at } = on(along, across); return [at[0], at[2]]; };
/** a way along the road, a point every 6 m or so */
const way = (from: number, to: number, across: number): At[] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 6)); return Array.from({ length: n + 1 }, (_, i) => { const [x, z] = spot(from + (to - from) * i / n, across); return { x, y: ROAD, z }; }); };

/** more people, 8 to 30 m from him wherever he stands (src/zone/gather.ts). The lorries' lane and the place where he arrives stay free */
const look = (along: number, across: number, to: number): number => { const [x, z] = spot(along, across), [u, v] = spot(along, to); return Math.atan2(u - x, v - z); }, high = (from: number, to: number, across: number): At[] => way(from, to, across).map((p) => ({ ...p, y: PAVED })), bench = (along: number): At => { const [x, z] = spot(along, -2.9); return { x, y: ROAD, z }; };
const crowd: Gathering = { most: 8, phone: 4, places: [
  // looking at the evening over the railing: well up the road, for where he comes from the south nobody stands within 5 m of him
  { does: 'stands', along: way(43.5, 47, -2.95), facing: look(45, -3, -9), many: 2 }, { does: 'stands', along: way(68.5, 72.5, -2.95), facing: look(70, -3, -9), many: 2 },
  // on the two stone benches at the drop
  { does: 'sits', along: [bench(66)], facing: look(66, -2.9, 5), seat: .45, many: 1 }, { does: 'sits', along: [bench(80)], facing: look(80, -2.9, 5), seat: .45, many: 1 },
  { does: 'walks', along: high(75, 92, 6.3), many: 2 },
] };

/** quiet cloth, as people wear it on their way home: blue-grey, green-grey, brick, ochre */
const [BLUE, GREEN, BRICK, OCHRE] = ([[.055, .085, .14], [.09, .135, .125], [.22, .075, .062], [.2, .13, .06]] as const).map((coat): Dye => ({ coat: [...coat], trim: [coat[0] * .4, coat[1] * .4, coat[2] * .4], legs: [.03, .032, .04] })) as [Dye, Dye, Dye, Dye];
/** Who goes along the road, both ways: eight on the cliff's side and six at the drop, each in a lane of their own so that nobody runs into somebody. From, to and
 *  across (m), on the raised pavement or not, the coat, what they carry, their pace. The nearest to where he arrives come first: a phone leaves out the last */
const STROLL: readonly (readonly [from: number, to: number, across: number, up: 0 | 1, dye: Dye, carries: string | null, pace: number])[] = [
  [24, 36.3, 4.4, 1, BLUE, null, .95], [52, 14, -2.15, 0, BRICK, 'bag', 1.1], [36.2, 24.2, 4.75, 1, GREEN, 'strap', .85], [18, 54, -1.62, 0, BLUE, null, 1.2], [27, 54, 2.95, 0, OCHRE, null, 1.05], [56, 25, 2.55, 0, GREEN, 'sack', .9],
  [34, 64, -1.95, 0, GREEN, 'cage', .9], [57, 33, 3.2, 0, BRICK, null, 1.15], [22, 40, 2.35, 0, BLUE, 'bag', 1], [55, 38, -2.4, 0, OCHRE, null, 1], [36, 24.4, 4.55, 1, BRICK, null, 1.05], [8, 23.5, -2.5, 0, GREEN, null, .85], [44, 70, 2.75, 0, BLUE, null, 1.1], [60, 90, -.9, 0, BRICK, 'strap', .95],
];
const strolls: Round[] = STROLL.map(([from, to, across, up, dye, carries, pace], i) => { const along = up ? way(from, to, across).map((p) => ({ ...p, y: PAVED })) : way(from, to, across), last = along.length - 1; return { id: `stroll-${i + 1}`, along, pace, dye, crowd: true, ...(carries ? { carries } : {}), stops: [{ at: 0, secs: 2 + (i % 3) * 2 }, { at: last, secs: 2 + (i % 4) * 1.5 }] }; });
/** at the noodle stall: a place as it stands, and who looks where */
const by = (x: number, z: number): XZ => { const [a, , b] = byStall(x, z); return [a, b]; };

/** Three with a day of their own, each the same person at every hour: only the place and what they do change */
type Self = Pick<Stands, 'name' | 'voice' | 'dye' | 'wears'>;
const CARRIES: Self = { name: 'Porter', voice: 'porter', dye: OCHRE, wears: PORTER }, WINDS: Self = { name: 'Clock winder', voice: 'tiles', dye: GREEN }, WAITS: Self = { name: 'Passenger', voice: 'granny', dye: BRICK };
const at = (who: Self, from: number, to: number, there: Stands): Stands => ({ ...there, ...who, hours: [from, to] });
const LUGGAGE_MAN: XZ = (([x, , z]) => [x, z] as const)(byLuggage(.05, -.8));
const BOARD: XZ = [185.6, 17.1], CART: XZ = [171.25, 5.05];
export const people: { stands: readonly Stands[]; rounds: readonly Round[]; crowd: Gathering } = {
  crowd,
  stands: [
    // four who look for their train on the board
    stand('tickets-1', [183.5, 17.9], BOARD, 'bag', 'customer'), stand('board-1', [184.2, 17], BOARD, 'up', 'customer'), stand('board-2', [184, 16.1], BOARD, 'behind', 'customer'),
    // the noodle cart under the lamp
    stand('cook', [170.65, 4.4], CART, 'pot', 'vendor', { y: ROAD }), stand('noodles-1', [172.6, 5.29], CART, 'bowl', 'sitter', { y: ROAD, seat: .45 }), at(CARRIES, 12, 14, stand('porter-noon', [172.35, 4.42], CART, 'eat', 'sitter', { y: ROAD, seat: .45 })), at(CARRIES, 19, 22, stand('porter-evening', [172.35, 4.42], CART, 'bowl', 'sitter', { y: ROAD, seat: .45 })),
    // at the stall past the hall's stair: she cooks, one eats at the counter's end, one waits beside it
    stand('fries', by(-.45, -.2), by(-.45, 3), 'pot', 'vendor', { dye: GREEN }), at(WINDS, 12, 14, stand('winder-noon', by(-1.05, 1.15), by(-.6, .3), 'eat', 'customer')), { ...stand('stall-1', by(-1.05, 1.15), by(-.6, .3), 'eat', 'customer', { dye: OCHRE }), hours: [14, 12] }, stand('stall-2', by(2.2, .9), by(.4, .2), 'pockets', 'customer', { dye: BLUE }),
    // who sells what nobody has fetched from left luggage: the shops' trader (zone.ts, `trader-keeper`)
    { ...stand('luggage-man', LUGGAGE_MAN, spot(60, -3), 'proud', 'vendor', { dye: BLUE }), facing: LOOKS_OUT },
    // on the steps, with the evening before them; one leans at the drop
    stand('steps-1', [188.7, 15.4], [180, 15], 'phone', 'sitter', { y: 250.7, seat: .3 }), at(WAITS, 12, 15, stand('passenger-noon', [188.7, 14.6], [180, 13], 'eat', 'sitter', { y: 250.7, seat: .3 })), at(WAITS, 21, 3, stand('passenger-night', [188.7, 14.6], [180, 13], 'fold', 'sitter', { y: 250.7, seat: .3 })), stand('looks-out', spot(50, -3.05), spot(50, -9), 'rail', 'watcher', { y: ROAD }),
    // the porters' corner at the tally board
    stand('tally-1', spot(21, 4.1), spot(21, 6), 'tells', 'vendor', { wears: PORTER }), at(CARRIES, 5, 12, stand('porter-morning', spot(19.9, 4.1), spot(21, 5), 'hears', 'watcher')), at(CARRIES, 14, 19, stand('porter-late', spot(19.9, 4.1), spot(21, 5), 'points', 'watcher')), at(CARRIES, 22, 3, stand('porter-night', spot(23.4, -3.05), spot(23.4, -9), 'rail', 'watcher', { y: ROAD })),
    stand('waits-1', spot(50.6, 4.3), spot(48.4, 0), 'fold', 'watcher'), stand('waits-2', spot(49.7, 4.4), spot(50.6, 4.3), 'talk', 'watcher'),
    // the one who waits for a train: before the board in the morning, at the railing in the afternoon, and at night still on the steps
    at(WAITS, 5, 12, stand('passenger-morning', [184.8, 15.5], BOARD, 'bag', 'customer')), at(WAITS, 15, 21, stand('passenger-late', spot(53, -3.05), spot(53, -9), 'rail', 'watcher', { y: ROAD })),
    // the one who winds the clocks: under the post clock, then at the timetable, and last at the board when the road is quiet
    at(WINDS, 6, 12, stand('winder-morning', spot(54.1, 4.1), spot(55.2, 4.6), 'up', 'watcher')), at(WINDS, 14, 20, stand('winder-late', spot(44.5, 4.1), spot(45.7, 4.5), 'up', 'watcher')), at(WINDS, 20, 2, stand('winder-night', [184.8, 15.5], BOARD, 'up', 'watcher')),
  ],
  rounds: [
    { id: 'porter-1', along: way(16, 46, 1.75), carries: 'crate', pace: 1.05, stops: [{ at: 0, secs: 6, does: 'pockets' }, { at: 5, secs: 4 }], wears: PORTER },
    { id: 'passenger-1', along: way(88, 48, 1.7), carries: 'bag', pace: 1.35, stops: [{ at: 7, secs: 9, does: 'phone' }] },
    { id: 'porter-2', along: way(64, 92, -1.7), carries: 'pole', pace: 1.1, stops: [{ at: 0, secs: 5 }, { at: 5, secs: 7 }], wears: PORTER },
    { id: 'passenger-2', along: way(3, 53, -1.75), carries: 'strap', pace: 1.3, stops: [{ at: 8, secs: 12, does: 'pockets' }] },
    ...strolls,
  ],
};
