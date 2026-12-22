import { bag, type Part } from '../saves';

/** how far into a step of a mission he is: the beat he begins at when he comes back (src/one/run.ts) */
/** what he had done to a head that he has not beaten yet: `share` of its health is left (0 to 1), and `at` is wherever the fight had got to, if it moves (m along the line) */
export interface Left { beat: string; share: number; at: number }
export interface BeatSave { at: Record<string, string>; /** by mission; it counts for its own beat alone */ left?: Record<string, Left> }
const isLeft = (x: unknown): x is Left => { const { beat, share, at } = bag(x); return typeof beat === 'string' && typeof share === 'number' && share > 0 && share <= 1 && typeof at === 'number' && Number.isFinite(at); };
const part: Part<BeatSave> = { id: 'beat', of: 'mine', fresh: () => ({ at: {} }), read: (raw) => ({ at: Object.fromEntries(Object.entries(bag(bag(raw).at)).filter((e): e is [string, string] => typeof e[1] === 'string')), left: Object.fromEntries(Object.entries(bag(bag(raw).left)).filter((e): e is [string, Left] => isLeft(e[1]))) }) };
export default part;
