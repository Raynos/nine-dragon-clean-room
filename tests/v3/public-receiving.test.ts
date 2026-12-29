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
  let offered: Offer[] = [];
  const o = { busy:true, step:415, game, mmo, visit, ground: { id: district }, soon() { visit.keep(); }, offers(list: Offer[]) { offered = list; } } as unknown as Zone;
  const place = await receiving(o, landing(district)!);
  place.tick?.(.5);
  const first = offered[0]!;
  return { visit, scene, mmo, place, first, speak() { Object.assign(pos, first.at); first.press(); } };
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
