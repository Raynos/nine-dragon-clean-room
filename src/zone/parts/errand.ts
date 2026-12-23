import { bag, num, type Part } from '../saves';

/** what he carries from one place to another: which errand, how far it is, and until when it is in time, in seconds of the city. `next`: when each can be taken again */
export interface Errand { id: string | null; step: 'go' | 'back'; until: number; late: boolean; next: Record<string, number> }
const part: Part<Errand> = {
  id: 'errand', of: 'hero', fresh: () => ({ id: null, step: 'go', until: 0, late: false, next: {} }),
  read: (raw) => {
    const o = bag(raw), next = Object.entries(bag(o.next)).flatMap(([k, t]) => { const at = num(t, 0, 1e10, -1); return at < 0 ? [] : [[k, at] as const]; });
    return { id: typeof o.id === 'string' ? o.id : null, step: o.step === 'back' ? 'back' : 'go', until: num(o.until, 0, 1e10, 0), late: o.late === true, next: Object.fromEntries(next) };
  },
};
export default part;
