import { bag, strings, type Part } from '../saves';

/** the scenes he has been shown, by their names in story/scenes.json. The menu plays them again */
export interface Seen { scenes: string[] }
const part: Part<Seen> = { id: 'seen', of: 'mine', fresh: () => ({ scenes: [] }), read: (raw) => ({ scenes: strings(bag(raw).scenes) }) };
export default part;
