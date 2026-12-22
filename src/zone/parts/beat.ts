import { bag, type Part } from '../saves';

/** how far into a step of a mission he is: the beat he begins at when he comes back (src/one/run.ts) */
export interface BeatSave { at: Record<string, string> }
const part: Part<BeatSave> = { id: 'beat', of: 'mine', fresh: () => ({ at: {} }), read: (raw) => ({ at: Object.fromEntries(Object.entries(bag(bag(raw).at)).filter((e): e is [string, string] => typeof e[1] === 'string')) }) };
export default part;
