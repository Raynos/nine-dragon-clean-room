// Who is reckoned in a picture, and where somebody stands who comes back into it.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { CrowdView, type Live } from '../../src/crowd/view';
import { nightDye, nightRoster } from '../../src/crowd/wardrobe';
import { lookOf } from '../../src/town/looks';

const somebody = (id: string, x: number, z: number): Live => ({ who: { id, role: 'watcher', voice: 'shop', seed: 7, pace: 0, stops: [], walks: [] }, pos: { x, y: 0, z }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0, idle: true, act: null, many: true, job: null }) as unknown as Live;

it('leaves out whoever is behind the lens, and has him where he is as soon as it turns round', async () => {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 900), turns = (z: number): void => { camera.position.set(0, 1.6, 0); camera.lookAt(0, 1.6, z); camera.updateMatrixWorld(); };
  const view = new CrowdView(new THREE.Scene(), camera, { bodies: 0, roster: nightRoster(24).filter((o) => o.look === lookOf('shop')).slice(0, 1), most: 8, dye: nightDye, night: true }); await view.make();
  const a = somebody('a', 0, 40), eye = { x: 0, y: 1.6, z: 0 }, draws = (n: number): void => { for (let i = 0; i < n; i++) view.draw(1 / 60, i / 60, eye, [a]); };
  const x = (): number => { const g = (view.group.children.find((m) => m.name === 'figures') as THREE.Mesh).geometry as THREE.InstancedBufferGeometry; return g.instanceCount ? (g.attributes.iAt as unknown as { data: { array: Float32Array } }).data.array[0]! : NaN; };
  turns(1); draws(3); expect(view.seen.figures).toBe(1); expect(x()).toBe(0);
  turns(-1); draws(3); expect(view.seen.figures).toBe(0); a.pos.x = 3; draws(3);
  turns(1); draws(1); expect(x()).toBe(3); /* (at once, and not on the way from 0) */
  a.pos.x = 4; draws(1); expect(x()).toBeGreaterThan(3); expect(x()).toBeLessThan(4); draws(200); expect(x()).toBe(4); /* (in the picture he goes there, and then he is there) */
});

it.each([['sell', 0.02, 330], ['sit', 0.02, 330], ['drum', 0.06, 900]] as const)('poses whoever stands only now and then and lets them glide between, near one who is posed for every picture; but quick hands every time (%s)', async (job, off, most) => {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 900); camera.position.set(0, 1.6, 0); camera.lookAt(0, 1.6, 1); camera.updateMatrixWorld();
  interface Drawn { waits: number; head: unknown; doll: { wp: THREE.Vector3[] } }
  const make = async (): Promise<{ view: CrowdView; body: Drawn }> => { const view = new CrowdView(new THREE.Scene(), camera, { bodies: 1, roster: nightRoster(24).filter((o) => o.look === lookOf('shop')).slice(0, 1), most: 8, dye: nightDye, night: true }); await view.make(); return { view, body: (view as unknown as { pool: Drawn[] }).pool[0]! }; };
  const [now, was] = [await make(), await make()], eye = { x: 0, y: 1.6, z: 0 }, a = { ...somebody('a', 0, 4), job } as Live; /* (whoever has a finished head is posed for every picture) */ was.body.head = { follow: () => undefined };
  let far = 0, poses = 0;
  for (let i = 0; i < 900; i++) {
    const waits = now.body.waits; for (const { view } of [now, was]) view.draw(1 / 70, i / 70, eye, [a]); if (now.body.waits >= waits) poses++;
    now.body.doll.wp.forEach((p, k) => { if (i > 60) far = Math.max(far, p.distanceTo(was.body.doll.wp[k]!)); });
  }
  expect(poses).toBeLessThanOrEqual(most); if (job === 'drum') expect(poses).toBeGreaterThan(700); expect(far).toBeLessThan(off);
}, 60000);

it('an off-axis sitter with hands clasped behind him still meets the lens', async () => {
  const c = new THREE.PerspectiveCamera(24.43, 1.6, .1, 120);
  c.position.set(4.45, 1.56, 2.05); c.lookAt(0, 1.49, 0); c.updateMatrixWorld();
  const a = somebody('stall', 0, 0), eye = c.position;
  a.facing = Math.PI / 2; a.far = 4.9; a.pose = 'behind'; a.expression = { smile: .55 };
  a.look = a.gaze = eye;
  const roster = nightRoster(24).filter(o => o.look === lookOf('shop')).slice(0, 1);
  const view = new CrowdView(new THREE.Scene(), c, { bodies: 1, roster, most: 8, dye: nightDye, night: true, player: () => eye });
  await view.make();
  const b = (view as unknown as { pool: import('../../src/crowd/body').Body[] }).pool[0]!;
  for (let i = 0; i < 69; i++) view.draw(1 / 30, i / 30, eye, [a]);
  expect(b.pose).toBe('behind');
  const target = eye.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -a.facing);
  for (const id of [b.rig.id.eyeL, b.rig.id.eyeR]) {
    const direction = new THREE.Vector3(0, 0, 1).applyQuaternion(b.doll.wq[id]!);
    expect(direction.angleTo(target.clone().sub(b.doll.wp[id]!))).toBeLessThan(.055);
  }
  view.stop();
}, 60_000);
