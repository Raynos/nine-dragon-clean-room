import { expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { Nearby, sphere } from '../../src/cityscape/nearby';

it('builds once on approach, keeps a short absence warm, and releases owned room resources', () => {
  const scene = new THREE.Scene(), prepare = vi.fn();
  const material = new THREE.MeshBasicMaterial();
  const label = new THREE.CanvasTexture(null);
  material.map = label;
  const noise = new THREE.DataTexture();
  const shared = new THREE.MeshBasicMaterial({ map: noise });
  const geo = new THREE.BoxGeometry(), retire = vi.fn(), clear = vi.fn(), unload = vi.fn(), hold = vi.fn();
  geo.addEventListener('dispose', retire);
  material.addEventListener('dispose', clear);
  label.addEventListener('dispose', unload);
  noise.addEventListener('dispose', hold);
  const detachDetails = vi.fn();
  const room = new Nearby(() => {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geo, material), new THREE.Mesh(geo, [material, shared]));
    scene.add(group);
    return { group, detachDetails };
  }, sphere(10, 220, 0, 25), prepare);
  const visit = (x: number, t: number) => room.update({ x, y: 220, z: 0 }, t);
  visit(90, 0);
  expect(scene.children).toHaveLength(0);
  visit(40, 2);
  expect(scene.children).toEqual([room.view!.group]);
  visit(46, 3);
  visit(90, 5);
  visit(10, 6);
  visit(90, 7);
  visit(90, 9);
  expect(prepare).toHaveBeenCalledOnce();
  expect(retire).not.toHaveBeenCalled();
  visit(90, 10);
  expect(scene.children).toHaveLength(0);
  expect(room.view).toBeNull();
  for (const dispose of [detachDetails, retire, clear, unload]) expect(dispose).toHaveBeenCalledOnce();
  expect(hold).not.toHaveBeenCalled();
  visit(10, 12);
  expect(prepare).toHaveBeenCalledTimes(2);
});

it('brings up evacuation barriers immediately on a distant camera cut', () => {
  const room = new Nearby(() => ({ group: new THREE.Group() }), sphere(0, 0, 0, 2));
  room.update({ x: 900, y: 0, z: 0 }, 1, true);
  expect(room.view).not.toBeNull();
});
