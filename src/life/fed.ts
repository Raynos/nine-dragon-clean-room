// What he ate, in a fight. The fighter hears three numbers and never of food.
import type { Fighter } from '../combat/fighter';
import type { Rng } from '../core/rng';
import { drop, roll, type Gear, type Item } from '../game/items';
import type { Meal } from '../zone/parts/meal';
import type { Rank } from '../zone/pay';
import { helped } from './meal';

/** once a tick, or when he has eaten: only what is different is handed on */
export function feed(fighter: Fighter, meal: Meal, played: number): void {
  const { health, breath, hits } = helped(meal, played), now = fighter.fed;
  if (now.health !== health || now.breath !== breath || now.hits !== hits) fighter.fed = { health, breath, hits };
}
/** what a foe leaves him, with luck in his stomach: now and then a thing where there was none */
export function leaves(rng: Rng, gear: Gear, foe: { level: number; rank: Rank }, hero: number, meal: Meal, played: number): { item: Item | null; parts: number } {
  const d = drop(rng, gear, foe, hero), { found } = helped(meal, played);
  return !d.item && found > 0 && rng.next() < found ? { ...d, item: roll(rng, gear, Math.max(1, Math.min(foe.level, hero + 1))) } : d;
}
