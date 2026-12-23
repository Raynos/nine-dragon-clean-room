import { bag, strings, type Part } from '../saves';

/** the windows he has lit by hand, by place and by each one's own name, and the places where he has had what the last one brings */
export interface WindowsSave { lit: Record<string, string[]>; whole: string[] }
const part: Part<WindowsSave> = {
  id: 'windows', of: 'mine', fresh: () => ({ lit: {}, whole: [] }),
  read: (raw) => { const o = bag(raw); return { lit: Object.fromEntries(Object.entries(bag(o.lit)).map(([k, v]) => [k, [...new Set(strings(v))]])), whole: strings(o.whole) }; },
};
export default part;
