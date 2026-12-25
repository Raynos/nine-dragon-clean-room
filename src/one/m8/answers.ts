// How the burying is staged (mission 8, steps 2 and 3), decided on 23 December 2026 (DECISIONS.md): exactly as the script has it. Each answer is one word or one list in `ANSWERS`. What is made of
// them stands in bury.ts (the wall, the seat before the stage), show.ts (the last scene) and carry.ts (who carries).
import type { GangRole } from '../../hero/gang';
import { SHEK } from '../../foes/bosses/shek-body';
import { HEAD, NOODLE_MAN } from '../../zone/shops/noodle-man';
import type { Bearing } from '../bearing';
import { RAIL_KING } from '../m2/folk';
import { FEI, FONG, RAIN_TALKS, YUN } from '../m4/folk';
import { WU_ROLE } from '../m5-folk';

/** petals in rings, from the outside in: how many, how long (m) and how far they rise; half their width; the eye's size (m) and colour */
export const FLOWERS = {
  aster: { rings: [[13, 0.052, 0.012], [9, 0.036, 0.026]], wide: 0.0085, eye: 0.009, tint: 0xa89a4c },
  chrysanthemum: { rings: [[17, 0.05, 0.008], [15, 0.043, 0.022], [12, 0.033, 0.034], [8, 0.021, 0.042]], wide: 0.0075, eye: 0.004, tint: 0xd8d2a8 },
  lily: { rings: [[3, 0.078, 0.05], [3, 0.072, 0.056]], wide: 0.018, eye: 0.007, tint: 0xb07a2a },
} as const;
/** the petals' colour: a name from here, whatever the kind. Another colour is one more word */
export const COLOURS = { white: 0xe6e3d8, cream: 0xe4d6ae, yellow: 0xd9b23c } as const;
export const MOURNERS = { yun: { role: YUN, how: 'before' }, king: { role: RAIL_KING, how: 'before' }, cook: { role: NOODLE_MAN, how: 'before' }, shek: { role: SHEK, how: 'before' }, fong: { role: FONG, how: 'before' }, fei: { role: FEI, how: 'loose' }, rain: { role: RAIN_TALKS, how: 'before' }, wu: { role: WU_ROLE, how: 'before' } } as const satisfies Record<string, { role: GangRole; how: Bearing }>;
export type Who = keyof typeof MOURNERS;
/** the three who carry with him, as the script names them: the front right corner, then the two behind (front left is his) */
export const BEARERS = ['yun', 'king', 'cook'] as const satisfies readonly Who[];
/** whose finished head it is, for whoever is made without the cast of mission 4 */
export const HEADS: Partial<Record<Who, string>> = { yun: 'yun', king: 'rail-king', cook: HEAD };

export interface Answers {
  /** which flowers lie at the wall, and their colour */ flower: keyof typeof FLOWERS; colour: keyof typeof COLOURS;
  /** who stands at the coffin itself, one to four of `MOURNERS`; the others stand a step behind them */ nearest: readonly Who[];
  /** the script's talk at the flowers (8.2) is spoken there, with its choice; false: nobody says anything, and it goes on when he has stood a while */ speaks: boolean;
  /** the last scene is played as the script has it; false: the stage stays empty */ plays: boolean;
}
export const ANSWERS: Answers = { flower: 'aster', colour: 'white', nearest: ['yun', 'king', 'cook', 'shek'], speaks: true, plays: true };
