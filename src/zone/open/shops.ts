// The shops of the open zone: who trades behind which counter, and the window he opens. A shop is where the place has a mark or a spot of its name
// (shops/stand.ts, counter); a place without one has no such shop. What a shop sells and pays is in shops/, the window is the screen's (mmo/state.ts).
import type { Shop } from '../../mmo/state';
import type { Part } from '../open';
import { smith, turn, type Trader } from '../shops/smith';
import { withBuyback } from '../shops/buyback';
import { serves } from '../aside/aside';
import { counter, faces, HIDE, ours, plain, SOOT, type Keeper } from '../shops/stand';

interface Trades { id: string; name: string; word: string; /** he stands on the mark itself */ keeper?: Keeper; /** who serves where the place has a counter and nobody behind it (Ground.keepers): nobody stands behind two */ ours?: Keeper; opens(who: { id: string; name: string }, t: Trader): Shop }
const SMITH: Keeper = { id: 'smith', name: 'Smith', word: 'Trade', head: 'porter', speaks: 'smith', reach: 2.9, role: { seed: 1311, params: { height: 1.8, build: 0.55, muscle: 0.9, sex: 0, age: 41, skin: 0.5 }, outfit: plain([0.16, 0.17, 0.19], { apron: { col: HIDE, edge: SOOT }, wraps: HIDE }) } };
const SECOND: Keeper = { ...SMITH, head: 'watchman', speaks: 'second', role: { seed: 1381, params: { height: 1.74, build: 0.85, muscle: 0.8, sex: 0, age: 48, skin: 0.46 }, outfit: plain([0.1, 0.075, 0.06], { apron: { col: SOOT, edge: HIDE }, wraps: HIDE }) } };
/** the trader goes and comes: other goods every six hours of the city's clock */
const TURNS = 4;
const TRADES: readonly Trades[] = [
  { id: SMITH.id, name: SMITH.name, word: SMITH.word, keeper: SMITH, ours: SECOND, opens: (who, t) => smith({ ...who, word: 'Buys, sells and improves gear' }, t) },
  { id: 'trader', name: 'Trader', word: 'Trade', opens: (who, t) => smith({ ...who, word: `Buys and sells gear. New goods at ${String(turn(t.visit.city.clock, TURNS).next).padStart(2, '0')}:00` }, t, { mends: false, turns: TURNS }) },
  { id: 'bench', name: 'Mender', word: 'Repairs', opens: (who, t) => smith({ ...who, word: 'Improves gear, and buys what you find' }, t, { gear: false }) },
];
export default {
  id: 'shops', beside: true,
  begin(o) {
    const { visit, haul, mmo } = o, here = TRADES.flatMap((k) => { const c = counter(o, k.id, ours(o, k.id, k.ours) ?? k.keeper); return c ? [{ k, c }] : []; }); if (!here.length) return;
    o.marks(here.map(({ k, c }) => ({ id: k.id, kind: 'shop', at: c.at, name: k.name })));
    o.offers(here.map(({ k, c }) => ({
      id: k.id, at: c.at, reach: c.reach, word: k.word,
      press() {
        faces(o, c.by);
        const who = c.stand?.k.speaks ?? c.by, trader: Trader = { visit, haul, mmo, open: o, counter: c, soon: () => o.soon() };
        const shop = withBuyback(k.opens({ id: k.id, name: k.name }, trader), trader), { buy, improve } = shop;
        const glad = (did: boolean): boolean => { if (did) serves(o, k.id, 'thanks', who); return did; };
        shop.buy = (id) => glad(buy.call(shop, id));
        if (improve) { const { do: does } = improve; improve.do = (id) => glad(does.call(improve, id)); }
        mmo.shop = shop; serves(o, k.id, 'hello', who);
      },
    })));
    return { tick(dt) { for (const { c } of here) c.stand?.tick(dt); }, draw(dt) { for (const { c } of here) c.stand?.draw(dt); }, end() { for (const { c } of here) c.stand?.end(); } };
  },
} satisfies Part;
