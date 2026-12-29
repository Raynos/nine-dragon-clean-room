import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { Mmo } from '../../src/mmo/state';
import { DAY } from '../../src/zone/clock';
import type { Offer, Zone } from '../../src/zone/open';
import handovers from '../../src/zone/open/handovers';
import { byStreet, delivery, stops, type Piece } from '../../src/zone/public/shifts';
import { mealOf } from '../../src/zone/shops/food';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

type Stop = keyof typeof stops;
const sources: Record<Stop,string> = {
  dragon:'tale/dragon-gate/head', till:'tale/night-market/sleeve', meter:'tale/the-well/window',
  dyer:'tale/hum-street/fan', ward:'tale/four-towers/minute', seam:'tale/engine-row/gaps', kite:'tale/engine-row/gaps',
};
const branches: [Stop,Piece][] = [
  ['dragon','eaves'],['till','credit'],['till','seconds'],['meter','shared'],['meter','loop'],
  ['dyer','bench'],['dyer','private'],['ward','table'],['ward','pad'],['seam','edge'],['kite','pair'],
];
function from(site: Stop, choice: string, hour = 12) {
  const box = new SaveShelf(), v = box.visit(), life = streetLife(v), key = sources[site];
  v.city.tick(v.city.clock.until(hour));
  life.start(key, { occurrence: 1, step: 'finish' });
  life.finish(key, 1, { result: 'won', choice }); v.keep();
  return box;
}
async function enter(box: SaveShelf, site: Stop) {
  const {at} = stops[site], visit = box.visit(), scene = new THREE.Scene(), mmo = new Mmo();
  const pos = {...at}, sounds: string[] = [], game = { scene, hero: { pos }, sound(id: string) { sounds.push(id); } };
  let offered: readonly Offer[] = [], saves = 0;
  const o = { place:'city', calm:true, busy:true, step:51, played:false, game, mmo, visit,
    near(p: typeof pos,r: number) { return Math.hypot(p.x-pos.x,p.y-pos.y,p.z-pos.z)<=r; },
    ground:{id:'city'}, soon() { visit.keep(); saves++; }, offers(list: readonly Offer[]) { offered = list; } };
  const part = await handovers.begin(o as unknown as Zone);
  if (!part) throw new Error('A receiving district needs the public part');
  const tick = (dt = .53) => { part.tick?.(dt); scene.updateMatrixWorld(); };
  tick();
  const pose = () => scene.children.flatMap(g => g.children.map(h => h.matrixWorld.elements.join(','))).join('/');
  return { o, visit, scene, pos, sounds, mmo, part, tick, pose, saves: () => saves, offers: () => offered, hand: () => offered[0]! };
}

for (const [site,piece] of branches) test(piece + ' arrives, moves, leaves a single receipt and releases the scene', async () => {
  const box = from(site,piece), a = await enter(box,site);
  const d = delivery(a.visit,site)!;
  expect(d).toMatchObject({piece, seen:false});
  expect(a.scene.children.map(g=>g.name)).toEqual(['return/'+piece]);
  const bounds = new THREE.Box3().setFromObject(a.scene);
  const size = bounds.getSize(new THREE.Vector3());
  expect(size.x*size.y*size.z).toBeGreaterThan(.005);
  expect(size.length()).toBeLessThan(5);
  const at = stops[site].at;
  expect(bounds.distanceToPoint(new THREE.Vector3(at.x,at.y+1.1,at.z))).toBeLessThan(1.6);
  const before = a.pose();
  if (piece === 'eaves') {
    expect(a.offers()).toHaveLength(0); // Fruit seller owns the existing offer.
    a.tick(); expect(a.pose()).not.toBe(before);
  } else {
    const p = a.hand();
    expect(p).toMatchObject({ at, waits:3, id:d.key });
    a.tick(); expect(a.hand()).toBe(p);
    a.pos.x += 3; p.press(); a.pos.x = at.x;
    a.o.calm = false; p.press(); a.o.calm = true;
    a.o.step = .2; p.press(); a.o.step = 51;
    a.o.played = true; p.press(); a.o.played = false;
    expect(a.sounds).toEqual([]); expect(a.saves()).toBe(0);
    const purse = a.visit.earner.person, {coins,xp} = purse;
    const old = a.pose();
    p.press(); a.tick(.41); expect(a.pose()).not.toBe(old);
    p.press(); expect(a.sounds).toHaveLength(2);
    expect(a.saves()).toBe(1); expect(purse).toMatchObject({coins,xp});
    const saved = streetLife(box.copy().visit());
    expect(saved.read(d.key)).toMatchObject({result:'won', choice:piece, paid:[], occurrence:1, where:stops[site].district});
    expect(saved.read(sources[site])).toMatchObject({result:'won',choice:piece,paid:[]});
    if (site === 'dyer') {
      const route = saved.read('guide/hum-street/quiet');
      if (piece === 'private') expect(route).toMatchObject({step:'show',occurrence:1,paid:[]});
      else expect(route).toBeUndefined();
    }
    const b = await enter(box.copy(),site);
    expect(delivery(b.visit,site)).toMatchObject({piece,seen:true});
    b.hand().press(); expect(b.saves()).toBe(0); b.part.end?.();
  }
  const p = a.hand(); a.part.end?.();
  expect(a.scene.children).toHaveLength(0); expect(a.offers()).toEqual([]);
  p?.press(); expect(a.sounds.length).toBe(piece==='eaves' ? 0 : 2);
});

test('both sides of the Dragon Gate choice cannot have copies, and either engine choice travels one way only', () => {
  expect(delivery(from('dragon','hall').visit(),'dragon')).toBeUndefined();
  expect(delivery(from('seam','edge').visit(),'kite')).toBeUndefined();
  expect(delivery(from('kite','pair').visit(),'seam')).toBeUndefined();
});
test('an old unplayed district and unfinished, unrelated or lost choices leave the hands free', async () => {
  expect(byStreet('dragon-gate')).toEqual([]);
  for (const box of [new SaveShelf('after-mission-6'),from('meter','strange')]) {
    const a = await enter(box,'meter');
    expect(a.offers()).toEqual([]); expect(a.scene.children).toHaveLength(0);
    a.part.end?.();
  }
  const a = await enter(new SaveShelf(),'meter'), life = streetLife(a.visit);
  life.start(sources.meter,{occurrence:1,step:'test'}); a.tick();
  expect(a.offers()).toHaveLength(0);
  life.finish(sources.meter,1,{result:'lost', choice:'loop'}); a.tick();
  expect(a.offers()).toHaveLength(0);
  life.start(sources.meter,{occurrence:2,step:'pull'}); life.finish(sources.meter,2,{result:'won',choice:'shared'}); a.tick();
  expect(a.hand().word).toContain('bell');
  const held = a.hand();
  life.start(sources.meter,{occurrence:3,step:'pull'}); held.press();
  expect(a.sounds).toEqual([]);
  a.tick(); expect(a.offers()).toHaveLength(0); expect(a.scene.children).toHaveLength(0);
  a.part.end?.();
});
for (const stale of ['close','shift','leave','stairs','story','fight','other']) test('a stale night hatch cannot take coins after '+stale, async () => {
  const box = from('ward','table',23), a = await enter(box,'ward');
  const purse = a.visit.earner.person, meal = {...mealOf(a.visit)};
  purse.coins = 200;
  a.hand().press();
  const shop = a.mmo.shop!, saves = a.saves();
  if (stale === 'leave') a.part.end?.();
  if (stale === 'shift') a.visit.city.tick(a.visit.city.clock.until(2.01));
  if (stale === 'stairs') a.pos.x += 3;
  if (stale === 'story') a.o.step = .3;
  if (stale === 'fight') a.o.calm = false;
  if (stale === 'close') a.mmo.shop = null;
  const other = {...shop, id:'tea'};
  if (stale === 'other') a.mmo.shop = other;
  expect(shop.buy('wonton-soup')).toBe(false);
  expect(purse.coins).toBe(200);
  expect(mealOf(a.visit)).toEqual(meal);
  expect(a.saves()).toBe(saves);
  a.tick();
  expect(a.mmo.shop).toBe(stale === 'other' ? other : null);
  if (stale !== 'leave') a.part.end?.();
});

test('the next shift at the same hour needs a new menu', async () => {
  const box = from('ward','table',22), a = await enter(box,'ward');
  const purse = a.visit.earner.person;
  purse.coins = 200; a.hand().press();
  const old = a.mmo.shop!;
  a.visit.city.tick(DAY);
  expect(old.buy('rice-porridge')).toBe(false);
  expect(a.mmo.shop).toBeNull();
  expect(purse.coins).toBe(200);
  a.hand().press();
  const fresh = a.mmo.shop!;
  expect(old.buy('wonton-soup')).toBe(false);
  expect(a.mmo.shop).toBe(fresh);
  expect(fresh.buy('rice-porridge')).toBe(true);
  expect(mealOf(box.copy().visit()).dish).toBe('rice-porridge');
  a.part.end?.();
});

test('White Wards waits for the late hatch, takes coins once, saves the real meal and stops at two', async () => {
  const box = from('ward','table'), a = await enter(box,'ward');
  a.visit.earner.person.coins = 200;
  const ticket = a.hand(); ticket.press(); expect(a.mmo.shop).toBeNull();
  a.visit.city.tick(a.visit.city.clock.until(19)); a.tick();
  expect(a.hand().word).toContain('late soup'); ticket.press(); expect(a.mmo.shop).toBeNull();
  a.hand().press();
  const shop = a.mmo.shop!;
  expect(shop.buy('wonton-soup')).toBe(true); expect(shop.buy('wonton-soup')).toBe(false);
  expect(a.mmo.shop).toBeNull(); expect(mealOf(box.copy().visit()).dish).toBe('wonton-soup');
  expect(box.visit().earner.person.coins).toBeLessThan(200);
  a.part.end?.();
  const b = await enter(box.copy(),'ward'), late = b.hand();
  b.visit.city.tick(b.visit.city.clock.until(2.01)); late.press(); expect(b.mmo.shop).toBeNull();
  b.tick(); expect(b.hand().word).toContain('ticket'); b.part.end?.();
});

for (const site of ['meter','dyer'] as const) test(site + ' takes precautions only during a real local cut and keeps its old fittings', async () => {
  const choice = site === 'meter' ? 'loop' : 'bench', piece = site === 'meter' ? 'winder' : 'tickets';
  const box = from(site,choice,20), a = await enter(box,site), life = streetLife(a.visit);
  const normal = a.hand(), parts = a.scene.children[0]!.children.length;
  life.start('event/blackout',{step:'warning',occurrence:1,due:360}); normal.press(); expect(a.sounds).toEqual([]);
  a.tick(); expect(a.scene.children[0]!.children.length).toBe(parts+1);
  expect(delivery(a.visit,site)).toMatchObject({piece,beside:choice});
  const away = a.hand(); away.press(); expect(a.sounds.length).toBe(1);
  expect(life.read('event/blackout')).toMatchObject({step:'warning',due:360,paid:[]});
  expect(life.read('event/blackout')?.result).toBeUndefined();
  a.visit.holdHour(20); a.tick();
  expect(a.hand().word).toBe(normal.word); expect(delivery(a.visit,site)?.seen).toBe(false);
  a.visit.holdHour(null); a.tick(); expect(a.hand().word).toBe(away.word);
  a.part.end?.();
  const b = await enter(box.copy(),site); expect(delivery(b.visit,site)?.seen).toBe(true);
  streetLife(b.visit).finish('event/blackout',1,{result:'won'});
  b.hand().press(); expect(b.sounds).toEqual([]);
  b.tick(); expect(b.hand().word).toBe(normal.word);
  b.part.end?.();
});
