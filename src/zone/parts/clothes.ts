import { bag, strings, type Part } from '../saves';

/** the coats a tailor has made for him, by name, and which one he has on. Null: his own (shops/clothes.ts) */
export interface Clothes { has: string[]; on: string | null }
const part: Part<Clothes> = {
  id: 'clothes', of: 'hero', fresh: () => ({ has: [], on: null }),
  read: (raw) => { const o = bag(raw), has = strings(o.has).slice(0, 100); return { has, on: typeof o.on === 'string' && has.includes(o.on) ? o.on : null }; },
};
export default part;
