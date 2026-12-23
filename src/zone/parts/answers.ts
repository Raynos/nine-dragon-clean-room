import { bag, times, type Part } from '../saves';

/** how often he has answered a boss's blow rightly, by boss and blow: 'Brother Shek/low' (mmo/hud/answers.ts) */
export interface AnswersSave { right: Record<string, number> }
const part: Part<AnswersSave> = { id: 'answers', of: 'hero', fresh: () => ({ right: {} }), read: (raw) => ({ right: times(bag(raw).right) }) };
export default part;
