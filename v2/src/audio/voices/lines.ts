// Every spoken line, as data: the first scene's, and the quests' (quests/lines.ts). v2/tools/voice/build.mjs reads this,
// finds the recorded takes, and writes their lengths, their mouth tracks and the clips. Node reads the file as it is:
// only files that import nothing themselves, by their whole name.
import { QUEST_LINES, VOICES } from '../../quests/lines.ts';

export interface Speaker { name: string }
export const SPEAKERS = {
  ...VOICES,
  boss: { name: 'The Black Lotus' },
  hawker: { name: 'Hawker' },
  station: { name: 'Station' },
} as const satisfies Record<string, Speaker>;
export type SpeakerId = keyof typeof SPEAKERS;

export type Through = 'speaker' | 'helmet' | 'mask';
export interface Line {
  who: SpeakerId;
  /** English: the story, the quests, the cutscenes. Mandarin: hawkers, the crowd, fight shouts and stations, which say a thing once. No other */
  lang: 'en' | 'cmn';
  /** what is said. [Notes for the actor] are not spoken */
  text: string;
  /** the subtitle, in English. Left out: the text itself */
  sub?: string;
  /** story: always subtitled, heard over everything. street: flavour, see STREET in scene/subtitles.ts */
  kind: 'story' | 'street';
  /** street only: the player should get this one, so it is subtitled from farther off and before the others */
  matters?: boolean;
  /** what the voice comes through (audio/through.ts); the recordings are clean */
  through?: Through;
  /** it breaks off in the middle of its last word, the speaker with it */
  breaks?: boolean;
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
export const LINES = { ...FIRST, ...QUEST_LINES } as const;
export type LineId = keyof typeof LINES;

/** (until quests/lines.ts says so itself) */
const THROUGH: Partial<Record<LineId, Through>> = { 'ma.morning': 'speaker', 'ma.walk': 'speaker', 'ma.please': 'speaker', 'visor.no-crack': 'helmet', 'hawk.nothing': 'helmet', 'mask.closed': 'mask' };
const MORE: Partial<Record<LineId, Partial<Line>>> = {
  // the old announcement itself, failing: so it is that very recording, and it stops inside its last word
  'ma.please': { text: QUEST_LINES['ma.walk'].text, sub: 'The stairs are quite safe. Please w...', takes: QUEST_LINES['ma.walk'].takes, breaks: true },
  // (recorded with these words; the quests' copy is being changed)
  'courier.cot': { text: "[reading chalk off a wall, slowly] Nineteen. [a beat, quieter] That's a child's bed." },
};
export const line = (id: LineId): Line => {
  const l: Line = LINES[id], through = l.through ?? THROUGH[id];
  return { ...l, ...(through ? { through } : {}), ...MORE[id] };
};

/** the words without the notes */
export const spoken = (text: string): string => text.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
export const subtitleOf = (l: Line): string => l.sub ?? spoken(l.text);
