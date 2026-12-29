import cityHours from '../../../story/city-hours.json';
// The working smith visits the theatre terrace while it still stands.
// His shelf, lessons, repairs and book of sales are the city's own.
import { at, IN } from '../../districts/red-door/frame';
import { serves } from '../aside/aside';
import type { Part } from '../open';
import { withBuyback } from '../shops/buyback';
import { smith, type Trader } from '../shops/smith';
import { faces, HIDE, plain, SOOT, Stand, type Counter, type Keeper } from '../shops/stand';

const keeper: Keeper = {
  id: 'wire-smith', name: 'Arc smith', word: 'Meet the smith', head: 'watchman', speaks: 'smith', reach: 2.75,
  role: {
    seed: 1403, params: { height: 1.81, build: .76, muscle: .77, sex: 0, age: 49, skin: .48 },
    outfit: plain([.06, .1, .135], { apron: { col: HIDE, edge: [.39, .14, .035] }, wraps: SOOT }),
  },
};

export default {
  id: 'bow', places: ['red-door'], beside: true,
  begin(o) {
    if ('heap-top' in (o.ground.spots ?? {}) || o.visit.quests.done(cityHours.stair)) return;
    let stand: Stand | null = null;
    function comes(): void {
      if (stand || !o.haul.harness || o.visit.quests.done(cityHours.stair)) return;
      const mark = at(16.85, 7.32, IN);
      stand = new Stand(o, keeper, mark);
      const { id, name, reach } = keeper;
      const c: Counter = { id, at: at(16.85, 6.54, IN).at, by: mark.at, reach, stand };
      o.marks([{ id, kind: 'shop', name, at: c.at }]);
      o.offers([{
        id, at: c.at, reach, word: keeper.word,
        press() {
          faces(o, c.by);
          const t: Trader = { visit: o.visit, haul: o.haul, mmo: o.mmo, soon: () => o.soon(), open: o, counter: c };
          o.mmo.shop = withBuyback(smith({ id: 'smith', name, word: 'Try a fitting or mend your gear' }, t), t);
          serves(o, 'smith', 'hello', 'smith');
        },
      }]);
    }
    comes();
    return {
      tick(dt) {
        if (stand && o.visit.quests.done(cityHours.stair)) { stand.end(); stand = null; o.marks([]); o.offers([]); return; }
        if (!stand && o.calm) comes();
        stand?.tick(dt);
      },
      draw(dt) { stand?.draw(dt); },
      end() { stand?.end(); },
    };
  },
} satisfies Part;
