// Temporary kitchens must still own the open menu at the instant coins change hands.
import { storyHolds } from '../big';
import type { Zone } from '../open';
import { eats } from '../open/food';
import { stall } from '../shops/food';
import type { Counter } from '../shops/stand';
import { distance } from './work';

export function hatch(o: Zone, counter: Counter, name: string, word: string, dishes: readonly string[]) {
  let serving: { shop: ReturnType<typeof stall>; current: () => boolean } | undefined;
  let meal: string | undefined;
  function shut(): void {
    if (serving && o.mmo.shop === serving.shop) o.mmo.shop = null;
    serving = undefined;
  }
  function here(): boolean {
    return o.calm && !storyHolds(o) && distance(counter.at,o.game.hero.pos) <= counter.reach;
  }
  const valid = (): boolean => !!serving && o.mmo.shop === serving.shop && here() && serving.current();
  return {
    open(current: () => boolean) {
      if (meal || o.mmo.shop || !here() || !current()) return;
      const shop = stall({ id: counter.id, name, word }, dishes, o.visit, dish => {
        meal = dish; shut(); o.soon();
      });
      const buy = shop.buy;
      shop.buy = id => {
        if (serving?.shop !== shop) return false;
        if (!valid()) { shut(); return false; }
        return buy(id);
      };
      serving = {shop,current};
      o.mmo.shop = shop;
    },
    tick() {
      if (serving && !valid()) shut();
      if (!meal || o.played || !o.calm) return;
      const bite = eats(o, meal, counter);
      if (o.plays(bite)) meal = undefined;
      else bite.stop?.();
    },
    end() { shut(); meal = undefined; },
  };
}
