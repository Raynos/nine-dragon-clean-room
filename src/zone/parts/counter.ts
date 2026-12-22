import { bag, type Part } from '../saves';

/** a steel counter with a thumb button: a number a line, and one in pencil under it */
export interface CounterSave { on: Record<string, number>; pencil: Record<string, number> }
const whole = (x: unknown): Record<string, number> => Object.fromEntries(Object.entries(bag(x)).filter((e): e is [string, number] => Number.isInteger(e[1]) && (e[1] as number) >= 0));
const part: Part<CounterSave> = { id: 'counter', of: 'mine', fresh: () => ({ on: {}, pencil: {} }), read: (raw) => ({ on: whole(bag(raw).on), pencil: whole(bag(raw).pencil) }) };
export default part;
