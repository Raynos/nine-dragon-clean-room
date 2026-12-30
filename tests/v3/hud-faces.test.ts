// Use the real cut and rig. Screenshots and drawn textures in hud-faces.mjs
// complement these tests, which run without a graphics context.
import * as THREE from 'three/webgpu';
import { afterEach, expect, it, vi } from 'vitest';
import type { Body } from '../../src/crowd/body';
import { CrowdView, type Live } from '../../src/crowd/view';
import { nightDye, nightRoster } from '../../src/crowd/wardrobe';
import { KiteHands } from '../../src/zone/neighbourhood/dragon-gate/kite-hands';

const player = { x: 0, y: 0, z: 4.5 };
const resident = (id: string, x: number, z: number, voice: Live['who']['voice'] = 'shop'): Live => ({
  who: { id, role: 'watcher', voice, seed: 7, pace: 0, stops: [], walks: [] },
  pos: { x, y: 0, z }, vel: { x: 0, y: 0, z: 0 }, facing: Math.PI, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null,
});
const views: CrowdView[] = [];
afterEach(() => { vi.unstubAllGlobals(); for (const v of views.splice(0)) v.stop(); });

async function hall(height: number, indices: number[]) {
  vi.stubGlobal('innerHeight', height);
  const camera = new THREE.PerspectiveCamera(60, 1.6, .1, 900);
  camera.position.set(0, 1.7, 0);
  camera.lookAt(0, 1.55, 6);
  camera.updateMatrixWorld();
  const cast = nightRoster(), options = { bodies: indices.length, roster: indices.map(i => cast[i]!), dye: nightDye, night: true, player: () => player };
  const view = new CrowdView(new THREE.Scene(), camera, options);
  views.push(view);
  await view.make();
  const { pool } = view as unknown as { pool: Body[] };
  let t = 0;
  return {
    view, pool,
    step(...people: Live[]) { view.draw(1 / 60, t += 1 / 60, camera.position, people); },
    body(id: string) { return pool.find(b => b.who === id && b.group.visible); },
  };
}

it.each([331, 402, 900])('keeps the working face in the near mesh and light at %i px', async height => {
  const { step, body } = await hall(height, [4]);
  const cook = resident('cook', .18, 6.56, 'bun');
  cook.pose = 'pot';
  cook.holds = ['pan', 'ladle'];
  cook.look = { ...player, y: 1.55 };
  step(cook);
  const b = body('cook')!;
  const mesh = b.group.children.find(m => m.visible) as THREE.Mesh;
  expect(mesh.name).toBe('resident');
  expect((mesh.material as THREE.Material).name).toBe('crowd, near');
  const { doll, rig: { id } } = b;
  const hand = doll.wp[id.handR]!.clone(), head = doll.wq[id.head]!.clone(), eye = doll.q[id.eyeL]!.clone();
  let reach = 0, gaze = 0, turn = 0;
  for (let i = 0; i < 72; i++) {
    step(cook);
    reach = Math.max(reach, hand.distanceTo(doll.wp[id.handR]!));
    gaze = Math.max(gaze, eye.angleTo(doll.q[id.eyeL]!));
    turn = Math.max(turn, head.angleTo(doll.wq[id.head]!));
  }
  expect(reach).toBeGreaterThan(.025);
  expect(turn).toBeGreaterThan(.3);
  expect(gaze).toBeGreaterThan(.005);
  // Check the final direction of both eyes in the cook's own space.
  const at = new THREE.Vector3(cook.pos.x - player.x, cook.look.y, cook.pos.z - player.z);
  const aim = (i: number) => new THREE.Vector3(0, 0, 1).applyQuaternion(doll.wq[i]!);
  for (const i of [id.eyeL, id.eyeR]) expect(aim(i).angleTo(at.clone().sub(doll.wp[i]!))).toBeLessThan(.12);
  cook.look = null;
  for (let i = 0; i < 66; i++) step(cook);
  expect(aim(id.eyeL).y).toBeLessThan(-.35);
}, 60000);

it('keeps both eyes on the hook when the hawker turns a shoulder under the rising hand', async () => {
  const { step, body } = await hall(900, [5]);
  const seller = resident('hawker', .18, 4.7, 'skewer');
  const hands = new KiteHands('jade', true);
  seller.pose = hands.pose;
  seller.expression = hands.face;
  seller.gaze = seller.look = { x: .18, y: 2.13, z: 2.68 };
  for (let i = 0; i < 60; i++) {
    hands.at(i / 60);
    step(seller);
  }
  const { doll, rig: { id } } = body('hawker')!;
  const hook = new THREE.Vector3(0, 2.13, 2.02);
  for (const i of [id.eyeL, id.eyeR]) {
    const aim = new THREE.Vector3(0, 0, 1).applyQuaternion(doll.wq[i]!);
    expect(aim.angleTo(hook.clone().sub(doll.wp[i]!))).toBeLessThan(.065);
  }
  expect(doll.wp[id.handR]!.y).toBeGreaterThan(1.5);
  seller.gaze = null;
  seller.expression = null;
  seller.pose = null;
  step(seller);
  expect(body('hawker')?.serving).toBe(false);
}, 60000);

it('fills the near approach when the earlier crowd still occupies every body', async () => {
  const { step, body, view } = await hall(402, [0, 1, 2, 3, 4, 5, 6]);
  const all = ['porter', 'shop', 'granny', 'tiles', 'bun', 'skewer', null] as const;
  const wait = all.map((voice, i) => resident('wait' + i, (i - 3) * .6, 9, voice));
  wait[6]!.who.kind = 'child';
  step(...wait);
  expect(view.seen.bodies).toBe(7);
  const close = resident('next', 0, 5.8);
  close.many = true;
  step(...wait, close);
  expect(body('next')).toBeDefined();
  expect(body('next')!.look).not.toBe('child');
  expect(view.seen.bodies).toBeLessThanOrEqual(7);
  expect(view.seen.fine).toBeLessThanOrEqual(6);
}, 60000);

it('returns a reserved body to its owner once without leaving a ghost or reserving it in another crowd', async () => {
  const first = await hall(900, [4, 5]);
  const other = await hall(900, [4]);
  const customer = resident('customer', .4, 4.9, 'bun');
  const cook = resident('cook', 0, 6.56, 'bun');
  cook.body = 'bun 4';
  first.step(customer);
  first.step(customer, cook);
  expect(first.body('cook')?.key).toBe('bun 4');
  expect(first.body('customer')?.key).toBe('skewer 5');
  expect(first.view.seen.bodies).toBe(2);
  first.step();
  expect(first.pool.some(b => b.group.visible)).toBe(false);
  other.step(customer);
  expect(other.body('customer')?.key).toBe('bun 4');
}, 60000);
