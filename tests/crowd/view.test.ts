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
