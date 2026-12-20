import { expect, it } from 'vitest';
import { chapterStock, type ChapterSeller } from '../../src/chapter/economy';
import { districtShop, districtShops, VENDORS } from '../../src/chapter/vendors';
import { STALLS, onStall } from '../../src/places/stack/counters';
import { G_WORLD } from '../../src/core/physics';
import { asks, PART, price, ROOM, stow, type Item } from '../../src/game/items';
import { read, write } from '../../src/game/save';
import { freshSave, type GameSave } from '../../src/game/state';
import { M } from '../../src/metrics';
import { walk } from './walk';
import { cannotTrade, offers } from '../../src/game/trading';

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

it('restores the same sold gear or partial parts once, at this counter only', async()=>{
  const {game:g}=await walk('Workshop returns');
  g.visit('smith');
  const {gear}=g.save, p=g.progress.save, start=p.coins;
  gear.parts=10;
  for (const n of [0,-3,10.2,NaN,11]) expect(g.sell('parts',n)).toBe(false);
  expect(g.sell('parts',4)).toBe(true);
  const batch=g.shop!.sales[0];
  expect([gear.parts,p.coins]).toEqual([6,start+4*PART]);
  expect(g.buyBack({...batch})).toBe(false);
  expect(g.buyBack(batch)).toBe(true);
  expect(g.buyBack(batch)).toBe(false);
  expect([gear.parts,p.coins]).toEqual([10,start]);
  const i:Item={id:gear.next++,base:'post-coat',grade:2,level:1};
  const unique:Item={id:gear.next++,base:'light-boots',grade:2,level:4};
  stow(gear,i);stow(gear,unique);
  expect(g.sell(unique.id)).toBe(false);
  expect(g.sell(i.id)).toBe(true);
  const coat=g.shop!.sales[0];
  expect(p.coins).toBe(start+price(i));
  expect(reopened(g.kept()).gear.bag).not.toContainEqual(i);
  p.coins=0;
  expect(g.buyBack(coat)).toBe(false);
  p.coins=start+price(i);
  while(gear.bag.length<ROOM) stow(gear,{...i,id:gear.next++});
  expect(g.buyBack(coat)).toBe(false);
  expect(p.coins).toBe(start+price(i));
  gear.bag.pop();
  expect(g.buyBack(coat)).toBe(true);
  expect(p.coins).toBe(start);
  expect(gear.bag.filter(x=>x===i)).toHaveLength(1);
  expect(reopened(g.kept()).gear.bag).toContainEqual(i);
  expect(g.sell(i.id)).toBe(true);
  const left=g.shop!.sales[0];
  g.leave();
  g.visit('smith');
  expect(g.buyBack(left)).toBe(false);
  expect(g.shop!.sales).toEqual([]);
});

it('quotes the actual wallet, protects unique pieces and keeps refits distinct from new stock',async()=>{
  const {game:g}=await walk('A shop ticket');
  const p=g.progress.save, {gear}=g.save;
  p.coins=0;
  p.buns=0;
  g.visit('seven');
  const bun=offers(g,'buy').find(o=>o.pic==='bun')!;
  expect(cannotTrade(bun,1,g)).toContain('Need');
  expect(bun.apply(2)).toBe(false);
  expect(p.buns).toBe(0);
  p.coins=bun.coins*2;
  expect(cannotTrade(bun,2,g)).toBeUndefined();
  expect(cannotTrade(bun,3,g)).toBeTruthy();
  expect(bun.apply(2)).toBe(true);
  expect([p.coins,p.buns]).toEqual([0,2]);
  g.leave();
  p.level=5;
  p.coins=190;
  stow(gear,{id:gear.next++,base:'conductor-coat',level:2,grade:2});
  g.visit('smith');
  const unique=offers(g,'sell')[0];
  expect(cannotTrade(unique,1,g)).toContain('Unique');
  expect(unique.apply(1)).toBe(false);
  g.wear(gear.bag[0].id);
  const coat=offers(g,'buy').find(o=>o.action==='Refit')!;
  expect(cannotTrade(coat,1,g)).toContain('parts');
  gear.parts=coat.parts!;
  const coins=p.coins;
  expect(coat.apply(1)).toBe(true);
  expect(gear.worn.coat?.level).toBe(5);
  expect(gear.bag).toEqual([]);
  expect([gear.parts,p.coins]).toEqual([0,coins-coat.coins]);
  expect(offers(g,'buy').some(o=>o.action==='Refit')).toBe(false);
});
