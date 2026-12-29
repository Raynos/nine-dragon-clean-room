import * as THREE from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import { CROWD, HASTE, LOOSE, Loose } from '../../src/zone/city/forgets';

function stage() {
  const scene = new THREE.Scene(), other = new THREE.Scene();
  const listings = new Set<{ object: THREE.Object3D; scene: THREE.Scene; dispose(): void }>();
  const renderer = { _objects: { _renderObjects: listings } };
  const loose = new Loose();
  const entries = (object: THREE.Object3D, n: number, owner = scene) => {
    for (let i = 0; i < n; i++) {
      const k = { object, scene: owner, dispose: () => { listings.delete(k); } };
      listings.add(k);
    }
  };
  const held = (object: THREE.Object3D) => [...listings].filter(k => k.object === object).length;
  const wall = new THREE.Group();
  scene.add(wall);
  return { entries, held, listings, scene, other, wall,
    tick: (now: number, spare: THREE.Object3D[] = []) => loose.tick(renderer, scene, now, spare, true) };
}

test('a long-hidden body can give back its colour and shadow entries without sacrificing a shape or its neighbour', () => {
  const d = stage(), actor = new THREE.Group(), face = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  const present = new THREE.Mesh(face.geometry, face.material);
  const releases = [vi.fn(), vi.fn()];
  face.geometry.addEventListener('dispose', releases[0]);
  face.material.addEventListener('dispose', releases[1]);
  actor.add(face); d.scene.add(actor, present);
  d.entries(face, 2); d.entries(present, 2);
  actor.visible = false;
  d.tick(0); d.tick(LOOSE);
  expect(d.held(face)).toBe(2);
  d.entries(d.wall, CROWD);
  d.tick(LOOSE + 1);
  expect(d.held(face)).toBe(0);
  expect(d.held(present)).toBe(2);
  expect(face.parent).toBe(actor);
  expect(actor.parent).toBe(d.scene);
  for (const release of releases) expect(release).not.toHaveBeenCalled();
  // Reappearance and the following short pause have a fresh lease.
  actor.visible = true;
  d.entries(face, 2); d.tick(LOOSE + 2);
  actor.visible = false;
  d.tick(LOOSE + 3); d.tick(LOOSE + 3 + HASTE - .1);
  expect(d.held(face)).toBe(2);
});

test('the current scene, recent appearances and the ready pool are protected', () => {
  const d = stage(), face = new THREE.Mesh(), visitor = new THREE.Group(), spare = new THREE.Group();
  d.scene.add(face); d.other.add(visitor);
  d.entries(d.wall, CROWD); d.entries(face, 2); d.entries(visitor, 2, d.other); d.entries(spare, 2);
  face.visible = visitor.visible = spare.visible = false;
  d.tick(0,[spare]);
  face.visible = true; d.tick(HASTE - 1,[spare]);
  face.visible = false; d.tick(HASTE,[spare]); d.tick(HASTE * 2 - 1,[spare]);
  expect(d.held(face)).toBe(2);
  d.tick(HASTE * 2,[spare]);
  expect(d.held(face)).toBe(0);
  expect(d.held(visitor)).toBe(2);
  expect(d.held(spare)).toBe(2);
  expect(d.held(d.wall)).toBe(CROWD);
});

test('a crowded scene releases the oldest hidden groups first, in bounded batches', () => {
  const d = stage(), old = new THREE.Group(), late = new THREE.Group();
  d.scene.add(old,late);
  d.entries(d.wall, CROWD); d.entries(late,2); d.entries(old,400);
  old.visible = false;
  d.tick(0);
  late.visible = false;
  d.tick(1); d.tick(HASTE + 1);
  expect(d.held(old)).toBeLessThan(400);
  expect(d.held(old)).toBeGreaterThan(200);
  expect(d.held(late)).toBe(2);
  for (let i=2; i<12; i++) d.tick(HASTE+i);
  expect(d.listings.size).toBe(CROWD);
});
