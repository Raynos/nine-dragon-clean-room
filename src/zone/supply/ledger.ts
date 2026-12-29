// Record two facts independently. A porter is paid for clearing the obstruction here.
// A family can use a load only when it reaches them. Repeating the job leaves the last
// delivered goods in place until a new consignment reaches the far post.
import type { Visit } from '../visit';
import type { StreetEntry } from '../street-life';
import { take, turn, type Life, type Ticket } from '../neighbourhood/work';
import events from '../parts/events';
import { BOWL, BALANCE } from '../neighbourhood/meal-rail/orders';
import { orders } from './orders';
import { ships, type Line } from './timetable';
import type { Site } from './sites';

export const SLIP = 'secret/supply/reel', PATCH = 'secret/supply/recover';
export const ticket = (r: Line) => 'supply/delivered/' + r.id;
const delivered = (s: Readonly<StreetEntry> | undefined, time: number) => {
  if (!s?.choice) return undefined;
  return (s.due ?? 0) <= time ? s.choice : s.load;
};

export function status(life: Life, line: Line, now: number) {
  const old = life.read(ticket(line)), job = orders[line.id], receipt = life.read(job.id);
  const arrives = old?.due ?? 0, transit = arrives > now;
  const active = receipt && !receipt.result ? receipt : undefined;
  const left = active?.step === 'wait' ? Math.max(0, active.updated + 8 - now) : 0;
  return { done: delivered(old, now), transit, arrives, active, left, receipt };
}

export function handle(life: Life, line: Line, t: Ticket, act: number, now: number) {
  const job = orders[line.id], old = status(life, line, now);
  if (old.left || (old.transit && !t.started)) return null;
  const result = take(life, job, t, act, now);
  if (!result?.changed) return result;
  const order = life.read(job.id);
  if (order?.result === 'won' && order.choice) {
    const id = ticket(line);
    if (life.start(id, { occurrence: order.occurrence, step: 'sealed', load: old.done, due: ships(line, now) }))
      life.finish(id, order.occurrence, { choice: order.choice, result: 'won' });
  }
  return result;
}

export function work(life: Life, line: Line, now: number): Ticket | null {
  const t = turn(life, orders[line.id], now);
  if (!t || (!t.started && status(life, line, now).transit)) return null;
  return t;
}

/** The original public jobs own both their clocks and their pay. Never replace a loss with a win. */
export function influence(v: Visit, life: Life) {
  const seen = (id: string) => {
    const s = life.read('event/' + id);
    return s ? (s.repaired ? 'mended' : s.result ?? 'active') : v.file.mine.get(events).been[id]?.how;
  };
  const spoon = life.read(BALANCE);
  return {
    bed: seen('on-the-cart'), cut: seen('blackout'),
    meal: life.read(BOWL)?.choice,
    spoon: !!spoon && (spoon.result === 'won' || spoon.occurrence > 1),
    reel: life.read(SLIP)?.result === 'won', kite: life.read(PATCH)?.result === 'won',
  };
}
export type Influence = ReturnType<typeof influence>;

export interface Extra { at: Site; id: string; word: string; hint: string; read: string }
export function leftover(life: Life, line: Line, now: number, ended: boolean): Extra | undefined {
  if (!status(life, line, now).done) return;
  if (line.id === 'wind' && ended && !life.read(PATCH)) return {
    at: 'bridge', id: PATCH, word: 'Recover the torn kite',
    hint: 'A clipped corner is caught in the cloth by the Goodnight Bridge post.',
    read: '“That’s my first kite. I thought the wind had taken it over the wall.”',
  };
  if (line.id !== 'light') return;
  const spool = life.read(SLIP);
  if (!spool) return {
    at: 'shelter', id: SLIP, word: 'Save the empty spool',
    hint: 'The children at the Well are short of reels. There is a coil of string inside.',
    read: 'Take it to the school bag at the east end of the crooked bridge in the Well.',
  };
  if (!spool.result) return {
    at: 'school', id: SLIP, word: 'Wind a school reel',
    hint: 'Take the empty spool to the school bag at the east end of the crooked bridge in the Well.',
    read: 'The first reel spins all the way to the chalk line. Four hands reach for it.',
  };
}

export function rescue(life: Life, r: Line, item: Extra, now: number, ended: boolean): boolean {
  const next = leftover(life, r, now, ended);
  if (item.id !== next?.id || item.at !== next.at) return false;
  const { id } = item;
  if (item.at === 'shelter') return life.start(id, { occurrence: 1, step: 'wind', where: 'school', load: 'reel' });
  if (item.at === 'bridge' && !life.start(id, { occurrence: 1, step: 'repair', where: 'bridge' })) return false;
  return life.finish(id, 1, { result: 'won', choice: item.at === 'school' ? 'chalk' : 'mended' });
}
