// On which day of the city each radio he tuned (src/zone/open/radio.ts) has paid him.
import { bag, type Part } from '../saves';

const radioPart: Part<{ paid: Record<string, number> }> = { id: 'radio', of: 'hero', fresh: () => ({ paid: {} }), read: (raw) => ({ paid: Object.fromEntries(Object.entries(bag(bag(raw).paid)).filter((e): e is [string, number] => typeof e[1] === 'number')) }) };
export default radioPart;
