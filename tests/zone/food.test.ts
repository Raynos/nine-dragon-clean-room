import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { DISHES, priceOf } from '../../src/life/meal';
import { foePay } from '../../src/zone/pay';
import { atEnd, eyeOf } from '../../src/zone/open/food';
import { GROUND } from '../../src/one/m3/ground';
import type { Shelf } from '../../src/zone/saves';
import { buffs, gives, lucky, mealOf, stall } from '../../src/zone/shops/food';
import { City, Visit } from '../../src/zone/visit';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
/** what somebody gives him because of a story, and nobody sells: it costs nothing */
const GIFTS = ['bik-has-broth'], ALL = Object.keys(DISHES).filter((id) => !GIFTS.includes(id));
function open(s = shelf()) { const visit = new Visit(new City(s), s), ate: string[] = [], opens = () => stall({ id: 'cook', name: 'Food stall' }, ALL, visit, (id) => ate.push(id)); return { s, visit, ate, opens, p: visit.earner.person, meal: mealOf(visit) }; }

describe('the food stall', () => {
  it('serves at its uphill end too, where he stands who comes down along the wall', () => {
    const { at } = GROUND.spots!['cook-end']!, by = { x: -5.3, y: at.y, z: 33.3 }, [c] = atEnd({ id: 'cook', at: by, reach: 2.9, by, stand: null, end: at }); expect(Math.hypot(at.x + 4.1, at.z - 28.3)).toBeLessThan(0.1); expect(c!.at).toBe(at); expect(Math.hypot(c!.by.x - at.x, c!.by.z - at.z)).toBeCloseTo(1.2); expect(c!.by.z).toBeGreaterThan(at.z);
    expect(Math.hypot(at.x - by.x, at.z - by.z), 'the front does not reach so far').toBeGreaterThan(2.9 + 1.3); expect(atEnd({ id: 'cook', at: by, reach: 2.9, by, stand: null })).toEqual([]);
  });
  it('says of every dish what it gives, and asks no more than a few foes pay', () => {
    const { opens, p } = open();
    for (const level of [1, 5, 12, 20]) { p.level = level; const foe = foePay('common', level, level).coins; for (const o of opens().stock) { expect(o.does).toMatch(/^\+\d+% \w+.* for \d+ min$/); expect(o.price).toBeGreaterThan(0); expect(o.price / foe).toBeLessThan(4); } }
    for (const id of GIFTS) for (const level of [1, 20]) expect(priceOf(id, level), id).toBe(0);
    expect(gives(DISHES['roast-goose-rice'])).toBe('+12% health, +3% damage');
  });
  it('sells one dish at a time, for its price, and not without the coins', () => {
    const { opens, p, ate, meal } = open(), shop = opens(), o = shop.stock.find((x) => x.id === 'beef-noodles')!; p.coins = o.price - 1; expect(shop.buy(o.id)).toBe(false); expect([ate, meal.dish]).toEqual([[], null]);
    p.coins = o.price * 2; expect(shop.buy('nothing')).toBe(false); expect(shop.buy(o.id)).toBe(true); expect([p.coins, ate, meal.dish]).toEqual([o.price, ['beef-noodles'], 'beef-noodles']);
    expect(shop.buy(o.id)).toBe(false); expect(p.coins).toBe(o.price); expect(opens().stock[0].about).toContain('Beef noodles');
  });
  it('shows it on the screen until it is over, and it is still there when the page opens again', () => {
    const a = open(); a.p.coins = 99; a.p.played = 100; a.opens().buy('beef-noodles'); const long = DISHES['beef-noodles'].minutes * 60;
    expect(buffs(a.meal, 100)).toMatchObject([{ left: long, of: long }]); expect(buffs(a.meal, 100 + long)).toEqual([]); a.visit.keep();
    const b = open(a.s); expect(buffs(b.meal, b.p.played)).toMatchObject([{ left: long }]); expect(buffs(open().meal, 0)).toEqual([]);
  });
  it('gives more finds only to him who ate for luck, and about as often as it says', () => {
    const { opens, p, visit } = open(), dish = ALL.find((id) => DISHES[id].gives.found)!, rng = new Rng('luck'), tries = (): number => { let n = 0; for (let i = 0; i < 4000; i++) if (lucky(rng, visit, 3, 3)) n++; return n / 4000; };
    expect(tries()).toBe(0); p.coins = 99; opens().buy(dish); const often = tries(), says = DISHES[dish].gives.found!; expect(often).toBeGreaterThan(says * 0.7); expect(often).toBeLessThan(says * 1.3);
  });
  it('is looked at from the first side with a free view, and never through a wall', () => {
    // a wall along x = 3
    const cast = (f: { x: number }, d: { x: number }, max: number): number | null => { const t = (3 - f.x) / d.x; return Number.isFinite(t) && t > 0 && t < max ? t : null; }, him = { x: 0, y: 1.3, z: 0 }, at = (x: number, z = 0) => ({ x, y: 1.6, z });
    expect(eyeOf(cast, [at(-2), at(2)], him)).toEqual({ n: 0, free: true }); expect(eyeOf(cast, [at(4), at(2)], him).n).toBe(1); // behind it: no
    expect(eyeOf(cast, [at(2.6, -2), at(-2)], { ...him, x: 2.4 })).toEqual({ n: 1, free: true }); // along it, a hand away
    expect(eyeOf(cast, [at(2.6, -2)], { ...him, x: 2.4 })).toEqual({ n: 0, free: false }); // and nothing better
  });
});
