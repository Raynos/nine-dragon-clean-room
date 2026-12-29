import { bag, num, times, type Part } from '../saves';

/** The contracts of the city: in each place the one he has there and how far he is with it, and how many he has done, which says what comes next.
 *  `bands`: how often he has emptied each camp, which says who comes there next */
export interface Jobs { on: Record<string, { id: string; have: number; /** a new find order before its optional preparation */ needsPrep?: true; /** a timed delivery, by the city clock */ until?: number }>; /** only the job explicitly chosen for tracking */ mine: string | null; done: number; bands: Record<string, number>; /** the camps that have felled him as a beginner: they come one man smaller, until he beats them */ less: Record<string, number>; /** when each contract he has been paid for hangs there again, by the city's clock */ paid: Record<string, number>; /** he has been told, once, that a smith buys what he finds */ sells: boolean }
const count = (x: unknown): number => Math.floor(num(x, 0, 1e3, 0));
function onOf(raw: Record<string, unknown>): Jobs['on'] {
  // (until 22 December, 16:00, there was one for the whole city: 'stair-street.toll')
  if (typeof raw.on === 'string') return { [raw.on.slice(0, Math.max(0, raw.on.lastIndexOf('.')))]: { id: raw.on, have: count(raw.have) } };
  return Object.fromEntries(Object.entries(bag(raw.on)).flatMap(([place, x]) => {
    const { id, have, until, needsPrep } = bag(x);
    return typeof id === 'string' ? [[place, { id, have: count(have), ...(needsPrep === true && have === 0 ? { needsPrep: true as const } : {}), ...(typeof until === 'number' && Number.isFinite(until) && until >= 0 ? { until } : {}) }]] : [];
  }));
}
const part: Part<Jobs> = {
  id: 'jobs', of: 'hero',
  fresh: () => ({ on: {}, mine: null, done: 0, bands: {}, less: {}, paid: {}, sells: false }),
  read: (raw) => { const o = bag(raw); return { on: onOf(o), mine: typeof o.mine === 'string' ? o.mine : null, done: Math.floor(num(o.done, 0, 1e9, 0)), bands: times(o.bands), less: times(o.less), paid: times(o.paid), sells: o.sells === true }; },
};
export default part;
