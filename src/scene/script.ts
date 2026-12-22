// Where the words of a scene come from. The player and the score know no script of their own: whoever has one says so, once
// a page (the old story: audio/voices/files.ts). A line written in the scene itself (LineCue.say) needs none.
import type { Words } from '../audio/voices/line';

export interface Script {
  has(id: string): boolean;
  line(id: string): Words;
  /** what the subtitles call them */
  name(who: string): string;
  takesOf(id: string): number;
  /** seconds; 0 when nobody has recorded it */
  lengthOf(id: string, take: number): number;
  /** when each word of a take starts (s) */
  wordsOf(key: string): readonly number[];
}
const NONE: Script = {
  has: () => false, line: (id) => { throw new Error(`nobody has said what the line ${id} is`); }, name: (who) => who[0].toUpperCase() + who.slice(1),
  takesOf: () => 1, lengthOf: () => 0, wordsOf: () => [],
};
let now = NONE;
export const setScript = (s: Partial<Script>): void => { now = { ...NONE, ...s }; };
export const script = (): Script => now;
