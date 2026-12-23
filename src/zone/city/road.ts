// The road on foot from one place of the city to another: through which gates he comes there. It is read off the cards (`ways`, `joins`), and leads only where he may go today: never through a
// gate that is shut or locked, and never through a district that is not open. What lies between two gates is for the enemies' floors (../open/road.ts).
import type { Vec } from '../../core/hook';
import { whose, type Card } from './district';
import { closed, locked } from './edge';

/** a gate he goes through: where it stands, and the district behind it */
export interface Door { at: Vec; to: string }
/** a metre up or down is so many on foot: the stairs turn */ const CLIMBS = 4.5;
/** m: two cards that name each other here mean one gate */ const ONE = 12;
const on = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * CLIMBS, near = (a: Vec, b: Vec): boolean => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < ONE;

/** every gate one can go through now, both ways, by the district it leads out of */
export function doors(cards: readonly Card[], done: (mission: string) => boolean): ReadonlyMap<string, readonly Door[]> {
  const open = new Map(cards.filter((c) => c.open).map((c) => [c.id, c])), shut = new Set(closed(cards, done)), out = new Map<string, Door[]>([...open.keys()].map((id) => [id, []]));
  const bars = (from: string, to: string, at: Vec): boolean => (open.get(from)!.ways ?? []).some((w) => w.to === to && (shut.has(w) || locked(w, done)) && near(w.at, at));
  for (const c of open.values()) for (const { at, to } of [...(c.ways ?? []), ...(c.joins ?? [])]) {
    if (!open.has(to) || bars(c.id, to, at) || bars(to, c.id, at)) continue;
    // (named by both: each goes to the gate as his own card has it)
    out.get(c.id)!.push({ at, to }); if (![...(open.get(to)!.ways ?? []), ...(open.get(to)!.joins ?? [])].some((w) => w.to === c.id && near(w.at, at))) out.get(to)!.push({ at, to: c.id });
  }
  return out;
}

/** The gates from `a` to `b`, in order; none if both are in one district. Null: no way on foot, or one of the two is nowhere */
export function road(a: Vec, b: Vec, cards: readonly Card[], gates: ReadonlyMap<string, readonly Door[]>, /** he is in that one already, though `a` still lies in the one before it */ into?: string): readonly Door[] | null {
  const from = into === undefined ? whose(a, null, cards) : cards.find((c) => c.id === into), to = whose(b, null, cards); if (!from?.open || !to?.open) return null; if (from === to) return [];
  interface Step { door: Door; long: number; last: Step | null; done?: true }
  const best = new Map<Door, Step>(), leaves = (id: string, at: Vec, long: number, last: Step | null): void => { for (const door of gates.get(id) ?? []) { const l = long + on(at, door.at), was = best.get(door); if (!was || l < was.long) best.set(door, { door, long: l, last }); } };
  leaves(from.id, a, 0, null); let end: Step | null = null, least = Infinity;
  for (;;) {
    let next: Step | null = null; for (const s of best.values()) if (!s.done && (!next || s.long < next.long)) next = s;
    if (!next || next.long >= least) break; next.done = true;
    if (next.door.to === to.id) { const long = next.long + on(next.door.at, b); if (long < least) { least = long; end = next; } } leaves(next.door.to, next.door.at, next.long, next);
  }
  if (!end) return null; const all: Door[] = []; for (let s: Step | null = end; s; s = s.last) all.unshift(s.door); return all;
}
/** m on foot over those gates, about */
export const long = (a: Vec, gates: readonly Door[], b: Vec): number => { let l = 0, at = a; for (const p of [...gates.map((d) => d.at), b]) { l += on(at, p); at = p; } return l; };
