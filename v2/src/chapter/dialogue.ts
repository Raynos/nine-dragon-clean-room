import { SQUARE_LINES, SQUARE_WORK } from './script.ts';
import type { QuestLine } from '../quests/lines.ts';

export const SCRIPT = { ...SQUARE_LINES, ...SQUARE_WORK };
export type ChapterLine = keyof typeof SCRIPT;
export const CHAPTER_LINES = Object.fromEntries(Object.entries(SCRIPT).map(([id, [who, text]]) => {
  const first = 'dead-drop/en_dd.' + id;
  const through = id.startsWith('radio.') || ['guard.reward', 'guard.relay', 'guard.bypass'].includes(id) ? 'speaker' : undefined;
  return [id, { who, text, lang: 'en', kind: 'story', through, takes: [first + '__t1', first + '__t2'] } satisfies QuestLine];
})) as unknown as Record<ChapterLine, QuestLine>;
