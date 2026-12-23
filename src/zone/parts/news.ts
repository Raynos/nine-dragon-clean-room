import { bag, num, type Part } from '../saves';

/** something he did that people talk about. `at`: the city's own time, `from`: the district it happened in, `what`: the name in it, if any */
export interface Deed { id: string; at: number; from: string; what?: string }
export interface NewsSave { deeds: Deed[]; /** when each line was last said, by any mouth */ said: Record<string, number>; /** his deeds are watched since then; what was done before is old news */ since: number | null; /** what he had done when he was last watched (news/deeds.ts): a mission is played while nobody watches */ had?: string[] }
/** more than this many deeds nobody keeps in mind: the oldest goes */
export const MOST = 60;
const T = 1e12;
const part: Part<NewsSave> = {
  id: 'news', of: 'mine', fresh: () => ({ deeds: [], said: {}, since: null }),
  read: (raw) => {
    const o = bag(raw), text = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
    const deeds = (Array.isArray(o.deeds) ? o.deeds : []).flatMap((x): Deed[] => { const d = bag(x); return text(d.id) && text(d.from) ? [{ id: d.id, at: num(d.at, -T, T, 0), from: d.from, ...(text(d.what) && { what: d.what }) }] : []; }).slice(-MOST);
    const said = Object.fromEntries(Object.entries(bag(o.said)).flatMap(([k, t]) => (typeof t === 'number' && Number.isFinite(t) ? [[k, t]] : [])));
    return { deeds, said, ...(Array.isArray(o.had) && { had: o.had.filter(text) }), since: typeof o.since === 'number' && Number.isFinite(o.since) ? o.since : null };
  },
};
export default part;
