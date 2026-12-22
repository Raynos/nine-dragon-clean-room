// Every spoken line, as data: the first scene's, the quests' (quests/lines.ts) and the street's (town/lines.ts). tools/voice/build.mjs reads this,
// finds the recorded takes, and writes their lengths, their mouth tracks and the clips. Node reads the file as it is:
// only files that import nothing themselves, by their whole name.
import { CHAPTER_LINES } from '../../chapter/dialogue.ts';
import { QUEST_LINES, VOICES } from '../../quests/lines.ts';
import { STREET_LINES, STREET_VOICES } from '../../town/lines.ts';
import type { Words } from './line.ts';

export interface Speaker { name: string }
export const SPEAKERS = {
  ...VOICES, ...STREET_VOICES,
  boss: { name: 'The Black Lotus' },
  hawker: { name: 'Hawker' },
} as const satisfies Record<string, Speaker>;
export type SpeakerId = keyof typeof SPEAKERS;

export type { Through } from './line.ts';
export interface Line extends Words {
  who: SpeakerId;
  /** the recordings, under ~/.cache/nine-dragon-voices; they are played in turn */
  takes: readonly string[];
}

const two = (f: string) => [`${f}__t1`, `${f}__t2`] as const;

const FIRST = {
  'yeung.up-there': { who: 'yeung', lang: 'en', kind: 'story', text: "[coughing] Ahem... [sighs] Young one. Up there... [low and serious] don't go up there.", takes: two('en-acted/en_grandpa_acted') },
  'ling.new-here': { who: 'ling', lang: 'en', kind: 'story', text: "[cheerful] Grandpa, they're new here. [confident] It's fine. I've got them. [playful] Come on, keep up!", takes: two('en-acted/en_girl_acted') },
  'ling.tease': { who: 'ling', lang: 'en', kind: 'story', text: '[laughing, over her shoulder, already walking away] He says that to everyone!', takes: two('en-acted/en_girl_tease') },
  'yeung.stairs': { who: 'yeung', lang: 'en', kind: 'story', text: '[quiet, to himself, worried] Mind the stairs, child. [slower] They moved again last night.', takes: two('en-acted/en_grandpa_stairs') },
} as const satisfies Record<string, Line>;
export const LINES = { ...FIRST, ...QUEST_LINES, ...STREET_LINES, ...CHAPTER_LINES } as const;
export type LineId = keyof typeof LINES;

const MORE: Partial<Record<LineId, Partial<Line>>> = {
  // the old announcement itself, failing: so it is that very recording, and it stops inside its last word
  'ma.please': { text: QUEST_LINES['ma.walk'].text, sub: 'The stairs are quite safe. Please w...', takes: QUEST_LINES['ma.walk'].takes, through: 'speaker', breaks: true },
};
export const line = (id: LineId): Line => ({ ...LINES[id], ...MORE[id] });

export { guessLength, spoken, subtitleOf } from './line.ts';
