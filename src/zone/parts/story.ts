import { story } from '../book';
import { newStory, readStory, type StorySave } from '../quests';
import type { Part } from '../saves';

/** quests, choices and flags. Read against the quests this build has */
const part: Part<StorySave> = { id: 'story', of: 'mine', fresh: newStory, read: (raw) => readStory(raw, story()) };
export default part;
