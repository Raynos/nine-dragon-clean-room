// What a smith has on his counter, what he gives and asks, and how he brings an old thing up to its wearer. Rules only: his place and his body are
// open/shops.ts, and the window is the screen's (mmo/state.ts, Shop).
//
// He shows only what would help this hero: up to three single pieces, each the next step up from what is worn in that place and dear enough to save for,
// and a plain one wherever a plain one is better than nothing. What everything costs is in game/items.ts, against what a camp pays in pay.ts.
import { MAX_LEVEL } from '../../combat/balance';
import { Rng } from '../../core/rng';
import { usable } from '../../bow/inventory';
import { fit, fittingOffers, FITTINGS } from '../../bow/fittings';
import { practice } from '../../bow/practice';
import { asks, BASE_IDS, BASES, better, canDiscard, PART, pictureOf, price, rework, ROOM, slotOf, stow, titleOf, UNIQUE_REWARDS, type BaseId, type Gear, type Grade, type Item, type Slot } from '../../game/items';
import { does } from '../../menu/pages/gear';
import type { Mmo, Offer, Shop } from '../../mmo/state';
import type { PictureId } from '../../ui/icons';
import type { Clock } from '../clock';
import type { Haul } from '../haul';
import type { Zone } from '../open';
import { FITS } from '../parts/bow';
import type { Counter } from './stand';
import shopsPart from '../parts/shops';
import type { Visit } from '../visit';

/** The opening shelf stays the same until he owns a crossbow. */
const SLOTS = ['blade', 'coat', 'boots', 'module'] as const satisfies readonly Slot[];
/** the steps up, by grade and by levels over his own. The best of all are found and never sold */
const STEPS: readonly (readonly [Grade, number])[] = [[1, 0], [2, 0], [2, 1]];
/** so many places have a single piece on one day */
const SINGLES = 3;
const FOUND = new Set<BaseId>(Object.values(UNIQUE_REWARDS).map((r) => r.base));
/** nor what belongs to somebody by its own words */
const basesOf = (slot: Slot): BaseId[] => BASE_IDS.filter((b) => BASES[b].slot === slot && !FOUND.has(b) && b !== 'carp-jian');

export interface Piece { /** the same all day, for this level */ key: string; item: Item; /** there is only one */ single: boolean }
/** what lies there on that day (or that part of it: 3.25), for a hero of that level who wears that: the cheapest first. The same whenever he looks, until he wears something else */
export function goods(id: string, seed: number, day: number, level: number, gear: Gear, bow = false): Piece[] {
  const slots: Slot[] = [...SLOTS]; if (bow) slots.push('bow');
  const dice = new Rng(`${seed}/${id}/${day}/${level}`); dice.next(); const out: Piece[] = [], today = [...slots];
  while (today.length > SINGLES) today.splice(dice.int(0, today.length - 1), 1);
  for (const slot of slots) {
    const all = basesOf(slot), [one, other] = [dice.pick(all), dice.pick(all)], item = (base: BaseId, grade: Grade, over = 0): Item => ({ id: 0, base, grade, level: Math.min(MAX_LEVEL, level + over) }), helps = (i: Item): boolean => better(i, gear, level) > 0;
    const cheap = item(one, 0); if (helps(cheap)) out.push({ key: `${day}/${id}/${level}/${slot}/0`, item: cheap, single: false });
    const step = today.includes(slot) ? STEPS.map(([grade, over]) => item(other, grade, over)).find(helps) : undefined; if (step) out.push({ key: `${day}/${id}/${level}/${slot}`, item: step, single: true });
  }
  return out.sort((a, b) => asks(a.item) - asks(b.item));
}

/** false: it is not in the bag, or it is a prize that nobody buys */
function away(gear: Gear, id: number, bow: boolean): Item | null { const n = gear.bag.findIndex((i) => i.id === id && usable(i, bow) && canDiscard(i)); return n < 0 ? null : gear.bag.splice(n, 1)[0]; }

/** scrap costs twice what anybody pays for it */
const SCRAP = 'scrap', SCRAP_COSTS = 2 * PART;
export interface Trader { visit: Visit; haul: Haul; mmo: Mmo; soon(): void; open?: Zone; counter?: Counter }
/** he lays out new goods so many times a day: which part of the day it is, and the hour of the next */
export const turn = (clock: Pick<Clock, 'day' | 'hour'>, turns: number): { day: number; next: number } => { const n = Math.floor((clock.hour() / 24) * turns); return { day: clock.day() + n / turns, next: (((n + 1) * 24) / turns) % 24 }; };
export function smith(who: Pick<Shop, 'id' | 'name' | 'keeper' | 'word'>, { visit, haul, mmo, soon, open, counter }: Trader, { mends = true, turns = 1, gear: sells = true }: { /** false: he only trades */ mends?: boolean; /** new goods, times a day */ turns?: number; /** false: a mender, who has nothing to wear on his counter, only scrap */ gear?: boolean } = {}): Shop {
  const { gear, earner, city: { clock } } = visit, sold = visit.file.hero.get(shopsPart), had = new Set(sold.sold), bought = new Map<string, number>();
  // (what lies there stays while he stands there, whatever he puts on; what he had of it before is gone)
  const h = who.id === 'smith' && sells && mends ? haul.harness : null;
  const shelf = !sells ? [] : goods(who.id, clock.seed, turn(clock, turns).day, haul.level, gear, haul.ownsBow).filter((p) => !had.has(p.key));
  const done = (): true => { haul.refits(); soon(); return true; };
  const mine = (id: number): Item | undefined => {
    const i = gear.bag.find((i) => i.id === id) ?? Object.values(gear.worn).find((i) => i?.id === id);
    return i && usable(i, haul.ownsBow) ? i : undefined;
  };
  const shop: Shop = {
    ...who,
    ...(h && open && counter && { practice: {
      get word() { return h.lesson ? 'Practise' : 'Try the Arc'; },
      start() { practice(open, counter, h, () => { mmo.shop = shop; }); },
    } }),
    get stock(): Offer[] {
      if (!sells) return [{ id: SCRAP, name: 'Scrap', picture: 'parts', price: SCRAP_COSTS, does: 'One piece', about: 'He makes your things better with it.' }];
      const stock: Offer[] = shelf.map(({ key, item, single }) => {
        const d = better(item, gear, haul.level), gone = single && sold.sold.includes(key), his = bought.get(key), lies = his !== undefined && gear.bag.some((i) => i.id === his);
        return { id: key, name: titleOf(item), picture: pictureOf(item) as PictureId, price: asks(item), does: does(item, haul.level), about: BASES[item.base].what, quality: item.grade, slot: slotOf(item), level: item.level, better: Math.sign(d) as -1 | 0 | 1, than: d ? does(item, haul.level, d) : 'The same', ...(single ? { left: gone ? 0 : 1 } : {}), not: gone ? 'Sold out' : gear.bag.length >= ROOM ? 'Your bag is full' : null, ...(lies ? { wear: () => haul.wear(his) && done() } : {}) };
      });
      return h ? [...fittingOffers(h, done), ...stock] : stock;
    },
    buy(key) {
      const id = FITS.find(f => key === 'fit/' + f);
      if (id) {
        if (!h || h !== haul.harness || !fit(gear, h, id, price => earner.spend(price))) return false;
        mmo.note({ type: 'loot', name: FITTINGS[id].name, quality: 1, picture: FITTINGS[id].picture });
        return done();
      }
      if (key === SCRAP) { if (sells || !earner.spend(SCRAP_COSTS)) return false; gear.parts++; return done(); }
      const p = shelf.find((x) => x.key === key); if (!p || gear.bag.length >= ROOM || (p.single && sold.sold.includes(key)) || !earner.spend(asks(p.item))) return false;
      const item: Item = { ...p.item, id: gear.next++ }, bare = !gear.worn[slotOf(item)]; stow(gear, item); bought.set(key, item.id); if (p.single) sold.sold = [...sold.sold.filter((k) => Number(k.split('/')[0]) >= clock.day() - 1), key];
      mmo.note({ type: 'loot', name: titleOf(item), quality: item.grade, picture: pictureOf(item) as PictureId }); if (bare) haul.wear(item.id); return done();
    },
    worth: (id) => { const i = gear.bag.find((x) => x.id === id); return i && usable(i, haul.ownsBow) && canDiscard(i) ? price(i) : 0; },
    sell(id) { const i = away(gear, id, haul.ownsBow); if (!i) return false; const coins = price(i); earner.take({ xp: 0, coins }); mmo.note({ type: 'coins', amount: coins, from: `Sold: ${titleOf(i)}` }); return done(); },
    // (so that there is always something to be had for a day's work, also when nobody wants what is in his bag)
    scrap: { each: PART, sell(n) { const k = Math.min(Math.floor(n), gear.parts); if (!(k > 0)) return false; gear.parts -= k; earner.take({ xp: 0, coins: k * PART }); mmo.note({ type: 'coins', amount: k * PART, from: `Sold: ${k} scrap` }); return done(); } },
    ...(mends && { improve: {
      cost(id) { const i = mine(id), c = i && rework(i, haul.level); if (!i || !c) return null; const now = { ...i, level: haul.level }; return { ...c, does: `Level ${i.level} to ${haul.level}: ${does(now, haul.level)}` }; },
      do(id) { const i = mine(id), c = i && rework(i, haul.level); if (!i || !c || gear.parts < c.parts || !earner.spend(c.coins)) return false; gear.parts -= c.parts; i.level = haul.level; return done(); },
    } }),
  };
  return shop;
}
