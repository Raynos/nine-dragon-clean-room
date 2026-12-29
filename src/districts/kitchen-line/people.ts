// Who cooks, eats, carries and waits on Kitchen Line's first street, the most important first: on a phone, or where the picture gets slow, the end of
// each list is left out. Data only; an id never changes once it is out. src/zone/open/people.ts reads it.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { FOOT } from './card';
import { PLAN, TOPS } from './plan';
import { TAP } from './tap';
import { at, ROOFS, STALLS, STANDS, stoolsOf, TABLES } from './where';

const RAD = Math.PI / 180, COOK = ['rubber shoes', 'apron'] as const, PORTER = ['rubber shoes', 'towel'] as const;
const on = ([x, , z]: readonly [number, number, number], y: number = FOOT): Vec => ({ x, y: y + 0.02, z }), look = (from: Vec, x: number, z: number): number => Math.atan2(x - from.x, z - from.z);
const does = ['pot', 'calls', 'pot', 'sell'] as const, eats = ['bowl', 'eat', 'bowl'] as const;
/** the yard's four cooks stand behind their stoves; those at the pier have its plinth at their backs, and stand at the stall's end */
const cooks = STANDS.map((s, i): Stands => i < 4 ? { id: `cook-${i}`, at: on(at(s, i % 2 ? 0.35 : -0.35, -0.55)), facing: s.turn * RAD, does: does[i]!, role: 'vendor', dry: true, wears: COOK }
  : { id: `cook-${i}`, at: on(at(s, -s.wide / 2 - 0.45, 0.6)), facing: (s.turn + 60) * RAD, does: i === 5 ? 'calls' : 'pot', role: 'vendor', dry: true, wears: COOK });
/** guests on the low stools: at some stalls two, at others one, never all three */
const guests = STANDS.flatMap((s, i) => (i % 2 ? [1] : [0, 2]).map((q): Stands => ({ id: `eats-${i}-${q}`, at: on(stoolsOf(s, i)[q]!), facing: (s.turn + 180) * RAD, does: eats[q]!, role: 'sitter', seat: 0.3, dry: true, ...(q === 1 ? { wears: PORTER } : {}) })));
const round = TABLES.flatMap(([x, z], t) => [t % 3, (t + 1) % 3].slice(0, t % 2 ? 1 : 2).map((i, n): Stands => { const a = i * 2.1 + x, p = { x: x + Math.cos(a) * 0.8, y: FOOT + 0.02, z: z + Math.sin(a) * 0.8 }; return { id: `table-${t}-${n}`, at: p, facing: look(p, x, z), does: n ? 'talk' : 'eat', role: 'sitter', seat: 0.3, dry: true }; }));
const roofs = ROOFS.map(([x, z, turn], i): Stands => ({ id: `roof-cook-${i}`, at: { x: x - Math.sin(turn * RAD) * 0.5, y: TOPS.low + 0.04, z: z - Math.cos(turn * RAD) * 0.5 }, facing: turn * RAD, does: i === 1 ? 'calls' : 'pot', role: 'vendor', dry: true, wears: COOK }));
/** the two stalls at the northern end */
const north = STALLS.flatMap((s, i): Stands[] => [{ id: `north-cook-${i}`, at: on(at(s, i ? -0.5 : 0.45, -0.45)), facing: s.turn * RAD, does: i ? 'sell' : 'pot', role: 'vendor', dry: true, wears: COOK }, ...(i ? [0, 1] : [0, 2]).map((q): Stands => ({ id: `north-eats-${i}-${q}`, at: on(stoolsOf(s, i)[q]!), facing: (s.turn + 180) * RAD, does: eats[q]!, role: 'sitter', seat: 0.42, dry: true }))]);
/** the street's own middle, and one point more, round the corner of the stall south of the pier */
const LINE = PLAN.way.flatMap(({ at: p }): (readonly [number, number, number])[] => (p[2] === 13 ? [[-174.7, FOOT, 11.9], p] : [p])), END = LINE.length - 1, LAST = END - 1;
/** along it, from one of its points to another, `by` m to its side */
const way = (from: number, to: number, by: number): Vec[] => { const step = to > from ? 1 : -1, all = LINE; return Array.from({ length: Math.abs(to - from) + 1 }, (_, k) => { const i = from + k * step, p = all[i]!, a = all[Math.max(0, i - 1)]!, b = all[Math.min(END, i + 1)]!, l = Math.hypot(b[0] - a[0], b[2] - a[2]); return { x: p[0] + (b[2] - a[2]) / l * by, y: FOOT + 0.02, z: p[2] - (b[0] - a[0]) / l * by }; }); };

/** once the gang at the tap is beaten: one draws water, and two wait behind with what they carry */
const tapAt = (out: number, side: number): Vec => { const a = TAP.turn * RAD; return { x: TAP.x + Math.sin(a) * out + Math.cos(a) * side, y: FOOT + 0.02, z: TAP.z + Math.cos(a) * out - Math.sin(a) * side }; };
const queue = (['wash', 'pole', 'bag'] as const).map((does, i): Stands => ({ id: `tap-${i}`, at: tapAt(1.05 + i * 0.95, i * 0.14), facing: (TAP.turn + 180) * RAD, does, role: 'watcher', wears: i === 1 ? PORTER : COOK, beaten: ['kitchen-line.tap', 60] }));
/** one of the street through their day: the same body and voice in every place, by the name */
const day = (name: string, voice: NonNullable<Stands['voice']>, hours: readonly (readonly [from: number, to: number, at: Omit<Stands, 'id'> & { id: string }])[]): Stands[] => hours.map(([from, to, s]) => ({ ...s, name, voice, dry: true, hours: [from, to] as const }));
/** the third stool of a round table, the one nobody else has */
const freeAt = (t: number): { at: Vec; facing: number } => { const [x, z] = TABLES[t]!, a = ((t + 2) % 3) * 2.1 + x, p = { x: x + Math.cos(a) * 0.8, y: FOOT + 0.02, z: z + Math.sin(a) * 0.8 }; return { at: p, facing: look(p, x, z) }; };
/** a stool before one of the stalls, by its number among the three, and a place on foot before it */
const stool = (i: number, q: number): { at: Vec; facing: number } => ({ at: on(stoolsOf(STANDS[i]!, i)[q]!), facing: (STANDS[i]!.turn + 180) * RAD }), before = (i: number, a: number, out: number): { at: Vec; facing: number } => ({ at: on(at(STANDS[i]!, a, out)), facing: (STANDS[i]!.turn + 180) * RAD });
/** Three with a day. The signalman is on the platform for the first train and the late ones, eats at noon with the porters, and has his soup by the pier when his shift is over. The bowl
 *  washer scrubs behind the yard's stalls while the city eats, sits down when nobody does, and folds the cloths at night. The bone buyer haggles for the stock pots' bones before the
 *  city is up, sleeps the noon away over a table, and at night waits for the train with the full bag */
const DAYS: readonly Stands[] = [
  ...day('Signalman', 'porter', [[5, 11, { id: 'signal-early', at: { x: -193.7, y: FOOT + 0.02, z: -6.2 }, facing: 1.35, does: 'over', role: 'watcher' }], [11, 14, { id: 'signal-noon', ...freeAt(1), does: 'bowl', role: 'sitter', seat: 0.3 }], [14, 20, { id: 'signal-late', at: { x: -193.2, y: FOOT + 0.02, z: 4.6 }, facing: 1.8, does: 'calls', role: 'watcher' }], [20, 24, { id: 'signal-soup', ...stool(5, 0), does: 'cup', role: 'sitter', seat: 0.3 }]]),
  ...day('Bowl washer', 'granny', [[6, 14, { id: 'washes', ...before(2, 1.95, 0.35), does: 'wash', role: 'vendor' }], [14, 17, { id: 'washer-sits', ...stool(3, 0), does: 'cup', role: 'sitter', seat: 0.3 }], [17, 22, { id: 'washes-late', ...before(2, 1.95, 0.35), does: 'wash', role: 'vendor' }], [22, 1, { id: 'washer-folds', ...freeAt(3), does: 'fold', role: 'sitter', seat: 0.3 }]]),
  ...day('Bone buyer', 'tiles', [[4, 10, { id: 'bones-early', ...before(0, 0.9, 1.05), does: 'haggles', role: 'customer' }], [10, 16, { id: 'bones-noon', ...freeAt(4), does: 'old', role: 'sitter', seat: 0.3 }], [16, 21, { id: 'bones-pier', ...before(6, 0.95, 1.05), does: 'haggles', role: 'customer' }], [21, 4, { id: 'bones-train', at: { x: -193.5, y: FOOT + 0.02, z: -0.4 }, facing: 1.5, does: 'bag', role: 'watcher' }]]),
];
// Keep the cook and the two carriers and their original routes. These are
// the same three people when the tins, towels or clean lids change hands.
const pot = cooks[4]!;
const kitchen = day('Po-ying', 'bun', [
  [4, 8, { ...pot, id: 'latches-tins', does: 'fold' }],
  [8, 18, pot],
  [18, 21, { ...pot, id: 'teaches-pass', does: 'calls' }],
  [21, 4, { ...pot, id: 'scrubs-wok', does: 'wash' }],
]);
cooks[4] = kitchen[1]!;
const keeper = day('Shun','tiles',[
  [16,19,{id:'counts-greens',at:{x:-170.6,y:FOOT+.02,z:-25.9},facing:1.97,role:'customer',does:'bag',wears:PORTER}],
  [19,22,{id:'posts-water',at:{x:-171.04,y:FOOT+.02,z:-28.27},facing:1.01,role:'watcher',does:'pastes',wears:PORTER}],
]);
export const people: People = {
  stands: [
    ...DAYS, ...cooks.slice(0, 5), ...guests.slice(0, 6), ...round.slice(0, 3), ...cooks.slice(5), roofs[0]!, ...guests.slice(6), ...round.slice(3), ...roofs.slice(1),
    { id: 'hair-waits', at: { x: -153.9, y: FOOT + 0.02, z: -41.9 }, facing: 34.3 * RAD, does: 'phone', role: 'watcher' }, { id: 'mender', at: { x: -150.9, y: FOOT + 0.02, z: -43.6 }, facing: 10 * RAD, does: 'calls', role: 'vendor', wears: COOK },
    { id: 'waits-train', at: { x: -193.4, y: FOOT + 0.02, z: -3 }, facing: 1.2, does: 'phone', role: 'watcher' }, { id: 'waits-bag', at: { x: -192.9, y: FOOT + 0.02, z: 1.7 }, facing: 1.9, does: 'bag', role: 'watcher' },
    /* on the edge of the railway bridge, over the roofs: he takes the bowls off the lift (zone.ts, hoists) */ { id: 'takes-bowls', at: { x: -165.2, y: 278.03, z: -4.25 }, facing: Math.PI, does: 'over', role: 'watcher', dry: true, wears: COOK },
    ...north, ...queue, kitchen[0]!, ...kitchen.slice(2), ...keeper,
  ],
  // (they turn round before the bend to the long tables, where a camp stands, and pass the Conductor's place at the northern end with 3 m between)
  rounds: [
    // bowls and sacks go from the yard through the gate to the square, and empty ones back
    { id: 'carries-bowls', name: 'Yan', voice: 'porter', hours: [5,18], along: way(3, LAST, 0.7), carries: 'crate', pace: 1.2, stops: [{ at: 0, secs: 7, does: 'fold' }, { at: LAST - 3, secs: 5 }], wears: PORTER },
    { id: 'carries-water', name: 'Shun', voice: 'tiles', hours: [8,16], along: way(LAST, 4, 0.6), carries: 'pole', pace: 1.05, stops: [{ at: 0, secs: 6 }, { at: LAST - 4, secs: 8 }], wears: PORTER },
    { id: 'goes-to-eat', along: way(0, LAST, -0.8), pace: 0.95, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 9, does: 'over' }, { at: LAST, secs: 6 }] },
  ],
};
