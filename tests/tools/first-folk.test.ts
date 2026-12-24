import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
// @ts-expect-error a plain script without types
import { countsFirst } from '../../tools/first-folk.mjs';

const STRIDE = 18, box = new THREE.BoxGeometry(0.5, 1.8, 0.5);
/** a square with bodies and figures at these distances before him; `held` waits for its shader. What the page says in the moment the cover goes */
function first(bodies: readonly number[], figures: readonly { z: number; shade?: boolean }[], held: (o: THREE.Object3D) => boolean): unknown {
  const scene = new THREE.Scene(), him = new THREE.Group(), lens = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 500); scene.add(him); lens.position.set(0, 2, 4); lens.lookAt(0, 1, -20); lens.updateMatrixWorld();
  for (const z of bodies) { const g = new THREE.Group(), m = new THREE.Mesh(box); m.name = 'resident'; g.add(m); g.position.z = -z; scene.add(g); }
  const data = new Float32Array(figures.length * STRIDE), buf = new THREE.InstancedInterleavedBuffer(data, STRIDE), geo = new THREE.InstancedBufferGeometry(); figures.forEach(({ z, shade }, i) => { data[i * STRIDE + 2] = -z; data[i * STRIDE + 6] = shade ? 1 : 0; });
  geo.setAttribute('iAt', new THREE.InterleavedBufferAttribute(buf, 4, 0)); geo.setAttribute('iHow', new THREE.InterleavedBufferAttribute(buf, 4, 4)); geo.instanceCount = figures.length; const all = new THREE.Mesh(geo); all.name = 'figures'; scene.add(all); scene.updateMatrixWorld();
  const page = { one: { game: { him: { group: him }, camera: lens }, screen: { shaders: { gate: { lacks: held }, asked: 72, here: 72 } } } } as Record<string, unknown>; let hears = (_: unknown, __: { disconnect(): void }): void => {};
  vi.stubGlobal('window', page); vi.stubGlobal('document', { documentElement: { dataset: { shown: 'yes' } } }); vi.stubGlobal('MutationObserver', class { constructor(f: typeof hears) { hears = f; } observe(): void {} disconnect(): void {} });
  try { countsFirst(); hears(null, { disconnect() {} }); return page.firstFolk; } finally { vi.unstubAllGlobals(); }
}
it('counts bodies and figures before him, and nobody who is behind him, far off, or only a shadow', () => {
  expect(first([10, 20, -30, 60], [{ z: 25 }, { z: 30 }, { z: 10, shade: true }, { z: 90 }], () => false)).toEqual({ drawn: 4, there: 4, figures: 2, waits: 0 });
});
it('says that they are made and not drawn while they wait for their shader', () => { expect(first([10, 20], [{ z: 25 }], () => true)).toEqual({ drawn: 0, there: 3, figures: 1, waits: 0 }); });
