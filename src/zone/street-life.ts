// Receipts live next to the hero's other decisions. No player or timer lives in this module.
import part, { LIFE_VERSION, occurrence, payment, result, source, validStep, type StreetStart, type StreetStep, type StreetEntry, type StreetEnd, type StreetPay } from './parts/street-life';
import type { Visit } from './visit';

export type { StreetEnd, StreetEntry, StreetPay, StreetResult, StreetStart, StreetStep } from './parts/street-life';

function step(entry: StreetStep, change: StreetStep): boolean {
  if (!validStep(change)) return false;
  let changed = false;
  function set<K extends keyof StreetStep>(key: K): void {
    const next = change[key];
    if (next !== undefined && entry[key] !== next) { entry[key] = next; changed = true; }
  }
  set('step'); set('where'); set('who'); set('load'); set('progress'); set('due'); set('grace'); set('windup');
  const list = change.threats;
  if (list && (list.length !== entry.threats?.length || list.some((name, i) => name !== entry.threats![i]))) {
    entry.threats = [...list]; changed = true;
  }
  return changed;
}
const wage = (kind: StreetPay): boolean => kind === 'first' || kind === 'repeat' || kind === 'job';
const label = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';

/** A separate id per one-off choice or repeating task. New occurrences can replace only settled work. */
export function streetLife(visit: Visit) {
  const data = visit.file.mine.get(part), entries = data.v === LIFE_VERSION ? data.entries : null;
  const read = (id: string): StreetEntry | undefined => source(id) ? entries?.[id] : undefined;
  const current = (id: string, n: number) => { const s = read(id); return s?.occurrence === n ? s : undefined; };
  const now = () => visit.city.clock.now;
  return {
    read(id: string): Readonly<StreetEntry> | undefined { return read(id); },
    start(id: string, first: StreetStart): boolean {
      if (!entries || !source(id) || !occurrence(first.occurrence) || !validStep(first)) return false;
      const old = read(id);
      if (old && (!old.result || old.pending || old.news || first.occurrence <= old.occurrence)) return false;
      const at = first.at ?? now();
      if (!Number.isFinite(at) || at < 0) return false;
      const s: StreetEntry = { step: first.step, occurrence: first.occurrence, at, updated: at, paid: [] };
      step(s, first); entries[id] = s;
      return true;
    },
    advance(id: string, n: number, next: StreetStep): boolean {
      const s = current(id, n);
      if (!s || s.result || !step(s, next)) return false;
      s.updated = now(); return true;
    },
    finish(id: string, n: number, end: StreetEnd): boolean {
      const s = current(id, n);
      if (!s || s.result || !result(end.result)) return false;
      if (end.pending !== undefined && (!payment(end.pending) || end.pending === 'repair' || (wage(end.pending) && end.result !== 'won'))) return false;
      if (end.choice !== undefined && !label(end.choice) || end.news !== undefined && !label(end.news)) return false;
      s.result = end.result; s.updated = now();
      if (end.choice) s.choice = end.choice;
      if (end.news) s.news = end.news;
      if (end.pending) s.pending = end.pending;
      return true;
    },
    mend(id: string, n: number, choice: string): boolean {
      const s = current(id, n);
      if (!s?.result || s.result === 'won' || s.repaired || !label(choice)) return false;
      s.repaired = choice; s.updated = now(); return true;
    },
    /** Grant synchronously. A reentrant claim sees the receipt. A failed award may be retried. */
    pay(id: string, n: number, kind: StreetPay, grant: () => void): boolean {
      const s = current(id, n);
      if (!s?.result || !payment(kind) || s.paid.includes(kind)) return false;
      if (wage(kind) && (s.result !== 'won' || s.paid.some(wage) || (s.pending && wage(s.pending) && s.pending !== kind))) return false;
      if (kind === 'repair' && !s.repaired) return false;
      const person = visit.earner.person, { level, coins, xp, extra } = person;
      s.paid.push(kind);
      try { grant(); } catch (error) {
        s.paid.splice(s.paid.indexOf(kind), 1);
        s.pending ??= kind;
        Object.assign(person, { level, coins, xp, extra });
        throw error;
      }
      if (s.pending === kind) delete s.pending;
      s.updated = now(); return true;
    },
    reported(id: string, n: number, news: string): boolean {
      const s = current(id, n);
      if (!s?.news || s.news !== news) return false;
      delete s.news; s.updated = now(); return true;
    },
  };
}
