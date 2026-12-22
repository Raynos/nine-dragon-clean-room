// What a spoken line is, whoever wrote it, and the plain sums on its words. It imports nothing: the old script (lines.ts), the
// scene player and Node all read it.

export type Through = 'speaker' | 'helmet' | 'mask';
export interface Words {
  who: string;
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
}

/** the words without the notes */
export const spoken = (text: string): string => text.replace(/\[[^\]]*\]/g, ' ').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
/** how long it takes to say, where no recording tells (s): English by the word, Chinese by the character */
export const guessLength = (l: Words): number => 0.6 + (l.lang === 'cmn' ? (l.text.match(/\p{Script=Han}/gu)?.length ?? 0) / 4.5 : spoken(l.text).split(' ').length / 2.6);
export const subtitleOf = (l: Words): string => l.sub ?? spoken(l.text);
