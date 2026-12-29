import { expect, it } from 'vitest';
import { asks, PART, price, ROOM, type Item } from '../../src/game/items';
import { Mmo, type Shop } from '../../src/mmo/state';
import { DAY } from '../../src/zone/clock';
import { Haul } from '../../src/zone/haul';
import type { Offer, Zone } from '../../src/zone/open';
import shops from '../../src/zone/open/shops';
import buyback from '../../src/zone/parts/buyback';
import { MAX_LEVEL } from '../../src/zone/pay';
import type { Visit } from '../../src/zone/visit';
import { SaveShelf } from './saves/shelf';

// Use the very offer opened by a press in the street. No separate test merchant.
function counter(visit: Visit, id = 'smith', soon = () => {}) {
  const mmo = new Mmo(), haul = new Haul(visit, visit.quests.book.get('m3')!);
  haul.free = true;
  const at = { x: 0, y: 0, z: 0 }, offers: Offer[] = [];
  shops.begin({
    visit, haul, mmo, soon, ground: { spots: { [id]: { at }, [id + '-keeper']: { at: { ...at, x: 1 } } } },
    game: { marks: {}, hero: { pos: at }, cam: { cut() {} } }, marks() {}, offers(rows: Offer[]) { offers.push(...rows); },
  } as unknown as Zone);
  expect(offers.map(o => o.id)).toEqual([id]);
  offers[0]!.press();
  return mmo.shop!;
}
function stock(visit: Visit, extra: Partial<Item> = {}): Item {
  const i: Item = { id: visit.gear.next++, base: 'post-coat', grade: 1, level: 1, ...extra };
  visit.gear.bag.push(i);
  return i;
}

it('keeps the improved piece distinct from two of the same name, through a restock and a reload', () => {
  const shelf = new SaveShelf('square'), v = shelf.visit();
  const plain = stock(v, { grade: 0 }), sold = stock(v), another = stock(v);
  const shop = counter(v);
  v.gear.parts = 10;
  expect(shop.improve!.do(sold.id)).toBe(true);
  expect(sold.level).toBe(3);
  const before = v.earner.person.coins, paid = price(sold), snapshot = { ...sold };
  expect(shop.worth!(sold.id)).toBe(paid);
  expect(shop.sell!(sold.id)).toBe(true);
  expect(shop.sell!(sold.id)).toBe(false);
  expect(v.earner.person.coins).toBe(before + paid);
  expect(v.gear.bag).toEqual([plain, another]);
  const [receipt] = shop.buyback!.stock;
  expect(receipt).toMatchObject({ price: paid, quality: sold.grade, level: 3 });
  expect(receipt!.about).toContain('tomorrow');
  expect(v.keep()).toBe('kept');
  expect(counter(shelf.visit('2')).buyback!.stock).toEqual([]);
  const back = shelf.visit(), clock = back.city.clock;
  clock.tick(clock.until(0) + DAY - 0.01);
  const trader = counter(back, 'trader');
  expect(trader.stock.map(o => o.id)).not.toEqual(shop.stock.map(o => o.id));
  expect(trader.buyback!.stock[0]).toMatchObject({ id: receipt!.id, price: paid, quality: sold.grade, level: 3 });
  expect(trader.buyback!.stock[0]!.about).toContain('tonight');
  expect(trader.buyback!.buy(receipt!.id)).toBe(true);
  expect(trader.buyback!.buy(receipt!.id)).toBe(false);
  expect(back.earner.person.coins).toBe(before);
  expect(back.gear.bag).toEqual([plain, snapshot, another]);
  expect(back.keep()).toBe('kept');
  const again = shelf.visit();
  expect(again.gear).toEqual(back.gear);
  expect(counter(again).buyback!.stock).toEqual([]);
});

it('requires space for gear and payment for each receipt, even after leaving and returning to a different counter', () => {
  const shelf = new SaveShelf(), v = shelf.visit(), sold = stock(v), smith = counter(v);
  expect(smith.sell!(sold.id)).toBe(true);
  const id = smith.buyback!.stock[0]!.id;
  while (v.gear.bag.length < ROOM) stock(v);
  v.gear.parts = 7;
  const mender = counter(v, 'bench'), before = v.earner.person.coins;
  expect(mender.buyback!.stock[0]!.not).toContain('full');
  expect(mender.buyback!.buy(id)).toBe(false);
  expect([v.gear.parts, v.gear.bag.length, v.earner.person.coins]).toEqual([7, ROOM, before]);
  for (const n of [0, 1.5, 8, NaN]) expect(mender.scrap!.sell(n)).toBe(false);
  expect(mender.scrap!.sell(7)).toBe(true);
  const stack = mender.buyback!.stock[0]!;
  expect(stack.price).toBe(7 * PART);
  expect(v.gear.parts).toBe(0);
  expect(v.earner.spend(v.earner.person.coins - 1)).toBe(true);
  expect(v.keep()).toBe('kept');
  const back = shelf.visit(), shelfAgain = counter(back, 'trader').buyback!;
  expect(shelfAgain.buy(stack.id)).toBe(false);
  expect([back.earner.person.coins, back.gear.parts]).toEqual([1, 0]);
  back.earner.take({ xp: 0, coins: 7 * PART });
  expect(shelfAgain.buy(stack.id)).toBe(true);
  expect(shelfAgain.buy(stack.id)).toBe(false);
  expect([back.gear.bag.length, back.gear.parts, back.earner.person.coins]).toEqual([ROOM, 7, 1]);
  back.gear.bag.pop();
  expect(shelfAgain.buy(id)).toBe(false);
  back.earner.take({ xp: 0, coins: price(sold) - 1 });
  expect(shelfAgain.buy(id)).toBe(true);
  expect([back.gear.bag.length, back.gear.parts, back.earner.person.coins]).toEqual([ROOM, 7, 0]);
});

it('refuses prizes and worn gear, keeps single stock sold and prevents a previous receipt buying a new sale', () => {
  const v = new SaveShelf().visit(), prize = stock(v, { base: 'heat-guard', grade: 3, level: 6 });
  v.earner.person.coins = 10000;
  const shop = counter(v), one = shop.stock.find(o => o.left === 1)!;
  expect(shop.worth!(prize.id)).toBe(0);
  expect(shop.sell!(prize.id)).toBe(false);
  expect(shop.buy(one.id)).toBe(true);
  const worn = v.gear.worn[one.slot!]!;
  expect(shop.sell!(worn.id)).toBe(false);
  expect(shop.buyback!.stock).toEqual([]);
  const replace = stock(v, { base: worn.base });
  const haul = new Haul(v, v.quests.book.get('m3')!);
  expect(haul.wear(replace.id)).toBe(true);
  const before = v.earner.person.coins;
  expect(one.price).toBe(asks(worn));
  expect(shop.worth!(worn.id)).toBeLessThan(one.price);
  let old = '';
  for (let i = 0; i < 3; i++) {
    expect(shop.sell!(worn.id)).toBe(true);
    expect(shop.buyback!.buy(old)).toBe(false);
    expect(shop.buy(one.id)).toBe(false);
    old = shop.buyback!.stock[0]!.id;
    expect(shop.buyback!.buy(old)).toBe(true);
    expect(v.gear.bag.filter(t => t.id === worn.id)).toEqual([worn]);
    expect(v.earner.person.coins).toBe(before);
  }
});

it('retires a receipt exactly when the second midnight passes, including a stale button', () => {
  const v = new SaveShelf().visit(), c = v.city.clock, shop = counter(v);
  const item = stock(v);
  expect(shop.sell!(item.id)).toBe(true);
  const id = shop.buyback!.stock[0]!.id, coins = v.earner.person.coins;
  c.tick(c.until(0) + DAY + 0.01);
  expect(shop.buyback!.buy(id)).toBe(false);
  expect(shop.buyback!.stock).toEqual([]);
  expect(v.earner.person.coins).toBe(coins);
  expect(v.gear.bag).toEqual([]);
});

it.each(['sale', 'return'])('a write cut short during a %s keeps the item, money and receipt together', step => {
  const shelf = new SaveShelf(), v = shelf.visit(), item = stock(v), shop = counter(v), coins = v.earner.person.coins;
  if (step === 'return') expect(shop.sell!(item.id)).toBe(true);
  expect(v.keep()).toBe('kept');
  if (step === 'sale') expect(shop.sell!(item.id)).toBe(true);
  else expect(shop.buyback!.buy(shop.buyback!.stock[0]!.id)).toBe(true);
  shelf.writesLeft = 3;
  expect(v.keep()).toBe('full');
  shelf.writesLeft = Infinity;
  const back = shelf.visit(), again = counter(back);
  expect(again.buyback!.stock.length).toBe(step === 'sale' ? 0 : 1);
  expect(back.gear.bag).toEqual(step === 'sale' ? [item] : []);
  expect(back.earner.person.coins).toBe(coins + (step === 'sale' ? 0 : price(item)));
  if (step === 'return') expect(again.buyback!.buy(again.buyback!.stock[0]!.id)).toBe(true);
  expect(back.gear.bag).toEqual([item]);
  expect(back.earner.person.coins).toBe(coins);
  expect(back.keep()).toBe('kept');
});

it('saves a sale before the counter can close, and saves the receipt as spent before the next press', () => {
  const shelf = new SaveShelf(), v = shelf.visit(), item = stock(v), purse = v.earner.person.coins;
  const shop = counter(v, 'smith', () => expect(v.keep()).toBe('kept'));
  expect(shop.sell!(item.id)).toBe(true);
  const again = shelf.visit(), back = counter(again, 'smith', () => expect(again.keep()).toBe('kept')).buyback!;
  expect(again.earner.person.coins).toBe(purse + price(item));
  const id = back.stock[0]!.id;
  expect(back.buy(id)).toBe(true);
  const final = shelf.visit();
  expect(counter(final).buyback!.buy(id)).toBe(false);
  expect(final.gear.bag).toEqual([item]);
  expect(final.earner.person.coins).toBe(purse);
});

it('at the level cap returns a top grade at the full sale price', () => {
  const shelf = new SaveShelf(), v = shelf.visit();
  v.earner.person.level = MAX_LEVEL;
  for (const [slot, base] of [['coat', 'post-coat'], ['boots', 'roof-boots'], ['module', 'wrist-spring']] as const) {
    v.gear.worn[slot] = { id: v.gear.next++, base, level: MAX_LEVEL, grade: 2 };
  }
  const sold = stock(v, { grade: 3, level: MAX_LEVEL }), purse = v.earner.person.coins;
  const smith = counter(v);
  expect(smith.stock.some(o => o.level === MAX_LEVEL)).toBe(true);
  expect(smith.sell!(sold.id)).toBe(true);
  expect(v.earner.person.coins).toBe(purse + price(sold));
  expect(v.keep()).toBe('kept');
  const next = shelf.visit(), receipts = counter(next).buyback!;
  expect(receipts.stock[0]).toMatchObject({ price: price(sold), level: MAX_LEVEL, quality: 3 });
  expect(receipts.buy(receipts.stock[0]!.id)).toBe(true);
  expect(next.gear.bag).toEqual([sold]);
  expect(next.earner.person.coins).toBe(purse);
});

it('rejects corrupt discounts, prizes and duplicate serials and never generates a new item id on read', () => {
  const item = stock(new SaveShelf().visit());
  const valid = { id: 5, day: 0, item, coins: price(item), position: 0 };
  const sold = [
    valid, { ...valid, id: 6 }, { id: 5, day: 0, parts: 1, coins: PART },
    { ...valid, id: 7, item: { ...item, id: 2 }, coins: 1 },
    { ...valid, id: 8, item: { ...item, id: 3, base: 'heat-guard' } },
    { ...valid, id: 9, item: { ...item, id: -1 } },
    { id: 10, day: 0, parts: 8, coins: PART }, { id: 11, day: 0, parts: -1, coins: -PART },
  ];
  expect(buyback.read({ sold })).toEqual({ next: 6, sold: [valid] });
  expect(buyback.read(null)).toEqual(buyback.fresh());
});
