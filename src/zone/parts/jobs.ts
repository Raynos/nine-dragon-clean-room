import { bag, num, type Part } from '../saves';

/** The contracts of the street: the one he has, how far he is with it, and how many he has done, which says what comes next */
export interface Jobs { on: string | null; have: number; done: number }
const part: Part<Jobs> = {
  id: 'jobs', of: 'hero',
  fresh: () => ({ on: null, have: 0, done: 0 }),
  read: (raw) => { const o = bag(raw), on = typeof o.on === 'string' ? o.on : null; return { on, have: on ? Math.floor(num(o.have, 0, 1e3, 0)) : 0, done: Math.floor(num(o.done, 0, 1e9, 0)) }; },
};
export default part;
