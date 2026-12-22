import { bag, num, type Part } from '../saves';

/** something he has of theirs. Times are the city's own (zone/clock.ts) */
export interface Taken { id: string; worth: number; at: number; /** they saw that it was him */ seen: boolean; /** they know that it is gone */ missed: boolean }
/** what the people of one home remember of him */
export interface Memory {
  /** how often he has come in */ met: number;
  taken: Taken[];
  /** thefts of his that they saw, the settled ones too: this never goes down */ thefts: number;
  /** when he settled the last one, or null */ settled: number | null;
  /** when each thing that he paid for went: it is bought again some days later */ gone: Record<string, number>;
  /** when they were beaten, or null */ beaten: number | null;
  /** how often he drank with them */ cups: number;
}
export type Neighbours = Record<string, Memory>;
const MOST = 1e12, whole = (x: unknown): number => Math.floor(num(x, 0, MOST, 0)), when = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null);
export const stranger = (): Memory => ({ met: 0, taken: [], thefts: 0, settled: null, gone: {}, beaten: null, cups: 0 });
const read = (raw: unknown): Memory => {
  const o = bag(raw), ids = new Set<string>();
  const taken = (Array.isArray(o.taken) ? o.taken : []).flatMap((x): Taken[] => {
    const t = bag(x); if (typeof t.id !== 'string' || ids.has(t.id)) return []; ids.add(t.id);
    return [{ id: t.id, worth: whole(t.worth), at: num(t.at, 0, MOST, 0), seen: t.seen === true, missed: t.missed === true || t.seen === true }];
  });
  const gone = Object.fromEntries(Object.entries(bag(o.gone)).flatMap(([k, x]) => { const t = when(x); return t === null ? [] : [[k, t]]; }));
  return { met: whole(o.met), taken, thefts: Math.max(whole(o.thefts), taken.filter((t) => t.seen).length), settled: when(o.settled), gone, beaten: when(o.beaten), cups: whole(o.cups) };
};
/** what each home that he has walked into remembers of him, by the id of its room */
const part: Part<Neighbours> = { id: 'neighbours', of: 'mine', fresh: () => ({}), read: (raw) => Object.fromEntries(Object.entries(bag(raw)).map(([id, m]) => [id, read(m)])) };
export default part;
