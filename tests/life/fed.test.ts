// What he ate, in a real fight: more health, breath sooner back, harder blows, and nothing once it wears off.
import { expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { newGear } from '../../src/game/items';
import { feed, leaves } from '../../src/life/fed';
import { DISHES, MOST } from '../../src/life/meal';
import mealPart, { type Meal } from '../../src/zone/parts/meal';
import { ring } from '../combat/ring';

const ate = (dish: string | null, until = 600): Meal => ({ ...mealPart.fresh(), dish, until });
/** one cut on one man who stands there, and what it took; and how much breath comes back in a second */
async function fight(meal: Meal, level = 1) {
  const r = await ring({ level }), p = r.hero.pos, f = r.fight.spawn('cleaver_boy', level, { x: p.x, y: p.y, z: p.z - 2.2 });
  f.wake = () => {};
  feed(r.fighter, meal, 0);
  const had = f.hp;
  r.hand.tap('attack'); r.run(0.5);
  const cut = had - f.hp;
  r.run(1.5);
  r.hero.stamina = 10; r.run(0.5);
  return { cut, health: r.fighter.maxHp, breath: r.hero.stamina - 10, r };
}
const most = Object.entries(DISHES);

it('snake soup: a tenth more health, and a blow that takes a twentieth more', async () => {
  const plain = await fight(ate(null), 12), fed = await fight(ate('snake-soup'), 12);
  expect(plain.cut).toBeGreaterThan(20);
  expect(fed.health / plain.health).toBeCloseTo(1.1, 2);
  // (blows are whole numbers: at level 1 a light cut takes 11, and a twentieth more is still 11)
  expect(Math.abs(fed.cut - plain.cut * 1.05)).toBeLessThanOrEqual(1); expect(fed.cut).toBeGreaterThan(plain.cut);
});
it('herbal tea: breath comes back an eighth sooner', async () => {
  const plain = await fight(ate(null)), fed = await fight(ate('herbal-tea'));
  expect(plain.breath).toBeGreaterThan(5); expect(fed.breath / plain.breath).toBeCloseTo(1.12, 1);
});
it('it wears off in the middle of a fight, and his share of health stays what it was', async () => {
  const { r, health } = await fight(ate('beef-noodles')), meal = ate('beef-noodles');
  r.fighter.hp = health / 2;
  feed(r.fighter, meal, 599); expect(r.fighter.maxHp).toBe(health);
  feed(r.fighter, meal, 600);
  expect(r.fighter.maxHp).toBeLessThan(health); expect(r.fighter.hp / r.fighter.maxHp).toBeCloseTo(0.5, 2);
  expect(r.fighter.fed).toEqual({ health: 0, breath: 0, hits: 0 });
});
it('an egg tart: about one thing more in twenty foes', () => {
  const found = (dish: string | null): number => { const rng = new Rng(5), gear = newGear(); let n = 0; for (let i = 0; i < 20000; i++) if (leaves(rng, gear, { level: 3, rank: 'common' }, 3, ate(dish), 0).item) n++; return n / 20000; };
  const more = found('egg-tart') - found(null);
  expect(more).toBeGreaterThan(0.03); expect(more).toBeLessThan(0.06);
});
it('no dish gives more than the most', () => { for (const [id, d] of most) for (const [k, v] of Object.entries(d.gives)) expect(v, id).toBeLessThanOrEqual(MOST[k as keyof typeof MOST]); });
