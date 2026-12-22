// What a smith has on his counter, what he gives and asks, and how he brings an old thing up to its wearer. Rules only: his place and his body are
// open/shops.ts, and the window is the screen's (mmo/state.ts, Shop).
//
// A plain piece for each slot is always there, so nobody stands before him with a purse from one camp and can have nothing. The better ones are single,
// and others lie there the next day of the city. What everything costs is in game/items.ts, against what a camp pays in pay.ts.
import { Rng } from '../../core/rng';
import { asks, BASE_IDS, BASES, better, canDiscard, pictureOf, price, rework, ROOM, slotOf, stow, titleOf, UNIQUE_REWARDS, type BaseId, type Gear, type Grade, type Item, type Slot } from '../../game/items';
import { does } from '../../menu/pages/gear';
import type { Mmo, Offer, Shop } from '../../mmo/state';
import type { PictureId } from '../../ui/icons';
import type { Haul } from '../haul';
import shopsPart from '../parts/shops';
import type { Visit } from '../visit';

/** (no bow: nobody lets him shoot yet, haul.ts) */
const SLOTS = ['blade', 'coat', 'boots', 'module'] as const satisfies readonly Slot[];
/** the single ones of a day, by grade. The best of all are found and never sold */
const SINGLE: readonly Grade[] = [1, 1, 2];
const FOUND = new Set<BaseId>(Object.values(UNIQUE_REWARDS).map((r) => r.base));
/** nor what belongs to somebody by its own words */
const basesOf = (slot: Slot): BaseId[] => BASE_IDS.filter((b) => BASES[b].slot === slot && !FOUND.has(b) && b !== 'carp-jian');

export interface Piece { /** the same all day, for this level */ key: string; item: Item; /** there is only one */ single: boolean }
/** what lies there on that day, for a hero of that level. The same whenever he looks */
export function goods(id: string, seed: number, day: number, level: number): Piece[] {
  const dice = new Rng(`${seed}/${id}/${day}/${level}`), piece = (slot: Slot, grade: Grade, n: number): Piece => ({ key: `${day}/${id}/${level}/${n}`, item: { id: 0, base: dice.pick(basesOf(slot)), grade, level }, single: grade > 0 }); dice.next();
  const free: Slot[] = [...SLOTS]; return [...SLOTS.map((s, n) => piece(s, 0, n)), ...SINGLE.map((g, n) => piece(free.splice(dice.int(0, free.length - 1), 1)[0], g, SLOTS.length + n))];
}

/** false: it is not in the bag, or it is a prize that nobody buys */
function away(gear: Gear, id: number): Item | null { const n = gear.bag.findIndex((i) => i.id === id && canDiscard(i)); return n < 0 ? null : gear.bag.splice(n, 1)[0]; }

export interface Trader { visit: Visit; haul: Haul; mmo: Mmo; soon(): void }
export function smith(who: Pick<Shop, 'id' | 'name' | 'keeper' | 'word'>, { visit, haul, mmo, soon }: Trader): Shop {
  const { gear, earner, city: { clock } } = visit, sold = visit.file.hero.get(shopsPart), lies = (): Piece[] => goods(who.id, clock.seed, clock.day(), haul.level);
  const done = (): true => { haul.refits(); soon(); return true; }, mine = (id: number): Item | undefined => gear.bag.find((i) => i.id === id) ?? Object.values(gear.worn).find((i) => i?.id === id);
  return {
    ...who,
    get stock(): Offer[] {
      return lies().map(({ key, item, single }) => {
        const d = better(item, gear, haul.level), gone = single && sold.sold.includes(key);
        return { id: key, name: titleOf(item), picture: pictureOf(item) as PictureId, price: asks(item), does: does(item, haul.level), about: BASES[item.base].what, quality: item.grade, slot: slotOf(item), level: item.level, better: Math.sign(d) as -1 | 0 | 1, than: d ? does(item, haul.level, d) : 'The same', ...(single ? { left: gone ? 0 : 1 } : {}), not: gone ? 'Sold out' : gear.bag.length >= ROOM ? 'Your bag is full' : null };
      });
    },
    buy(key) {
      const p = lies().find((x) => x.key === key); if (!p || gear.bag.length >= ROOM || (p.single && sold.sold.includes(key)) || !earner.spend(asks(p.item))) return false;
      const item: Item = { ...p.item, id: gear.next++ }, bare = !gear.worn[slotOf(item)]; stow(gear, item); if (p.single) sold.sold = [...sold.sold.filter((k) => Number(k.split('/')[0]) >= clock.day() - 1), key];
      mmo.note({ type: 'loot', name: titleOf(item), quality: item.grade, picture: pictureOf(item) as PictureId }); if (bare) haul.wear(item.id); return done();
    },
    worth: (id) => { const i = gear.bag.find((x) => x.id === id); return i && canDiscard(i) ? price(i) : 0; },
    sell(id) { const i = away(gear, id); if (!i) return false; const coins = price(i); earner.take({ xp: 0, coins }); mmo.note({ type: 'coins', amount: coins, from: `Sold: ${titleOf(i)}` }); return done(); },
    improve: {
      cost(id) { const i = mine(id), c = i && rework(i, haul.level); if (!i || !c) return null; const now = { ...i, level: haul.level }; return { ...c, does: `Level ${i.level} to ${haul.level}: ${does(now, haul.level)}` }; },
      do(id) { const i = mine(id), c = i && rework(i, haul.level); if (!i || !c || gear.parts < c.parts || !earner.spend(c.coins)) return false; gear.parts -= c.parts; i.level = haul.level; return done(); },
    },
  };
}
