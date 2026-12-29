// The last safe handoff of each continuing task. The original outcome survives a repair.
// A new street feature starts with no entry, so an older save has never refused it.
import { bag, strings, type Part } from '../saves';

export type StreetPay = 'first' | 'repeat' | 'repair' | 'job' | 'contribution';
export type StreetResult = 'won' | 'lost' | 'left';
export interface StreetStep {
  step: string;
  who?: string;
  /** Named stop or exit. Coordinates can cease to be safe on a new build. */
  where?: string;
  load?: string;
  progress?: number;
  /** Unresolved opponents by role, with duplicates, excluding the actor held in `who`. */
  threats?: readonly string[];
  /** Active playing seconds still available to interrupt that actor. */
  windup?: number;
  /** Absolute playing seconds for this hero. Null clears the deadline. */
  due?: number | null;
  /** While away, the playing second at which leaving becomes final. */
  grace?: number | null;
}
export interface StreetStart extends StreetStep {
  occurrence: number;
  /** City time in seconds. */
  at?: number;
}
export interface StreetEnd {
  result: StreetResult;
  choice?: string;
  /** A downstream news deed that has not been reported yet. */
  news?: string;
  pending?: StreetPay;
}
export interface StreetEntry extends StreetStart, Partial<StreetEnd> {
  at: number;
  updated: number;
  repaired?: string;
  paid: StreetPay[];
}
export interface StreetSave { v: number; entries: Record<string, StreetEntry> }

export const LIFE_VERSION = 1;
const validPay = new Set<unknown>(['first', 'repeat', 'repair', 'job', 'contribution'] satisfies StreetPay[]);
const validResult = new Set<unknown>(['won', 'lost', 'left'] satisfies StreetResult[]);
const text = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
const number = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
export const source = (id: string): boolean => text(id) && !(id in Object.prototype);
export const occurrence = (n: unknown): n is number => number(n) && Number.isSafeInteger(n) && n > 0;
export const payment = (p: unknown): p is StreetPay => validPay.has(p);
export const result = (r: unknown): r is StreetResult => validResult.has(r);
export const validStep = (s: StreetStep): boolean => text(s.step)
  && [s.where, s.who, s.load].every(v => v === undefined || typeof v === 'string')
  && (s.progress === undefined || number(s.progress)) && (s.due == null || number(s.due))
  && (s.grace == null || number(s.grace))
  && (s.windup === undefined || number(s.windup))
  && (s.threats === undefined || (Array.isArray(s.threats) && s.threats.length <= 32 && s.threats.every(text)));

function entry(raw: unknown): StreetEntry | null {
  const r = bag(raw);
  if (!occurrence(r.occurrence) || !text(r.step) || (r.result !== undefined && !result(r.result))) return null;
  const at = number(r.at) ? r.at : 0;
  const out: StreetEntry = { occurrence: r.occurrence, step: r.step, at, updated: number(r.updated) ? r.updated : at, paid: strings(r.paid).filter(payment) };
  for (const k of ['where', 'who', 'load'] as const) if (typeof r[k] === 'string') out[k] = r[k];
  if (number(r.progress)) out.progress = r.progress;
  if (number(r.windup)) out.windup = r.windup;
  if (Array.isArray(r.threats)) out.threats = r.threats.slice(0, 32).filter(text);
  if (r.due === null || number(r.due)) out.due = r.due;
  if (r.grace === null || number(r.grace)) out.grace = r.grace;
  if (result(r.result)) {
    out.result = r.result;
    for (const k of ['choice', 'news', 'repaired'] as const) if (text(r[k])) out[k] = r[k];
    if (payment(r.pending) && !out.paid.includes(r.pending)) out.pending = r.pending;
  }
  return out;
}
const part: Part<StreetSave> = {
  id: 'street-life', of: 'mine',
  fresh: () => ({ v: LIFE_VERSION, entries: {} }),
  read(raw) {
    const r = bag(raw);
    // Keep the entire value unchanged if a later release owns it. Access is disabled in the helper.
    if (number(r.v) && r.v > LIFE_VERSION) return r as unknown as StreetSave;
    const save = part.fresh();
    for (const [id, value] of Object.entries(bag(r.entries))) {
      const valid = entry(value);
      if (source(id) && valid) save.entries[id] = valid;
    }
    return save;
  },
};
export default part;
