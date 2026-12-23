import { bag, type Part } from '../saves';

/** How often he has done each thing while somebody was after him, by its name (src/zone/habits.ts): 'cut', 'dodge-left', 'hook'. Counted from the first
 *  fight on and shown nowhere, until somebody has it on cards */
export interface HabitsSave { did: Record<string, number> }
const whole = (x: unknown): Record<string, number> => Object.fromEntries(Object.entries(bag(x)).filter((e): e is [string, number] => Number.isInteger(e[1]) && (e[1] as number) > 0));
const part: Part<HabitsSave> = { id: 'habits', of: 'hero', fresh: () => ({ did: {} }), read: (raw) => ({ did: whole(bag(raw).did) }) };
export default part;
