// The shops of the open zone: who stands behind which counter, and the window he opens. A keeper is where the place has a mark of his name
// (game.marks['smith']); a place without that mark has no such shop. What a shop sells and pays is in shops/, the window is the screen's (mmo/state.ts).
import type { Shop } from '../../mmo/state';
import type { Part } from '../open';
import { smith, type Trader } from '../shops/smith';
import { HIDE, plain, SOOT, Stand, type Keeper } from '../shops/stand';

interface Trades extends Keeper { opens(who: { id: string; name: string }, t: Trader): Shop }
const KEEPERS: readonly Trades[] = [
  { id: 'smith', name: 'Smith', word: 'Trade', head: 'porter', reach: 2.9, role: { seed: 1311, params: { height: 1.8, build: 0.55, muscle: 0.9, sex: 0, age: 41, skin: 0.5 }, outfit: plain([0.16, 0.17, 0.19], { apron: { col: HIDE, edge: SOOT }, wraps: HIDE }) }, opens: (who, t) => smith({ ...who, word: 'Buys, sells and improves gear' }, t) },
];
export default {
  id: 'shops',
  begin(o) {
    const { visit, haul, mmo, game } = o, here = KEEPERS.flatMap((k) => { const m = game.marks[k.id]; return m ? [{ k, s: new Stand(o, k, m) }] : []; }); if (!here.length) return;
    o.marks(here.map(({ k, s }) => ({ id: k.id, kind: 'shop', at: s.mark.at, name: k.name })));
    o.offers(here.map(({ k, s }) => ({ id: k.id, at: s.mark.at, reach: k.reach, word: k.word, press: () => { s.faced(); mmo.shop = k.opens({ id: k.id, name: k.name }, { visit, haul, mmo, soon: () => o.soon() }); } })));
    return { tick(dt) { for (const { s } of here) s.tick(dt); }, draw(dt) { for (const { s } of here) s.draw(dt); }, end() { for (const { s } of here) s.end(); } };
  },
} satisfies Part;
