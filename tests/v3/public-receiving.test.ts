import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { Mmo } from '../../src/mmo/state';
import type { Offer, Zone } from '../../src/zone/open';
import { report } from '../../src/zone/public/away';
import { landing, receiving } from '../../src/zone/public/receiving';
import { causes, eventKey, incidents, type PublicCause } from '../../src/zone/public/sites';
import { mealOf } from '../../src/zone/shops/food';
import { streetLife, type StreetResult } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function arrive(id: PublicCause, result: StreetResult) {
  const box = new SaveShelf(), v = box.visit(), key = eventKey(id), life = streetLife(v);
  life.start(key, { step: result === 'left' ? 'warning' : 'joined', occurrence: 1, progress: result === 'lost' ? 2 : 0 });
  life.finish(key, 1, { result }); report(v, id, result); v.keep();
  return box;
}
async function where(box: SaveShelf, district: string) {
  const visit = box.visit(), scene = new THREE.Scene(), mmo = new Mmo(), pos = { x: 10, y: 1, z: 1 };
  const mark = { at: { x: 1, y: 50, z: 3 }, facing: 0 };
  const game = { scene, extras: new Set(), light: {}, camera: new THREE.PerspectiveCamera(50, 1), hero: { pos }, marks: new Proxy({}, { get: () => mark }), sound() {} };
  let offered: Offer[] = [], saves = 0;
  const o = {inside:true, near:()=>true,  busy:true, calm:true, step:415, game, mmo, visit, ground: { id: district }, soon() { visit.keep(); saves++; }, offers(list: Offer[]) { offered = list; } };
  const place = await receiving(o as unknown as Zone, landing(district)!);
  place.tick?.(.5);
  const first = offered[0]!;
  return { visit, scene, mmo, place, first, o, pos, hands: () => offered, saves: () => saves,
    speak() { Object.assign(pos, first.at); first.press(); } };
}

for (const id of causes) test(incidents[id].name + ' reaches a real second street with a different object after each result', async () => {
  const words = new Set<string>();
  for (const how of ['won', 'lost', 'left'] as const) {
    const box = arrive(id, how), district = incidents[id].receives;
    expect(landing(district)).toBe(id);
    const a = await where(box, district);
    expect(a.first?.word).toBeTruthy(); words.add(a.first.word);
    a.first.press(); expect(streetLife(a.visit).read('witness/' + id)).toBeUndefined();
    a.speak(); a.speak();
    expect(streetLife(box.visit()).read('witness/' + id)).toMatchObject({ occurrence: 1, result: how, paid: [] });
    expect(streetLife(box.visit()).read(eventKey(id))?.result).toBe(how);
    expect(a.scene.children.flatMap(g => g.children).length).toBeGreaterThan(0);
    a.place.end?.(); expect(a.scene.children).toHaveLength(0);
  }
  expect(words.size).toBe(3);
});

test('the six boats stay under the lower planks and the third crew sells a real meal', async () => {
  const box = arrive('last-boat-up', 'won'), a = await where(box, 'coffin-row');
  expect(a.scene.children.flatMap(g => g.children).filter(g => g.name.startsWith('boat/'))).toHaveLength(6);
  a.visit.earner.person.coins = 150; a.speak();
  const shop = a.mmo.shop!;
  expect(shop.stock.some(s => s.id === 'beef-noodles')).toBe(true);
  expect(shop.buy('beef-noodles')).toBe(true); expect(shop.buy('beef-noodles')).toBe(false);
  expect(mealOf(box.visit()).dish).toBe('beef-noodles');
  expect(box.visit().earner.person.coins).toBeLessThan(150);
  expect(a.mmo.shop).toBeNull(); a.place.end?.();
});

test('the porter recognises the bed knot at Rope Street as well as Porters’ Row', async () => {
  const r = await where(arrive('on-the-cart', 'won'), 'rope-street');
  expect(r.first.word).toContain('knot'); r.place.end?.();
});

for (const change of ['close','walk','fight','story','leave','replace','new crew']) test('the third boat refuses an old menu after '+change, async () => {
  const box = arrive('last-boat-up','won'), a = await where(box,'coffin-row'), purse = a.visit.earner.person;
  purse.coins = 150;
  a.speak();
  const old = a.mmo.shop!, other = {...old,id:'tea'}, saves = a.saves(), meal = {...mealOf(a.visit)};
  if (change==='close') a.mmo.shop = null;
  if (change==='walk') a.pos.y += 3;
  if (change==='fight') a.o.calm = false;
  if (change==='story') a.o.step = .3;
  if (change==='leave') a.place.end?.();
  if (change==='replace') a.mmo.shop = other;
  if (change==='new crew') {
    const life = streetLife(a.visit), id = 'last-boat-up';
    expect(life.start(eventKey(id),{step:'joined',occurrence:2})).toBe(true);
    expect(life.finish(eventKey(id),2,{result:'won'})).toBe(true);
    report(a.visit,id,'won');
  }
  expect(old.buy('wonton-soup')).toBe(false);
  expect(purse.coins).toBe(150);
  expect(mealOf(a.visit)).toEqual(meal);
  expect(a.saves()).toBe(saves);
  a.place.tick?.(.6);
  expect(a.mmo.shop).toBe(change==='replace'?other:null);
  if (change==='leave') {
    a.speak(); expect(a.mmo.shop).toBeNull();
    expect(a.hands()).toHaveLength(0); expect(a.scene.children).toHaveLength(0);
  }
  if (change==='new crew' || change==='close') {
    a.hands()[0]!.press();
    const fresh = a.mmo.shop!;
    expect(fresh).not.toBe(old);
    expect(old.buy('beef-noodles')).toBe(false);
    expect(a.mmo.shop).toBe(fresh);
    expect(fresh.buy('wonton-soup')).toBe(true);
    const after = purse.coins;
    expect(after).toBeLessThan(150);
    expect(fresh.buy('wonton-soup')).toBe(false);
    expect(box.copy().visit().earner.person.coins).toBe(after);
    expect(mealOf(box.copy().visit()).dish).toBe('wonton-soup');
  }
  a.place.end?.();
  expect(a.scene.children).toHaveLength(0);
});

test('a repair outruns an old press on the landing even before the props refresh', async () => {
  const a = await where(arrive('on-the-cart','lost'),'rope-street'), life = streetLife(a.visit);
  a.o.calm = false; a.speak(); a.o.calm = true;
  expect(life.mend(eventKey('on-the-cart'),1,'boards')).toBe(true);
  report(a.visit,'on-the-cart','won');
  a.speak();
  expect(life.read('witness/on-the-cart')).toBeUndefined();
  a.place.tick?.(.6);
  expect(a.hands()[0]).not.toBe(a.first);
  a.hands()[0]!.press();
  expect(life.read('witness/on-the-cart')).toMatchObject({result:'lost',paid:[]});
  a.place.end?.();
});

test('a borrowed camera leaves no bowl or arm pose behind when the meal animation cannot start', async () => {
  const a = await where(arrive('last-boat-up','won'),'coffin-row');
  const extras = a.o.game.extras.size, props = a.scene.children.length;
  let tries = 0;
  let requests = 0;
  Object.assign(a.o.game,{him:{body:{s:1},get anim(){ requests++; return { swordInHand:true }; }}});
  Object.assign(a.o,{fight:{place:{phys:{cast:()=>null}}},plays:() => { tries++; return false; }});
  a.visit.earner.person.coins = 150; a.speak();
  expect(a.mmo.shop!.buy('wonton-soup')).toBe(true);
  a.o.calm = false;
  a.place.tick?.(.01); expect(tries).toBe(0);
  a.o.calm = true;
  a.place.tick?.(.01); expect(tries).toBe(1);
  expect(requests).toBe(0);
  expect(a.o.game.extras.size).toBe(extras);
  expect(a.scene.children).toHaveLength(props);
  a.place.end?.();
  expect(a.scene.children).toHaveLength(0);
});
