// The four lines these tests play: what is said, how long it takes, and when the words start. Whoever imports this gives them to
// the scene player, as a page does with its own story.
import lengths from '../../src/audio/voices/lengths.json';
import type { Words } from '../../src/audio/voices/line';
import { setScript } from '../../src/scene/script';

const say = (who: string, text: string): Words => ({ who, lang: 'en', kind: 'story', text });
const LINES: Record<string, Words> = {
  'yeung.up-there': say('yeung', "[coughing] Ahem... [sighs] Young one. Up there... [low and serious] don't go up there."),
  'ling.new-here': say('ling', "[cheerful] Grandpa, they're new here. [confident] It's fine. I've got them. [playful] Come on, keep up!"),
  'ling.tease': say('ling', '[laughing, over her shoulder, already walking away] He says that to everyone!'),
  'yeung.stairs': say('yeung', '[quiet, to himself, worried] Mind the stairs, child. [slower] They moved again last night.'),
};
const timed = lengths as Record<string, readonly number[]>;
export const lengthOf = (id: string, take: number): number => timed[`${id}.${take}`]?.[0] ?? 0;
export const wordsOf = (key: string): readonly number[] => timed[key]?.slice(1) ?? [];
setScript({ has: (id) => Object.hasOwn(LINES, id), line: (id) => LINES[id], takesOf: () => 2, lengthOf, wordsOf });
