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

test('a district whose lamps change colours its own among all of them, wherever its neighbours put them, and none before it is lit', () => {
  const lamp = { at: [0, 0, 0] as const, colour: [1, 1, 1] as const, power: 1, reach: 5, kind: 'lamp' as const }, tinted: number[] = [], card = (id: string) => ({ id, box: { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } } });
  const district = (id: string, lamps: number, burns?: (tint: (l: number, r: number, g: number, b: number) => void) => void): object => ({ first: -1, card: card(id), looks: { lamps: Array.from({ length: lamps }, () => lamp), solids: [], burns }, thin: [], moves: [], entering: null });
  const all = new Map<string, object>([['quiet', district('quiet', 3)], ['melt', district('melt', 2, (tint) => { tint(0, 1, 0, 0); tint(1, 1, 0, 0); })]]);
  const dress = Object.assign(Object.create(Dress.prototype) as object, { city: { scene: new THREE.Scene(), camera: { fov: 60 }, stands: [], covered: () => true, game: () => null, cells: () => 0 }, cards: [...all.values()].map((q) => (q as { card: unknown }).card), all, bare: new Map(), blown: [], seconds: 0, guests: false, over: { look() {} }, holds: new THREE.Scene(), stale: { now() {}, tick: () => false }, air: { storm: 0, follow() {}, hours: { sun: { shadow: { needsUpdate: false } }, hour: { sun: [0] } }, light: { relit() {}, near: { tint: (l: number) => { tinted.push(l); } } } } }) as unknown as Dress;
  dress.draw(new THREE.Vector3(), .02); expect(tinted).toEqual([]);
  (dress as unknown as { relit(): void }).relit(); dress.draw(new THREE.Vector3(), .02); expect(tinted).toEqual([3, 4]);
});
