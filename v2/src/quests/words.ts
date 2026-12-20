// A line by its id, wherever it is written: who says it, what is read on the screen, and how long that takes.
import { CHAPTER_LINES, type ChapterLine } from '../chapter/dialogue';
import { LINES, spoken, type LineId } from '../audio/voices/lines';
import { QUEST_LINES, VOICES, type QuestLineId } from './lines';
import { SIDE_LINES, type SideLineId } from './side-lines';
import type { LineRef } from './types';

export interface Words { id: LineRef; who: string; name: string; text: string; secs: number; through?: string }
export function words(id: LineRef): Words {
  const l = CHAPTER_LINES[id as ChapterLine] ?? QUEST_LINES[id as QuestLineId] ?? SIDE_LINES[id as SideLineId] ?? LINES[id as LineId];
  if (!l) throw new Error(`no such line: ${id}`);
  const text = spoken(l.text);
  // a calm reader's pace; a recording's own length will take its place
  return { id, who: l.who, name: VOICES[l.who as keyof typeof VOICES]?.name ?? l.who, text, secs: 1.1 + text.split(' ').length * 0.36, through: (l as { through?: string }).through };
}
