// Food. One meal sits with him at a time, for some minutes of play. It helps a little and never decides a fight, so
// nobody has to eat to win.
import dishes from '../../story/dishes.json';
import guesses from '../../story/guesses.json';
import type { Earner } from '../zone/earn';
import type { Meal } from '../zone/parts/meal';

/** parts of a whole: 0.1 is a tenth more */
export interface Help { health: number; breath: number; hits: number; /** things found on foes */ found: number }
export interface Dish { name: string; gives: Partial<Help>; minutes: number }
export const DISHES: Readonly<Record<string, Dish>> = dishes;
/** the most a dish may give of each. More, and a cook would beat a smith */
export const MOST: Help = { health: 0.12, breath: 0.12, hits: 0.05, found: 0.05 };

const { bowl: [plain, each] } = guesses.food, BOWLS: Readonly<Record<string, number>> = guesses.food.dishes;
/** a plain bowl: about what one foe carries */
export const bowl = (level: number): number => plain + each * level;
/** (a dish nobody has put a price on costs one bowl) */
export const priceOf = (dish: string, level: number): number => (BOWLS[dish] === 0 ? 0 : Math.max(1, Math.round(bowl(level) * (BOWLS[dish] ?? 1))));

/** False: he cannot pay, or there is no such dish. A second meal takes the place of the first */
export function eat(id: string, meal: Meal, earner: Earner): boolean {
  const d = DISHES[id], p = earner.person;
  if (!d || !earner.spend(priceOf(id, p.level))) return false;
  meal.dish = id; meal.until = p.played + d.minutes * 60;
  return true;
}
export function helped(meal: Meal, played: number): Help {
  const d = meal.dish !== null && played < meal.until ? DISHES[meal.dish] : undefined;
  return { health: 0, breath: 0, hits: 0, found: 0, ...d?.gives };
}
