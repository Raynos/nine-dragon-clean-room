// Which coils he hung (src/zone/open/coil.ts), by place: when he lit it, in real time (ms), and on which day of the city it last paid him.
import { bag, type Part } from '../saves';

const numbers = (raw: unknown): Record<string, number> => Object.fromEntries(Object.entries(bag(raw)).filter((e): e is [string, number] => typeof e[1] === 'number'));
const coilPart: Part<{ lit: Record<string, number>; paid: Record<string, number> }> = { id: 'coil', of: 'hero', fresh: () => ({ lit: {}, paid: {} }), read: (raw) => ({ lit: numbers(bag(raw).lit), paid: numbers(bag(raw).paid) }) };
export default coilPart;
