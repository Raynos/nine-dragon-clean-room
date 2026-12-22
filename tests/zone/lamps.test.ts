import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { Dress } from '../../src/zone/city/dress';

test('whoever comes into the city has the districts\' lamps while he is there and gives them back, and the plain city keeps its own', () => {
  type Lit = THREE.MeshStandardNodeMaterial & { lightsNode: unknown }; const m = (): Lit => new THREE.MeshPhysicalNodeMaterial() as unknown as Lit, own = {} as Lit['lightsNode'], scene = new THREE.Scene(), wall = m(), sword = m(), late = m(), face = m(), sky = new THREE.MeshBasicNodeMaterial();
  const mesh = (by: THREE.Material): THREE.Mesh => new THREE.Mesh(new THREE.BufferGeometry(), by), his = {} as Lit['lightsNode']; face.lightsNode = his; scene.add(mesh(wall));
  // (only what this is about: the lamps themselves need a graphics card)
  const dress = Object.assign(Object.create(Dress.prototype) as object, { city: { scene }, own, plain: new WeakSet(), looked: new WeakSet(), borrowed: new Set(), tiles: [], all: new Map(), made: new Map(), air: { dispose() {} } }) as unknown as Dress, look = (): void => { for (const o of scene.children) (dress as unknown as { greets(o: THREE.Object3D): void }).greets(o); };
  dress.settled(); const hero = new THREE.Group(), hand = new THREE.Bone(); hero.add(hand); hand.add(mesh(sword), mesh(face), mesh(sky)); scene.add(hero, mesh(wall)); look();
  expect([wall.lightsNode, sword.lightsNode, face.lightsNode]).toEqual([null, own, his]); expect(sword.lightsNode).toBe(own);
  hero.add(mesh(late)); look(); expect(late.lightsNode).toBe(own);
  dress.dispose(); expect([sword.lightsNode, late.lightsNode, face.lightsNode]).toEqual([null, null, his]);
});
