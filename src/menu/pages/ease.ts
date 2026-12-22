// Easy, normal or hard, and what each of them changes (src/combat/ease.ts), one sentence for each.
import type { EaseId } from '../../combat/ease';
import type { Page, Row } from '../data';

export const NAMES: Readonly<Record<EaseId, string>> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
export const SAYS: Readonly<Record<EaseId, string>> = {
  easy: 'One foe strikes at a time and never from behind you, blows are slower and hurt less, and you are saved from a deadly fall.',
  normal: 'The fights as they were made: one foe strikes at a time at first, and from level 4 on two do.',
  hard: 'Two foes strike at once from the start, from behind you too, and their blows are quicker and hurt more.',
};
const ORDER: readonly EaseId[] = ['easy', 'normal', 'hard'];

/** The choice, and right under it what the chosen one is. All three at once did not fit a phone held sideways, and what hung
 *  below the edge could not be reached with keys or a gamepad: they go from row to row, and text is no row */
export const easeRows = (get: () => EaseId, set: (id: EaseId) => void): Row[] => [
  { pick: 'Fights', of: ORDER.map((id) => [id, NAMES[id]] as const), get, set: (v: string) => set(v as EaseId) },
  { text: SAYS[get()] },
  { text: 'You can change it at any time. The story, the lessons and what you find are the same on all three.', quiet: true },
];
export const easePage = (get: () => EaseId, set: (id: EaseId) => void): Page => ({ id: 'ease', title: 'Difficulty', han: '難度', rows: () => easeRows(get, set) });
