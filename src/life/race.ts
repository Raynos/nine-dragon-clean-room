// Races over the roofs, and glides. Gates in order against somebody who knows the way. Losing costs nothing.
import guesses from '../../story/guesses.json';
import { MOVES } from '../move/numbers';
import type { Vec } from '../core/hook';
import type { Clock } from '../zone/clock';
import type { Earner } from '../zone/earn';
import type { Races } from '../zone/parts/races';

export interface RaceData {
  id: string; name: string; kind: 'roof' | 'glide';
  gates: readonly { at: Vec; /** how near counts (m) */ r: number }[];
  /** what the legs ask, measured on the real roofs: the widest gap, and the longest slip under it (m) */
  legs: readonly { gap: number; slip: number }[];
  /** seconds in which the other one gets to each gate after the first */
  rival: { who: string; at: readonly number[]; /** the way he really ran it, a place every so many seconds. Without one he goes straight from gate to gate */ path?: { every: number; at: readonly Vec[] } };
}
/** the rules of plan/zone.md, part 3.3 */
export const RULES = { gap: 11, slip: MOVES.fallDeadly.value, land: 200 } as const;
const apart = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const between = (a: Vec, b: Vec, u: number): Vec => { const k = Math.min(1, Math.max(0, u)); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; };

export function raceFaults(r: RaceData): string[] {
  const out: string[] = [], n = r.gates.length, bad = (why: string): void => { out.push(`${r.id}: ${why}`); };
  if (n < 3) bad(`${n} gates, and it needs 3 or more`);
  if (r.legs.length !== n - 1) bad(`${r.legs.length} legs between ${n} gates`);
  if (r.rival.at.length !== n - 1 || r.rival.at.some((t, i) => t <= (r.rival.at[i - 1] ?? 0))) bad('the other one needs a time for each gate after the first, each later than the last');
  r.legs.forEach((l, i) => {
    if (r.kind === 'roof' && l.gap > RULES.gap) bad(`leg ${i + 1} has a gap of ${l.gap} m, and ${RULES.gap} is the most`);
    if (r.kind === 'roof' && l.slip > RULES.slip) bad(`a slip on leg ${i + 1} falls ${l.slip} m, and over ${RULES.slip} kills`);
  });
  if (r.kind === 'glide') r.gates.slice(1).forEach((g, i) => { const m = apart(g.at, r.gates[i].at); if (m > RULES.land) bad(`${Math.round(m)} m from gate ${i + 1} to the next place to land, and ${RULES.land} is the most`); });
  return out;
}

export type RaceEnd = { won: boolean; time: number; best: boolean; coins: number };
const PRIZE = guesses.coins.race;
/** so far behind, or so long away from the next gate, and it is over */
const SLOW = 2.5;

export class Race {
  t = 0;
  /** the gate he is to reach next. The first is where he stands ready */
  next = 1;
  over: RaceEnd | null = null;
  constructor(readonly data: RaceData, private readonly saved: Races, private readonly earner: Earner, private readonly clock: Clock) {}
  /** where the other one is */
  rival(t = this.t): Vec {
    const { gates, rival: { at, path } } = this.data;
    if (path) { const u = Math.max(0, t / path.every), i = Math.min(path.at.length - 1, Math.floor(u)); return between(path.at[i], path.at[Math.min(path.at.length - 1, i + 1)], u - i); }
    const n = at.findIndex((x) => x > t);
    if (n < 0) return gates[gates.length - 1].at;
    const from = gates[n].at, to = gates[n + 1].at, t0 = at[n - 1] ?? 0, k = (t - t0) / (at[n] - t0);
    return between(from, to, k);
  }
  /** seconds he is ahead of the other one at the last gate, or behind below nought */
  lead = 0;
  tick(dt: number, hero: Vec): void {
    if (this.over) return;
    this.t += dt;
    const { gates, rival } = this.data, g = gates[this.next];
    if (apart(hero, g.at) <= g.r) { this.lead = rival.at[this.next - 1] - this.t; this.next++; }
    const last = rival.at[rival.at.length - 1];
    if (this.next === gates.length) this.end(this.t <= last); else if (this.t > last * SLOW) this.end(false);
  }
  /** he fell, and lives: the gate he came to last is where he goes on from. The clock runs all the while */
  get back(): Vec { return this.data.gates[this.next - 1].at; }
  /** he stops. It is no shame, and it costs nothing */
  leave(): void { if (!this.over) this.end(false); }
  private end(won: boolean): void {
    const { id } = this.data, { best, paid } = this.saved, finished = this.next === this.data.gates.length, record = finished && this.t < (best[id] ?? Infinity), day = this.clock.day();
    if (record) best[id] = this.t;
    let coins = 0;
    // the first win pays like a short job; after that a drink's worth, once a day
    if (won && paid[id] === undefined) coins = this.earner.errand('job').coins;
    else if (won && paid[id] !== day) coins = this.earner.take({ xp: 0, coins: PRIZE[0] + PRIZE[1] * this.earner.person.level }).coins;
    if (won) paid[id] = day;
    this.over = { won, time: this.t, best: record, coins };
  }
}
