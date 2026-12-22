// A stall where he eats. What a dish gives and costs is story/dishes.json and life/meal.ts; here it is a counter with some of them on it, and what the
// screen says while a meal lasts. Rules only: the cook, his place and how he eats there are open/food.ts.
import { roll, type Item } from '../../game/items';
import type { Rng } from '../../core/rng';
import { DISHES, eat, helped, priceOf, type Dish } from '../../life/meal';
import type { Buff, Offer, Shop } from '../../mmo/state';
import type { PictureId } from '../../ui/icons';
import mealPart, { type Meal } from '../parts/meal';
import type { Visit } from '../visit';

/** '+12% health, +3% damage' */
export const gives = ({ gives: g }: Dish): string => ([['health', 'health'], ['breath', 'breath'], ['hits', 'damage'], ['found', 'finds']] as const).flatMap(([k, word]) => { const n = g[k]; return n ? [`+${Math.round(n * 100)}% ${word}`] : []; }).join(', ');
const PICTURE: Readonly<Record<string, PictureId>> = { 'rice-porridge': 'porridge', 'fried-dough': 'dough', 'beef-noodles': 'noodles', 'wonton-soup': 'wontons', 'roast-goose-rice': 'goose', 'steamed-buns': 'dumplings', 'egg-tart': 'tart', 'herbal-tea': 'tea' };
export const mealOf = (visit: Visit): Meal => visit.file.hero.get(mealPart);

/** `ate`: he has paid for it and has it in his hand. The window shuts, and he eats */
export function stall(who: Pick<Shop, 'id' | 'name' | 'keeper' | 'word'>, dishes: readonly string[], visit: Visit, ate: (id: string) => void): Shop {
  const meal = mealOf(visit), { person } = visit.earner; let has = false;
  return {
    ...who,
    get stock(): Offer[] {
      const on = person.played < meal.until && meal.dish ? DISHES[meal.dish] : undefined;
      return dishes.map((id) => ({ id, name: DISHES[id].name, picture: PICTURE[id] ?? 'bun', price: priceOf(id, person.level), does: `${gives(DISHES[id])} for ${DISHES[id].minutes} min`, ...(on && !has ? { about: `Takes the place of what you ate: ${on.name}` } : {}), not: has ? 'Your meal is ready' : null }));
    },
    buy(id) { if (has || !dishes.includes(id) || !eat(id, meal, visit.earner)) return false; has = true; ate(id); return true; },
  };
}
/** what the screen says of it. Nothing once it is over */
export function buffs(meal: Meal, played: number): Buff[] {
  const d = meal.dish === null ? undefined : DISHES[meal.dish], left = meal.until - played;
  return d && left > 0 ? [{ id: `meal ${meal.dish}`, name: `${d.name}: ${gives(d)}`, deed: 'meal', left, of: d.minutes * 60 }] : [];
}
/** luck in his stomach: a thing more, now and then, off a foe. (No bow: haul.ts) */
export function lucky(rng: Rng, visit: Visit, foe: number, hero: number): Item | null {
  const { found } = helped(mealOf(visit), visit.earner.person.played);
  return found > 0 && rng.next() < found ? roll(rng, visit.gear, Math.max(1, Math.min(foe, hero + 1)), undefined, rng.pick(['blade', 'coat', 'boots', 'module'] as const)) : null;
}
