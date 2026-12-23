import { describe, expect, it } from 'vitest';
import { asks, BASE_IDS, BASES, better, PART, price, ROOM, rework, salvageYield, slotOf, titleOf, type Gear, type Item } from '../../src/game/items';
import { Mmo, type Note } from '../../src/mmo/state';
import { Haul } from '../../src/zone/haul';
import { foePay } from '../../src/zone/pay';
import type { Shelf } from '../../src/zone/saves';
import type { Zone } from '../../src/zone/open';
import { goods, smith, turn } from '../../src/zone/shops/smith';
import { counter } from '../../src/zone/shops/stand';
import { City, Visit } from '../../src/zone/visit';
import { PURSE } from '../../src/zone/parts/person';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
function open(s = shelf()) {
  const visit = new Visit(new City(s), s), haul = new Haul(visit, visit.quests.book.get('m3')!), mmo = new Mmo(), notes: Note[] = []; let saves = 0; mmo.on((n) => notes.push(n)); haul.free = true;
  /* (without what a new hero has in his pocket) */ if (visit.earner.person.coins === PURSE) visit.earner.person.coins = 0;
  return { s, visit, haul, notes, saves: () => saves, p: visit.earner.person, gear: visit.gear, shop: smith({ id: 'smith', name: 'Smith' }, { visit, haul, mmo, soon: () => saves++ }) };
}
const thing = (id: number, o: Partial<Item> = {}): Item => ({ id, base: 'post-coat', grade: 0, level: 1, ...o });

describe('the smith', () => {
  const wears = (level: number, ...grades: (Item['grade'] | null)[]): Gear => { const g = open().gear; (['blade', 'coat', 'boots', 'module'] as const).forEach((slot, n) => { const grade = grades[n]; if (grade !== null && grade !== undefined) g.worn[slot] = thing(n + 1, { base: BASE_IDS.find((b) => BASES[b].slot === slot)!, grade, level }); }); return g; };
  it('shows a newcomer a plain piece for each bare place, the same all day, and other finer ones tomorrow', () => {
    const bare = wears(1); for (const level of [1, 3, 8, 20]) { const g = goods('smith', 7, 3, level, bare); expect(g.filter((p) => !p.single).map((p) => slotOf(p.item)).sort()).toEqual(['blade', 'boots', 'coat', 'module']); expect(goods('smith', 7, 3, level, bare)).toEqual(g); expect(new Set(g.map((p) => p.key)).size).toBe(g.length); expect(g.filter((p) => p.single).length).toBe(3); }
    const days = Array.from({ length: 6 }, (_, d) => goods('smith', 7, d, 3, bare).filter((p) => p.single).map((p) => titleOf(p.item)).join()); expect(new Set(days).size).toBeGreaterThan(3);
  });
  it('shows nothing that is worse than what he wears, and two or three things that are a step better', () => {
    for (let day = 0; day < 12; day++) for (const level of [1, 2, 5, 12, 20]) for (const worn of [[0, 0, 0, 0], [1, 1, 1, 0], [1, 1, 1, 1], [2, 1, 0, 1]] as const) {
      const gear = wears(level, ...worn), all = goods('smith', 7, day, level, gear); for (const { item } of all) expect(better(item, gear, level)).toBeGreaterThan(0); const fine = all.filter((p) => p.single); expect(fine.length).toBeGreaterThanOrEqual(2); expect(fine.length).toBeLessThanOrEqual(3);
      for (const { item } of fine) expect(item.grade).toBe(Math.min(2, gear.worn[slotOf(item)]!.grade + 1));
    }
  });
  it('asks what the street pays: a plain piece one or two camps, a fine one a few, the best an evening', () => {
    for (let level = 1; level <= 20; level++) { const foe = foePay('common', level, level).coins, foes = (grade: 0 | 1 | 2) => asks(thing(1, { grade, level })) / foe; expect(foes(0)).toBeLessThan(7); expect(foes(1)).toBeGreaterThan(8); expect(foes(1)).toBeLessThan(16); expect(foes(2)).toBeGreaterThan(70); expect(foes(2)).toBeLessThan(140); }
  });
  it('sells it for the coins, puts it on where he wears nothing, and it is his when the page opens again', () => {
    const { s, shop, p, gear, saves, notes } = open(), coat = shop.stock.find((o) => o.slot === 'coat' && o.quality === 0)!; expect(shop.buy(coat.id)).toBe(false);
    p.coins = coat.price + 1; expect(coat.better).toBe(1); expect(shop.buy(coat.id)).toBe(true); expect(p.coins).toBe(1); expect(gear.worn.coat?.base).toBeTruthy(); expect(gear.bag).toEqual([]); expect(saves()).toBeGreaterThan(0); expect(notes.some((n) => n.type === 'loot')).toBe(true);
    expect(shop.stock.find((o) => o.id === coat.id)!.better).toBe(0); const v = open(s); expect(v.gear.worn.coat).toBeUndefined();
  });
  it('keeps what he bought, and that the single one is gone', () => {
    const a = open(), one = a.shop.stock.find((o) => o.left === 1)!; a.p.coins = 9999; expect(a.shop.buy(one.id)).toBe(true); expect(a.shop.buy(one.id)).toBe(false); expect(a.shop.stock.find((o) => o.id === one.id)).toMatchObject({ left: 0, not: 'Sold out' });
    const again = smith({ id: 'smith', name: 'Smith' }, { visit: a.visit, haul: a.haul, mmo: new Mmo(), soon: () => {} }); expect(again.stock.some((o) => o.id === one.id)).toBe(false);
    a.visit.keep(); const b = open(a.s); expect(b.gear).toEqual(a.gear); expect(b.p.coins).toBe(9999 - one.price); expect(b.shop.buy(one.id)).toBe(false);
  });
  it('offers to put on what he just bought, and what he wore goes into the bag', () => {
    const { shop, p, gear } = open(); p.coins = 9999; const [cheap, fine] = [0, 1].map((q) => shop.stock.find((o) => o.slot === shop.stock.find((x) => x.left === 1)!.slot && (o.left === 1 ? 1 : 0) === q)!), now = (id: string) => shop.stock.find((o) => o.id === id)!;
    expect(cheap.wear).toBeUndefined(); expect(shop.buy(cheap.id)).toBe(true); expect(now(cheap.id).wear).toBeUndefined(); const was = gear.worn[cheap.slot!]!;
    expect(shop.buy(fine.id)).toBe(true); expect(gear.worn[fine.slot!]).toBe(was); expect(now(fine.id).wear!()).toBe(true); expect(gear.worn[fine.slot!]).toMatchObject({ grade: fine.quality }); expect(gear.bag).toEqual([was]); expect(now(fine.id).wear).toBeUndefined(); expect(now(fine.id).better).toBe(0);
  });
  it('sells nothing into a full bag, and takes no coins for it', () => {
    const { shop, p, gear } = open(); p.coins = 9999; gear.bag = Array.from({ length: ROOM }, (_, i) => thing(i + 1)); gear.next = 99; const o = shop.stock[0]; expect(o.not).toBe('Your bag is full'); expect(shop.buy(o.id)).toBe(false); expect(p.coins).toBe(9999); expect(gear.parts).toBe(0);
  });
  it('buys what he found, for less than he asks, and never a prize or what he wears', () => {
    const { shop, p, gear } = open(), i = thing(1, { grade: 1 }); gear.bag = [i, thing(2, { base: 'heat-guard', grade: 3, level: 6 })]; gear.worn.coat = thing(3); gear.next = 9;
    expect(shop.worth!(1)).toBe(price(i)); expect(price(i)).toBeLessThan(asks(i)); expect(shop.sell!(1)).toBe(true); expect(p.coins).toBe(price(i)); expect(shop.sell!(1)).toBe(false); expect(shop.sell!(2)).toBe(false); expect(shop.sell!(3)).toBe(false); expect(gear.bag.length).toBe(1);
  });
  it('brings an old thing up to him for scrap and coins, worn or in the bag, and not without them', () => {
    const { shop, visit, haul, p, gear } = open(); p.level = 4; const at4 = new Haul(visit, visit.quests.book.get('m3')!), s4 = smith({ id: 'smith', name: 'Smith' }, { visit, haul: at4, mmo: new Mmo(), soon: () => {} }); void haul; void shop;
    gear.worn.coat = thing(1, { level: 2 }); const c = rework(gear.worn.coat, 4)!; expect(s4.improve!.cost(1)).toMatchObject(c); expect(s4.improve!.do(1)).toBe(false); p.coins = c.coins; expect(s4.improve!.do(1)).toBe(false); expect(p.coins).toBe(c.coins);
    gear.parts = c.parts; expect(s4.improve!.do(1)).toBe(true); expect([gear.worn.coat.level, gear.parts, p.coins]).toEqual([4, 0, 0]); expect(s4.improve!.cost(1)).toBeNull();
  });
  it('buys scrap, as much as there is, and never pays more for a thing in pieces than whole', () => {
    const { shop, p, gear } = open(); gear.parts = 5; expect(shop.scrap!.sell(1)).toBe(true); expect([gear.parts, p.coins]).toEqual([4, PART]); expect(shop.scrap!.sell(99)).toBe(true); expect([gear.parts, p.coins]).toEqual([0, 5 * PART]);
    for (const n of [1, 0, -3, NaN]) expect(shop.scrap!.sell(n)).toBe(false); expect([gear.parts, p.coins]).toEqual([0, 5 * PART]);
    for (const grade of [0, 1, 2, 3] as const) for (const level of [1, 5, 20]) expect(salvageYield(thing(1, { grade, level })) * PART).toBeLessThan(price(thing(1, { grade, level })));
  });
  it('is a trader too, who buys and sells the same way and mends nothing', () => {
    const { visit, haul, p } = open(), t = smith({ id: 'trader', name: 'Trader' }, { visit, haul, mmo: new Mmo(), soon: () => {} }, { mends: false, turns: 4 }); expect(t.improve).toBeUndefined(); expect(t.scrap).toBeTruthy(); p.coins = 9999; expect(t.buy(t.stock[0].id)).toBe(true); expect(Object.keys(visit.gear.worn).length).toBe(1);
  });
  it('lays out other goods four times a day where he trades by the clock, and names the hour of the next', () => {
    const at = (hour: number) => turn({ day: () => 3, hour: () => hour }, 4); expect([0, 5.9, 6, 13, 23.9].map((h) => at(h).day)).toEqual([3, 3, 3.25, 3.5, 3.75]); expect([0, 6, 13, 23.9].map((h) => at(h).next)).toEqual([6, 12, 18, 0]);
    const lies = [0, 6, 12, 18].map((h) => goods('trader', 7, at(h).day, 3, wears(3)).map((p) => titleOf(p.item)).join()); expect(new Set(lies).size).toBeGreaterThan(2);
    const { visit, haul, p } = open(), who = { visit, haul, mmo: new Mmo(), soon: () => {} }, shop = () => smith({ id: 'trader', name: 'Trader' }, who, { turns: 4 }), one = shop().stock.find((o) => o.left === 1)!; p.coins = 9999; expect(shop().buy(one.id)).toBe(true); expect(shop().stock.some((o) => o.id === one.id)).toBe(false);
  });
  it('is found in a place by its spots: he stands on one and the keeper on the other, and nobody there means no shop', () => {
    const at = { x: 1, y: 0, z: 2 }, zone = (spots: object): Zone => ({ ground: { spots }, game: { marks: {} } }) as unknown as Zone; expect(counter(zone({}), 'tea')).toBe(null);
    expect(counter(zone({ tea: { at, facing: Math.PI / 2 } }), 'tea')).toBe(null); expect(counter(zone({ tea: { at, facing: 0 }, 'tea-keeper': { at: { x: 1, y: 0, z: 4 }, facing: Math.PI } }), 'tea')).toMatchObject({ at, by: { x: 1, z: 4 }, stand: null }); expect(counter(zone({ tea: { at, facing: 0 }, 'tea-keeper': { at, facing: 0 }, 'tea-lens': { at: { x: 5, y: 0, z: 0 }, facing: 0 } }), 'tea')!.lens).toEqual({ x: 5, y: 0, z: 0 });
  });
  it('is a mender too: nothing to wear on his counter, only scrap, and he improves what one has', () => {
    const { visit, haul, p, gear } = open(), m = smith({ id: 'bench', name: 'Mender' }, { visit, haul, mmo: new Mmo(), soon: () => {} }, { gear: false }), [scrap] = m.stock; expect(m.stock.length).toBe(1); p.coins = scrap.price; expect(m.buy(scrap.id)).toBe(true); expect([p.coins, gear.parts]).toEqual([0, 1]); expect(m.buy(scrap.id)).toBe(false);
    expect(scrap.price).toBeGreaterThan(m.scrap!.each); expect(m.improve).toBeTruthy(); expect(open().shop.buy(scrap.id)).toBe(false);
  });
  it('cannot be milked: improving a thing only to sell it loses coins', () => { for (let l = 1; l < 20; l++) for (const grade of [0, 1, 2, 3] as const) { const i = thing(1, { grade, level: l }), c = rework(i, 20)!; expect(price({ ...i, level: 20 }) - price(i)).toBeLessThan(c.coins); } });
});
