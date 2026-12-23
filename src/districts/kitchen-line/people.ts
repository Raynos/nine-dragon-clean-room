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
export const people: People = {
  stands: [
    ...cooks.slice(0, 5), ...guests.slice(0, 6), ...round.slice(0, 3), ...cooks.slice(5), roofs[0]!, ...guests.slice(6), ...round.slice(3), ...roofs.slice(1),
    { id: 'hair-waits', at: { x: -153.9, y: FOOT + 0.02, z: -41.9 }, facing: 34.3 * RAD, does: 'phone', role: 'watcher' }, { id: 'mender', at: { x: -150.9, y: FOOT + 0.02, z: -43.6 }, facing: 10 * RAD, does: 'calls', role: 'vendor', wears: COOK },
    { id: 'waits-train', at: { x: -193.4, y: FOOT + 0.02, z: -3 }, facing: 1.2, does: 'phone', role: 'watcher' }, { id: 'waits-bag', at: { x: -192.9, y: FOOT + 0.02, z: 1.7 }, facing: 1.9, does: 'bag', role: 'watcher' },
    ...north, ...queue,
  ],
  // (they turn round before the bend to the long tables, where a camp stands, and pass the Conductor's place at the northern end with 3 m between)
  rounds: [
    // bowls and sacks go from the yard through the gate to the square, and empty ones back
    { id: 'carries-bowls', along: way(3, LAST, 0.7), carries: 'crate', pace: 1.2, stops: [{ at: 0, secs: 7 }, { at: LAST - 3, secs: 5 }], wears: PORTER },
    { id: 'carries-water', along: way(LAST, 4, 0.6), carries: 'pole', pace: 1.05, stops: [{ at: 0, secs: 6 }, { at: LAST - 4, secs: 8 }], wears: PORTER },
    { id: 'goes-to-eat', along: way(0, LAST, -0.8), pace: 0.95, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 9, does: 'over' }, { at: LAST, secs: 6 }] },
  ],
};
