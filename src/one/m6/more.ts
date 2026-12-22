// What the beats of mission 6 share: a kit room in the page's game, his two choices, and Kang's numbers.
import type { Game } from '../../../pages/one/types';
import type { Scene } from '../../kit/bout';

/** the ground of a kit room moves in this game from now on. What it gives back ends that */
export function carries(g: Game, s: Pick<Scene, 'moves' | 'aboard'>): () => void {
  g.moves = () => s.moves?.(); g.aboard = () => !!s.aboard?.(); return () => { g.moves = g.aboard = null; };
}
/** a kit room's scene in the page's game */
export const sceneOf = (g: Game): Scene => ({ fight: g.fight, hero: g.hero, place: g.fight.place });

export type StairMark = 'clear' | 'blocked'; export type CartMark = 'lifted' | 'cut';
/** Was the stair clear when the roof cracked? Whoever comes in later than that, with nothing said, had it clear */
export function stairOf(g: Game): StairMark { return g.chose('stair') === 'blocked' ? 'blocked' : 'clear'; }

/**
 * Kang's count (the story's own numbers). It begins at 578 with the stair clear and at 566 without. Yun calls four over the plank, and the twelve
 * who never got down the stair after them: 582 either way. By the quiet floor it is three short, and those three are the boy, his sister and Tao.
 */
export const COUNT = { all: 611, begins: { clear: 578, blocked: 566 }, plank: 4, twelve: 12, short: 3 } as const;
