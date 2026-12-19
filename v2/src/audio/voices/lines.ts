// Every spoken line, as data. v2/tools/voice/build.mjs reads this, finds the recorded takes, and writes the clips,
// their lengths and their mouth tracks beside it. Only types are imported here, so node can read the file as it is.

export interface Speaker { name: string }
export const SPEAKERS = {
  yeung: { name: 'Old Yeung' },
  ling: { name: 'Siu Ling' },
  ma: { name: 'Chief Engineer Ma' },
  boss: { name: 'The Black Lotus' },
  hawker: { name: 'Hawker' },
  station: { name: 'Station' },
} as const satisfies Record<string, Speaker>;
export type SpeakerId = keyof typeof SPEAKERS;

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
  /** the recordings, under ~/.cache/nine-dragon-voices; they are played in turn */
  takes: readonly string[];
}

const two = (f: string) => [`${f}__t1`, `${f}__t2`] as const;

export const LINES = {
  'yeung.up-there': { who: 'yeung', lang: 'en', kind: 'story', text: "[coughing] Ahem... [sighs] Young one. Up there... [low and serious] don't go up there.", takes: two('en-acted/en_grandpa_acted') },
  'ling.new-here': { who: 'ling', lang: 'en', kind: 'story', text: "[cheerful] Grandpa, they're new here. [confident] It's fine. I've got them. [playful] Come on, keep up!", takes: two('en-acted/en_girl_acted') },
  'ling.tease': { who: 'ling', lang: 'en', kind: 'story', text: '[laughing, over her shoulder, already walking away] He says that to everyone!', takes: two('en-acted/en_girl_tease') },
  'yeung.stairs': { who: 'yeung', lang: 'en', kind: 'story', text: '[quiet, to himself, worried] Mind the stairs, child. [slower] They moved again last night.', takes: two('en-acted/en_grandpa_stairs') },
} as const satisfies Record<string, Line>;
export type LineId = keyof typeof LINES;
export const line = (id: LineId): Line => LINES[id];

/** the words without the notes */
export const spoken = (text: string): string => text.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
export const subtitleOf = (l: Line): string => l.sub ?? spoken(l.text);
