// The road on foot from one place of the city to another: through which gates he comes there. It is read off the cards (`ways`, `joins`), and leads only where he may go today: never through a
// gate that is shut or locked, and never through a district that is not open. What lies between two gates is for the enemies' floors (../open/road.ts).
import type { Vec } from '../../core/hook';
import { CARDS, atRoom, whose, type Card, type Interior, type Way } from './district';
import { closed, locked } from './edge';
import { endless } from '../../core/ends';

/** a gate he goes through: where it stands, and the district behind it */
export interface Door { at: Vec; to: string; room?: Interior; /** m more from it to whatever lies lower behind it, and to it from whatever lies lower before it (`round` of a card's joins) */ after?: number; before?: number }
/** a metre up or down is so many on foot: the stairs turn */ const CLIMBS = 4.5;
const on = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * CLIMBS;
type Gate = Pick<Way, 'at' | 'to'> & { readonly round?: number };
/** m: so much lower counts */ const LOWER = 3;
/** m from one gate, or from where he is, to the next one or to the goal, all in one district */ const leg = (a: Vec, from: Door | null, b: Vec, to: Door | null): number => on(a, b) + (b.y < a.y - LOWER ? from?.after ?? 0 : 0) + (a.y < b.y - LOWER ? to?.before ?? 0 : 0);
const gatesOf = (c: Card, to: string): Gate[] => [...(c.ways ?? []), ...(c.joins ?? [])].filter((w) => w.to === to), nearest = (all: readonly Gate[], at: Vec): Gate | undefined => all.reduce<Gate | undefined>((a, b) => (a && on(a.at, at) <= on(b.at, at) ? a : b), undefined);
/** The other end of a gate: the neighbour's nearest gate back to here, if this one is its nearest too. A bridge may lie between the two, however long. None: only this card names it */
export const otherEnd = (c: Card, gate: Gate, there: Card): Gate | undefined => { const end = nearest(gatesOf(there, c.id), gate.at); return end && nearest(gatesOf(c, there.id), end.at) === gate ? end : undefined; };

/** every gate one can go through now, both ways, by the district it leads out of */
export function doors(cards: readonly Card[], done: (mission: string) => boolean): ReadonlyMap<string, readonly Door[]> {
  const open = new Map(cards.filter((c) => c.open).map((c) => [c.id, c])), shut = new Set(closed(cards, done)), out = new Map<string, Door[]>([...open.keys()].map((id) => [id, []]));
  const bars = (g: Gate | undefined): boolean => !!g && 'wide' in g && (shut.has(g as Way) || locked(g as Way, done));
  for (const c of open.values()) for (const gate of [...(c.ways ?? []), ...(c.joins ?? [])]) {
    // (a lock on either end bars the way, for whoever comes over it as well)
    const { at, to, round = 0 } = gate as Gate, there = open.get(to), end = there && otherEnd(c, gate, there); if (!there || bars(gate) || bars(end)) continue;
    // A set of apartments can share the art loader without sharing a hallway.
    // Both directions of this gate lead to the same individual threshold.
    if (c.interiors && c.joins) {
      const room = c.interiors[c.joins.indexOf(gate)];
      if (!room) throw new Error('Missing interior at a street entrance in ' + c.id);
      out.get(c.id)!.push({ at, to, room });
      out.get(to)!.push({ at, to: c.id, room });
      continue;
    }
    // (named by both: each goes to the gate as his own card has it)
    out.get(c.id)!.push(round ? { at, to, after: round } : { at, to }); if (!end) out.get(to)!.push(round ? { at, to: c.id, before: round } : { at, to: c.id });
  }
  return out;
}

/** each gate is looked at once: more than all of them; and more than any road goes through */ const TURNS = 20_000, DOORS = 1000;
/** Walking metres saved before changing a pointed gate, about the effect of one tread on two climb estimates. */
const TURN_MARGIN = 2.5;
/** The gates from `a` to `b`, in order; none if both are in one district. Null: no way on foot, or one of the two is nowhere */
export function road(a: Vec, b: Vec, cards: readonly Card[], gates: ReadonlyMap<string, readonly Door[]>, /** he is in that one already, though `a` still lies in the one before it */ into?: string, /** The tracker just pointed at this gate on the same approach */ via?: Door): readonly Door[] | null {
  const from = into === undefined ? whose(a, null, cards) : cards.find((c) => c.id === into), to = whose(b, null, cards); if (!from?.open || !to?.open) return null;
  const start = from.interiors && atRoom(a, from.interiors);
  const finish = to.interiors && atRoom(b, to.interiors);
  // The tracker can have crossed the gate while still on the landing.
  const leaving = from.interiors && (!start || start === 'street')
    ? gates.get(from.id)?.reduce<Door | undefined>((best, d) => !best || on(a, d.at) < on(a, best.at) ? d : best, undefined)?.room
    : start;
  if (from === to && leaving === finish) return [];
  interface Step { door: Door; long: number; last: Step | null; done?: true }
  const best = new Map<Door, Step>();
  const leaves = (id: string, at: Vec, long: number, last: Step | null): void => {
    for (const door of gates.get(id) ?? []) {
      // Enter exactly the destination room or leave exactly the starting
      // room. A through passage is walked on its real floors in the street.
      if (door.room && !(!last && door.room === leaving) && !(door.to === to.id && door.room === finish)) continue;
      // Only a tie at the first turn. Crossings, barred gates and reported distances stay exact.
      const extra = !last && via && door !== via ? TURN_MARGIN : 0;
      const l = long + leg(at, last?.door ?? null, door.at, door) + extra, was = best.get(door);
      if (!was || l < was.long) best.set(door, { door, long: l, last });
    }
  };
  leaves(from.id, a, 0, null); let end: Step | null = null, least = Infinity, turns = 0;
  for (;;) {
    if (++turns > TURNS) { endless('the road through the districts', TURNS); return null; }
    let next: Step | null = null; for (const s of best.values()) if (!s.done && (!next || s.long < next.long)) next = s;
    if (!next || next.long >= least) break; next.done = true;
    if (next.door.to === to.id) { const long = next.long + leg(next.door.at, next.door, b, null); if (long < least) { least = long; end = next; } } leaves(next.door.to, next.door.at, next.long, next);
  }
  if (!end) return null; const all: Door[] = []; for (let s: Step | null = end; s && all.length <= DOORS; s = s.last) all.unshift(s.door); if (all.length > DOORS) { endless('the gates of a road', DOORS); return null; } return all;
}
/** The doors to a stair up inside a district, which nobody walks: he is set down at its other end (`within` of ./ways.ts). Whose, its door and where one comes out, by the names of the card's spots, and the
 *  door up there that leads down again. (From the roof the arrow lay on the street 31 m under him, and in mission 5 he stood there until he fell.
 *  Not in the middle of a beat: in mission 4 he flies from that very roof) */
export const HOUSE_STAIRS: readonly (readonly [of: string, door: string, out: string, down: Vec])[] = [['red-door', 'roof-door', 'roof', { x: 152.3410334094153, y: 223.05, z: -0.008555012324561684 }]];
/** m: so far from where a stair comes out, wide and high, a place still lies on the same roof */ const ROOF = [45, 5] as const;
export const onRoof = (q: Vec, up: Vec): boolean => Math.hypot(q.x - up.x, q.z - up.z) < ROOF[0] && Math.abs(q.y - up.y) < ROOF[1];
/** m on foot from one place to another in one district. Up or down a stair inside a house he only presses a key at its door: then to that door, and on from the other. (At the door to the roof homes stood "160 m on foot") */
const walked = (a: Vec, b: Vec): number => {
  for (const [id, door, out, back] of HOUSE_STAIRS) {
    const s = CARDS.find((c) => c.id === id)?.spots, up = s?.[out]?.at, down = s?.[door]?.at; if (!up || !down || onRoof(a, up) === onRoof(b, up)) continue; const rises = onRoof(b, up), [low, high] = rises ? [a, b] : [b, a];
    if (whose(high, null)?.id === id) return Math.min(on(a, b), on(low, down) + on(rises ? up : back, high));
  }
  return on(a, b);
};
/** m on foot over those gates, about */
export const long = (a: Vec, gates: readonly Door[], b: Vec): number => { let l = 0, at = a; for (const p of [...gates.map((d) => d.at), b]) { l += walked(at, p); at = p; } return l; };
