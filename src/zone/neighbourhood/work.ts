// The same small receipt drives the hands here, the other end of a delivery and what a passer-by
// will see tomorrow. Walking past a counter, reading an order and closing it leave no receipt.
import type { streetLife } from '../street-life';
import type { Tool } from './hands';

export type Life = ReturnType<typeof streetLife>;
interface Action { label: string; note?: string; reply?: string; hold?: number }
export type Act = Action & (
  | { next: string; load?: string; who?: string }
  | { choice: string; reply: string }
  | { tryAgain: string }
);
export interface Turn {
  at: string;
  word: string;
  /** Plain directions for anyone resuming, even at another time of day. */
  hint: string;
  acts: readonly Act[];
  /** After acceptance a single physical action can happen in the street. */
  direct?: true;
  hold?: number;
  /** Yield near an active story step, in metres. A direction on a stair has
   * no button to compete with, so the handover beside it can use -1. */
  waits?: number;
  /** A local game (turning a pole, balancing a load) supplies the interaction and calls take. */
  manual?: true;
  /** At this age of a delivery a neighbour offers a slower hand route.
   * The original clock, including unloaded time, decides which turn applies. */
  after?: { seconds: number; change: Partial<Omit<Turn, 'later' | 'after'>> };
  /** A direct action that first needs a piece of street machinery. */
  tool?: Tool;
  /** Subsequent turns of a recurring order. The saved occurrence fixes the goods, route
   * and possible answers until delivery, even when the clock rolls into another day. */
  later?: readonly Partial<Omit<Turn, 'later'>>[];
}
export interface Work {
  id: string;
  name: string;
  kind: 'side' | 'job' | 'secret';
  requires?: string;
  /** Seconds of city time after the last pay. Only a job may recur. */
  again?: number;
  first: string;
  turns: Readonly<Record<string, Turn>>;
}
export interface Ticket extends Turn { id: string; occurrence: number; step: string; started: boolean; late?: boolean }

function variation(t: Turn, occurrence: number): Turn {
  const index = (occurrence - 1) % (1 + (t.later?.length ?? 0));
  return index ? { ...t, ...t.later![index - 1] } : t;
}

/** No timer callback and no register of unloaded places. The next worker can pick up the order on either shore. */
export function turn(life: Life, work: Work, now: number): Ticket | null {
  const old = life.read(work.id);
  if (old?.result) {
    if (old.pending || old.news || work.kind !== 'job' || !work.again || now < old.updated + work.again) return null;
  }
  const started = !!old && !old.result;
  if (!started && work.requires && life.read(work.requires)?.result !== 'won') return null;
  const occurrence = (old?.occurrence ?? 0) + (started ? 0 : 1);
  const step = started ? old.step : work.first, t = work.turns[step];
  if (!t) return null;
  const current = variation(t, occurrence);
  const late = started && current.after && now - old.at >= current.after.seconds;
  return { ...current, ...(late ? { ...current.after!.change, late: true } : {}), id: work.id, occurrence, step, started };
}

interface Feedback { changed: boolean; reply: string }

/** The caller may still have a button from an old menu. Resolve against today's order, never its copy. */
export function take(life: Life, work: Work, ticket: Ticket, index: number, now: number): Feedback | null {
  const t = turn(life, work, now);
  if (!t || t.id !== ticket.id || t.occurrence !== ticket.occurrence || t.step !== ticket.step || t.started !== ticket.started || t.late !== ticket.late || t.at !== ticket.at) return null;
  const action = t.acts[index];
  if (!action) return null;
  if ('tryAgain' in action) return { changed: false, reply: action.tryAgain };
  if ('next' in action && !work.turns[action.next]) return null;
  const { id, occurrence } = t;
  if (!t.started && !life.start(id, { occurrence, step: t.step, where: t.at })) return null;
  if ('choice' in action) {
    const paid = work.kind === 'secret' ? undefined : occurrence > 1 ? 'repeat' : work.kind === 'job' ? 'job' : 'first';
    return life.finish(id, occurrence, { result: 'won', choice: action.choice, pending: paid })
      ? { changed: true, reply: action.reply } : null;
  }
  const next = variation(work.turns[action.next], occurrence);
  const moved = life.advance(id, occurrence, { step: action.next, where: next.at, who: action.who, load: action.load });
  return moved ? { changed: true, reply: action.reply ?? next.hint } : null;
}

/** Secrets lead to original finds. The original claimant retains the find key and its entire payment. */
export function settle(life: Life, work: Work, grant: (kind: 'side' | 'job') => void): boolean {
  const old = life.read(work.id), kind = work.kind;
  if (kind === 'secret' || !old?.pending || old.result !== 'won') return false;
  return life.pay(work.id, old.occurrence, old.pending, () => grant(kind));
}
