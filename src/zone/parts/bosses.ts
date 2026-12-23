import { bag, type Part } from '../saves';

/** When he last beat each head of a district, by its id, in seconds played (src/zone/heads.ts): half an hour of play later that one stands there again */
export interface BossesSave { beaten: Record<string, number> }
const times = (x: unknown): Record<string, number> => Object.fromEntries(Object.entries(bag(x)).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]) && e[1] >= 0));
const part: Part<BossesSave> = { id: 'bosses', of: 'mine', fresh: () => ({ beaten: {} }), read: (raw) => ({ beaten: times(bag(raw).beaten) }) };
export default part;
