import { expect, it } from 'vitest';
import { chapterStock, type ChapterSeller } from '../../src/chapter/economy';
import { districtShop, districtShops, VENDORS } from '../../src/chapter/vendors';
import { STALLS, onStall } from '../../src/places/stack/counters';
import { G_WORLD } from '../../src/core/physics';
import { asks, stow } from '../../src/game/items';
import { read, write } from '../../src/game/save';
import { freshSave, type GameSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { walk } from './walk';

const shops = ['pang', 'ho', 'fei', 'fong', 'chow'] as const satisfies readonly ChapterSeller[];

function reopened(save: GameSave): GameSave {
  const got = read(write(save));
  if (!got || got === 'newer') throw Error('The counter state must survive an ordinary save');
  return got.save;
}

it('puts a usable counter in each open district and uses the same places as the map', async () => {
  const initial = await walk('Closed districts');
  expect(districtShops(initial.game).map((s) => s.id)).toEqual(['seven', 'smith']);
  const save = freshSave();
  save.quests.done = initial.game.log.quests.filter((q) => q.main).map((q) => q.id);
  save.quests.flags = ['bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open'];
  save.progress.level = 6;
  save.progress.coins = 1800;
  const s = await walk('Open counters', save), g = s.game;
  const sold = new Set<string>();
  for (const seller of shops) {
    const mark = districtShop(g, seller);
    expect(mark, seller).toBeTruthy();
    const at = mark!.at, floor = s.nav.nearest(at, .75);
    expect(floor, seller).toBeTruthy();
    s.hero.teleport({ ...floor!, y: floor!.y + M.bodySkin });
    s.tick(25);
    expect(g.prompt?.text, seller).toContain(mark!.name);
    s.hand.tap('interact'); s.tick();
    expect(g.shop?.who).toBe(seller);
    expect(g.saying?.id).toBe(VENDORS[seller].greeting);
    expect(g.shop?.work).toEqual(VENDORS[seller].work);
    const stock = g.shop!.stock!;
    expect(stock.length).toBeGreaterThanOrEqual(2);
    sold.add(stock.map((i) => i.base).join('/'));
    const price = asks(stock[0]), previous = g.progress.save.coins;
    expect(g.take(stock[0].id)).toBe(true);
    expect(g.progress.save.coins).toBe(previous - price);
    g.leave(); s.tick(20);
  }
  expect(sold.size).toBe(shops.length);
  expect(g.save.gear.bag).toHaveLength(shops.length);
});

it('keeps a recurring listing sold until local game time has elapsed and allows buying it again', async () => {
  const initial = await walk('Railway surplus');
  const save = freshSave();
  save.quests.done = initial.game.log.quests.filter((q) => q.main).map((q) => q.id);
  save.quests.flags = ['bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open'];
  save.progress.coins = 500;
  const { game: g } = await walk('Surplus purchase', save);
  g.visit('pang');
  const id = g.shop!.stock![0].id;
  expect(g.take(id)).toBe(true);
  expect(g.take(id)).toBe(false);
  const saved = reopened(g.kept()), due = saved.gear.restock[id];
  expect(due - saved.seconds).toBeCloseTo(160);
  const b = await walk('Return before the next shipment', saved), back = b.game;
  back.visit('pang');
  expect(back.shop!.stock!.map((i) => i.id)).not.toContain(id);
  back.leave();
  expect(chapterStock(saved.gear, 2, [], 'pang', due - .01).some((i) => i.id === id)).toBe(false);
  expect(chapterStock(saved.gear, 2, [], 'pang', due).some((i) => i.id === id)).toBe(true);
  saved.seconds = due + .01;
  const c = (await walk('Return after the next shipment', reopened(saved))).game;
  c.visit('pang');
  expect(c.take(id)).toBe(true);
  expect(c.save.gear.bag).toHaveLength(2);
  expect(c.save.gear.bag[0].id).not.toBe(c.save.gear.bag[1].id);

  c.leave();
  stow(c.save.gear, { id: c.save.gear.next++, base: 'roof-boots', grade: 0, level: 1 });
  expect(c.wear(c.save.gear.bag[0].id)).toBe(true);
  c.save.gear.parts = 20;
  c.fight.fighter.grow(4, 0); c.save.progress.level = 4;
  c.visit('pang');
  expect(c.rework('boots')).toBe(false);
  c.leave(); c.visit('fei');
  expect(c.rework('boots')).toBe(true);
});

it('anchors each apprentice on the floor and keeps the display solid between them and the queue', async () => {
  const s = await walk('Service aisle');
  for (const stall of STALLS) {
    const { x,y,z } = onStall(stall,-.54,-stall.apron);
    const ground = s.phys.cast(x,y+.41,z,0,-1,0,.84,G_WORLD);
    expect(ground?.t,stall.id).toBeCloseTo(.41,2);
    const cart = onStall(stall);
    expect(s.phys.cast(cart.x,y+1.9,cart.z,0,-1,0,1.1,G_WORLD)?.t,stall.id).toBeCloseTo(.93,2);
    const service = onStall(stall,-stall.shift,stall.reach);
    expect(s.phys.cast(service.x,y+1.9,service.z,0,-1,0,2.1,G_WORLD)?.t,stall.id).toBeCloseTo(1.9,2);
  }
});
