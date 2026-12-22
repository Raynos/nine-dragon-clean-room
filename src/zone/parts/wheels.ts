import { bag, num, type Part } from '../saves';

/** wheels he has begun to wind (play/wheel.ts), 0 to 1, by "quest.step": a ratchet keeps what he has won */
export type Wheels = Record<string, number>;
const part: Part<Wheels> = { id: 'wheels', of: 'mine', fresh: () => ({}), read: (raw) => Object.fromEntries(Object.entries(bag(raw)).map(([k, x]) => [k, num(x, 0, 1, 0)] as const).filter(([, x]) => x > 0)) };
export default part;
