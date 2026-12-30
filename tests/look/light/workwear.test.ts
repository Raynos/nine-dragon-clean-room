import { Group, type Mesh, Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import { HO, lidOn } from '../../../src/foes/clips/crew';
import { create } from '../../../src/hero/hero';
import { WetClothes } from '../../../src/look/light/wet-clothes';
import { Workwear, workwear } from '../../../src/look/light/workwear';

function guard() {
  const actor = create(HO.params, HO.seed, 'npc', { outfit: HO.outfit });
  const shell = lidOn(actor).children[0];
  return { actor, shell };
}

it('carries the opening weather across a moving deck without wetting his neighbours', () => {
  const { actor, shell } = guard(), guest = guard();
  const rain = { now: 1.42, dry: () => true };
  const city = new Scene(), deck = new Group(), seat = new Group();
  new WetClothes(city, rain);
  deck.add(seat);
  const hat = new Workwear(actor, shell, 32);
  expect(workwear(actor.group)).toBe(hat);
  expect(workwear(shell)).toBe(hat);
  expect(workwear(guest.actor.group)).toBeUndefined();
  expect(workwear(guest.shell)).toBeUndefined();
  hat.draw(.5, seat);
  expect(hat.coat.value).toBe(0);
  city.add(deck);
  hat.draw(0, seat);
  expect(hat.coat.value).toBe(0);
  hat.draw(.5, seat);
  expect(hat.coat.value).toBeGreaterThan(.9);
  expect(hat.brow).toBeGreaterThan(.3);
  expect(hat.shell).toBeGreaterThan(.9);
  const meshes = actor.meshes.filter(o => o.name === 'gear' || o.name === 'skin');
  expect(meshes.map(o => o.name)).toEqual(['skin', 'gear']);
  for (const mesh of meshes) {
    const other = guest.actor.meshes.find(o => o.name === mesh.name)!;
    expect((mesh as Mesh).material).toBe((other as Mesh).material);
    expect(mesh.userData.own.wet).toBe(hat.coat);
    expect(other.userData.own.wet.value).toBe(0);
  }
  // A harder storm cannot soak the man already indoors.
  rain.now = 2; hat.draw(24, seat);
  expect(hat.brow).toBeLessThan(.09);
  expect(hat.shell).toBeCloseTo(.36, 2);
  expect(hat.coat.value).toBeGreaterThan(.6);
  hat.draw(620, seat);
  expect([hat.brow, hat.shell, hat.coat.value]).toEqual([0, 0, 0]);
});

it('leaves the guard dry if the rain starts after he reports inside', () => {
  const { actor, shell } = guard(), city = new Scene();
  const rain = { now: 0, dry: () => false };
  new WetClothes(city, rain);
  const hat = new Workwear(actor, shell, 32);
  hat.draw(1 / 60, city); rain.now = 1; hat.draw(10, city);
  expect([hat.brow, hat.shell, hat.coat.value]).toEqual([0, 0, 0]);
});

it('keeps the rain on Ho through the change of cast, separate from the officer and any other city', () => {
  const a = guard(), b = guard(), c = guard();
  const kit = new Workwear(a.actor, a.shell, 32);
  const close = new Workwear(b.actor, b.shell, 32);
  const zhen = new Workwear(c.actor, null, 0);
  const roof = new Scene(), another = new Scene();
  const rain = { now: 1, dry: () => false };
  new WetClothes(roof, rain);
  kit.duty(roof); kit.outside(4, roof);
  const held = [kit.shell, kit.brow, kit.coat.value];
  expect(held[2]).toBeGreaterThan(.6);
  close.duty(roof);
  expect([close.shell, close.brow, close.coat.value]).toEqual(held);
  zhen.duty(roof, 'zhen');
  expect(zhen.brow).toBe(0);
  zhen.outside(.12, roof);
  expect(zhen.brow).toBeGreaterThan(0);
  close.duty(another);
  expect([close.shell, close.brow, close.coat.value]).toEqual([0, 0, 0]);
  close.duty(roof);
  expect([close.shell, close.brow, close.coat.value]).toEqual(held);
  rain.now = 0;
  close.outside(3, roof);
  expect(close.brow).toBeLessThan(kit.brow);
  kit.duty(roof);
  expect(kit.brow).toBe(close.brow);
});
