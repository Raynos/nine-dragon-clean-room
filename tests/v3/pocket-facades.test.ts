import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { inBackground } from '../../src/look/ready';
import { Facades, house } from '../../src/look/towers/facades';
import { first } from '../../src/look/turns';
import { Dress } from '../../src/zone/city/dress';
import { Stale } from '../../src/zone/city/stale';
import { CityGround } from '../../src/zone/city/stream';

function scene(gl = false) {
  const camera = new THREE.PerspectiveCamera(), info = { render: { drawCalls: 0 } };
  const backend = {
    isWebGPUBackend: !gl, isWebGLBackend: gl, parallel: gl ? { COMPLETION_STATUS_KHR: 0x91b1 } : null,
    draw(item: { object: THREE.Mesh; material: THREE.Material; camera: THREE.Camera; approved: boolean }, stats: typeof info) {
      if (item.approved) stats.render.drawCalls++;
    },
  };
  const renderer = { backend } as unknown as THREE.WebGPURenderer;
  inBackground(renderer);
  const root = new THREE.Scene(), raw = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  const awake = raw.clone(), asleep = raw.clone(), empty = new THREE.Mesh(new THREE.BufferGeometry(), raw.material);
  const hidden = raw.clone();
  hidden.visible = false;
  const block = house(new THREE.Group().add(awake, asleep, empty, hidden));
  root.add(block, raw);
  const wait = () => Facades.waiting(renderer, camera, [block])!;
  function draw(object: typeof raw, approved = true, eye: THREE.Camera = camera, material: THREE.Material = raw.material) {
    backend.draw({ object, material, camera: eye, approved }, info);
  }
  return { camera, renderer, awake, asleep, raw, empty, draw, wait };
}

test('a structural, baked wall belongs in the first view even with an unlit material', () => {
  const { awake, raw, empty } = scene();
  expect(first(raw, raw.material, null, false)).toBe(false);
  expect(first(awake, awake.material, null, false)).toBe(true);
  expect(first(empty, empty.material, null, false)).toBe(false);
  awake.material.transparent = true;
  expect(first(awake, awake.material, null, false)).toBe(false);
});

test.each([false, true])('the first wall and its neighbour must both submit to the player camera, WebGL2 %s', gl => {
  const { awake, asleep, raw, wait, draw, camera } = scene(gl);
  const walls = wait();
  expect(walls.holds(12)).toBe(true);
  draw(raw);
  draw(awake);
  draw(asleep, false); // a shader which failed to build
  draw(asleep, true, new THREE.PerspectiveCamera());
  draw(asleep, true, camera, new THREE.MeshDepthMaterial());
  expect(walls.holds(3011)).toBe(true);
  expect(walls.holds(3012)).toBe(false);
  expect(walls.ready()).toBe(false);
  draw(asleep);
  expect(walls.ready()).toBe(true);
  const again = wait();
  expect(again.ready()).toBe(false);
  draw(asleep);
  expect(again.ready()).toBe(false);
  draw(awake);
  expect(again.ready()).toBe(true);
  expect(Facades.waiting({} as THREE.WebGPURenderer, camera, [awake])).toBeUndefined();
});

test('a delayed house opens its door once and can take over without closing the room', () => {
  const { awake, asleep, wait, draw } = scene();
  const room: boolean[] = [], hidden = new Map(), released: string[] = [];
  const ground = Object.assign(Object.create(CityGround.prototype) as object, {
    hidden, cells: { holding: () => ['door'], ids: [] }, changed: new Map(), turns: 0,
    phys: { openRoom: (_: string, on: boolean) => room.push(on) },
    drawing: { unreadies: (id: string) => released.push(id) },
  }) as unknown as CityGround;
  const stale = new Stale();
  const district = Object.assign(Object.create(Dress.prototype) as object, { city: ground, stale }) as unknown as { covers(q: object): void };
  const card = { id: 'side', covers: [{ min: { x: 1, y: 0, z: 1 }, max: { x: 5, y: 3, z: 5 } }] };
  const q = { card, facades: wait(), cover: { now: () => () => { throw new Error('premature cover'); } } };
  draw(awake);
  district.covers(q);
  expect(stale.tick(0, 1, false)).toBe(true);
  expect(room).toEqual([true]);
  expect(hidden.get('side')).toEqual([]);
  expect(released).toContain('side');
  draw(asleep);
  expect(q.facades.ready()).toBe(true);
  district.covers(q);
  expect(stale.tick(0, 1, false)).toBe(true);
  expect(hidden.get('side')).toEqual(card.covers);
  expect(room).toEqual([true]);
  expect(q.facades).toBeUndefined();
  ground.hides(card as never, false);
  expect(room).toEqual([true, false]);
  expect(hidden.has('side')).toBe(false);
});
