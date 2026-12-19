// The side quests' spoken lines, in the form of lines.ts. (Written with the side quests.)
import type { QuestLine } from './lines';

export const SIDE_LINES = {} as const satisfies Record<string, QuestLine>;
export type SideLineId = keyof typeof SIDE_LINES;
