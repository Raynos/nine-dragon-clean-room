import * as THREE from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import { Behind, bounds, FOLK, Seen, staysIn } from '../../src/render/behind';

const W = 160, H = 90;
const lens = (eye: THREE.Vector3, yaw = 0): THREE.Matrix4 => { const c = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 900); c.coordinateSystem = THREE.WebGPUCoordinateSystem; c.updateProjectionMatrix(); c.position.copy(eye); c.rotation.y = yaw; c.updateMatrixWorld(); return new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); };
/** a lens at `eye` that looks along -z, and before it a wall at z = `wall` from x0 to x1, as high as the picture; past it one sees for ever */
function through(eye: THREE.Vector3, wall: number, x0: number, x1: number): Seen {
  const seen = new Seen(); seen.lens.copy(lens(eye)); seen.eye.copy(eye); const far = new Float32Array(W * H).fill(1), deep = new THREE.Vector4(eye.x, eye.y, wall, 1).applyMatrix4(seen.lens), half = (eye.z - wall) * Math.tan(26 * Math.PI / 180) * 16 / 9;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = eye.x + (x / W * 2 - 1) * half, r = eye.x + ((x + 1) / W * 2 - 1) * half; if (l >= x0 && r <= x1) far[y * W + x] = deep.z / deep.w; }
  seen.takes(far); return seen;
}

describe('what stands behind something', () => {
  const eye = new THREE.Vector3(0, 10, 0), seen = through(eye, -10, -100, 2);
  it('is hidden behind a wall, and seen before it, beside it and past its edge', () => {
    expect(seen.hides([-8, 8, -30, -4, 12, -20])).toBe(true);
    expect(seen.hides([-2, 9, -8, -1, 11, -7])).toBe(false);
    expect(seen.hides([12, 8, -30, 16, 12, -20])).toBe(false);
    expect(seen.hides([-8, 8, -30, 12, 12, -20])).toBe(false);
  });
  it('looks at more round a box for somebody who goes fast', () => {
    const near = [2, 9, -31, 3, 11, -30]; expect(seen.hides(near, 1)).toBe(true); expect(seen.hides(near, 12)).toBe(false);
  });
  it('tells a hall that reaches from under his feet to behind the wall by its parts', () => {
    const wide = through(eye, -10, -100, 100); expect(wide.hides([-20, 0, -60, 20, 8, -12])).toBe(true); expect(wide.hides([-20, 0, -60, 20, 8, -5])).toBe(false);
    // (what is behind the lens is not in the picture, unless he turns to it)
    expect(wide.hides([-4, 8, 10, 4, 12, 20])).toBe(true); expect(wide.hides([-4, 8, 10, 4, 12, 20], 1, lens(eye, Math.PI).elements, 1)).toBe(false);
  });
  it('knows nothing of what comes in at the side as he turns to it', () => {
    const wide = through(eye, -10, -100, 100), side = [-60, 8, -22, -40, 12, -18]; expect(wide.hides(side)).toBe(true);
    expect(wide.hides(side, 1, lens(eye, 0.5).elements, 1)).toBe(false); expect(wide.hides(side, 1, lens(eye, -0.5).elements, 1)).toBe(true);
  });
  it('takes the ball for a shape whose corners were given back, and writes no error of it', () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => undefined), g = (...at: number[]): THREE.BufferGeometry => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    expect(bounds(g(0, 0, 0, NaN, 1, 1))).toBe(false); expect(bounds(g())).toBe(false); const fine = g(0, 0, 0, 1, 2, 3); expect(bounds(fine)).toBe(true); expect(fine.boundingBox!.max.toArray()).toEqual([1, 2, 3]); const given = g(NaN, NaN, NaN); given.boundingSphere = new THREE.Sphere(new THREE.Vector3(1, 0, 0), 2); expect(bounds(given)).toBe(true); expect(given.boundingBox!.min.toArray()).toEqual([-1, -2, -2]); expect(said).not.toHaveBeenCalled(); said.mockRestore();
  });
  /** a renderer whose depth has `samples`, and a mesh that is drawn with it */
  function drawn(samples: number, /** can its depth be read afterwards */ kept = true): { behind: Behind; picture: (o?: THREE.Mesh) => Promise<void>; held: () => number; /** how far one sees, 0 to 1, and how many were drawn */ it: { far: number; drawn: number } } {
    const it = { far: 1, drawn: 0 };
    const target = { samples, depthTexture: {} }, buffer = (): object => ({ destroy: () => undefined, unmap: () => undefined, mapAsync: async () => undefined, getMappedRange: () => new Float32Array(W * H).fill(it.far).buffer }), pass = { setPipeline: () => undefined, setBindGroup: () => undefined, dispatchWorkgroups: () => undefined, end: () => undefined };
    const device = { createShaderModule: () => ({}), createComputePipeline: () => ({ getBindGroupLayout: () => ({}) }), createBuffer: buffer, createBindGroup: () => ({}), createCommandEncoder: () => ({ beginComputePass: () => pass, copyBufferToBuffer: () => undefined, finish: () => ({}) }), queue: { submit: () => undefined } };
    const camera = new THREE.PerspectiveCamera(), r = { renderObject: (..._: unknown[]) => { it.drawn++; }, _compilationPromises: null, getRenderTarget: () => target, backend: { isWebGPUBackend: true, device, get: () => ({ texture: { sampleCount: samples, usage: kept ? 20 : 16, createView: () => ({}) } }) } };
    const behind = new Behind(r as never, camera, () => ({ renderTarget: target }) as never); return { it, behind, held: () => (behind as unknown as { things: Map<unknown, unknown> }).things.size, picture: async (o) => { if (o) r.renderObject(o, null, camera, o.geometry, o.material); behind.looks(); await Promise.resolve(); } };
  }
  const box = (): THREE.Mesh => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  it('hides on a phone too, whose depth has four samples, and shows it again', async () => {
    const { it: now, picture } = drawn(4), o = box(); o.position.z = -10; o.updateMatrixWorld(); const goes = async (n: number): Promise<number> => { const was = now.drawn; for (let i = 0; i < n; i++) await picture(o); return now.drawn - was; };
    await goes(20); now.far = 0; await goes(20); expect(await goes(10)).toBe(0); now.far = 1; expect(await goes(20)).toBeGreaterThan(15);
  });
  it('tells of somebody of a crowd whether they stand behind something, and nothing once the place is gone', async () => {
    const { it: now, picture, behind } = drawn(4), o = box(); o.position.z = -10; o.updateMatrixWorld(); const all = async (): Promise<void> => { for (let i = 0; i < 12; i++) await picture(o); };
    await all(); expect(FOLK.hides!(0, -1, -30)).toBe(false); now.far = 0; await all(); expect(FOLK.hides!(0, -1, -30)).toBe(true); now.far = 1; await all(); expect(FOLK.hides!(0, -1, -30)).toBe(false); behind.dispose(); expect(FOLK.hides).toBeNull();
  });
  it('holds nothing where the depth is thrown away and no answer ever comes', async () => { const { picture, held } = drawn(4, false), o = box(); for (let i = 0; i < 20; i++) await picture(o); expect(held()).toBe(0); });
  it.each([false, true])('a kite can fly home without moving its mesh, interleaved %s', async interleaved => {
    const { picture, held, it: now } = drawn(1), kite = box();
    const xyz = new Float32Array([0, 0, -10, 1, 0, -10, 0, 1, -10]);
    const position = interleaved
      ? new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(xyz, 3).setUsage(THREE.DynamicDrawUsage), 3, 0)
      : new THREE.BufferAttribute(xyz, 3).setUsage(THREE.DynamicDrawUsage);
    kite.geometry = new THREE.BufferGeometry().setAttribute('position', position);
    now.far = 0;
    for (let i = 0; i < 30; i++) await picture(kite);
    const before = now.drawn;
    for (let i = 0; i < 3; i++) position.setZ(i, -1);
    position.needsUpdate = true;
    kite.geometry.computeBoundingSphere();
    await picture(kite);
    expect(now.drawn).toBe(before + 1);
    expect(held()).toBe(0);
  });
  it('shows again what was hidden, also when only every fourth step is a picture', async () => {
    const { it: now, picture } = drawn(1), o = box(); o.position.z = -10; o.updateMatrixWorld(); const goes = async (n: number): Promise<number> => { const was = now.drawn; for (let i = 0; i < n; i++) { await picture(o); for (let k = 0; k < 3; k++) await picture(); } return now.drawn - was; };
    expect(await goes(20)).toBe(20); now.far = 0; await goes(20); expect(await goes(10)).toBe(0); now.far = 1; expect(await goes(20)).toBeGreaterThan(15);
  });
  it('lets go what was not drawn for long', async () => { const { picture, held } = drawn(1), o = box(), other = box(); for (let i = 0; i < 20; i++) await picture(o); expect(held()).toBe(1); for (let i = 0; i < 1000; i++) await picture(other); expect(held()).toBe(1); });
  it.each(['moves', 'changes shape', 'changes places'])('shows what returns and %s on its first picture', async (change) => {
    const { picture, it: now } = drawn(1);
    const o = change === 'changes places' ? new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1) : box();
    o.position.z = -10;
    o.updateMatrixWorld();
    now.far = 0;
    for (let i = 0; i < 30; i++) await picture(o);
    const before = now.drawn;
    await picture(o);
    expect(now.drawn).toBe(before);
    const other = box();
    for (let i = 0; i < 6; i++) await picture(other);
    const away = now.drawn;
    if (o instanceof THREE.InstancedMesh) {
      o.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, 8));
      o.instanceMatrix.needsUpdate = true;
    } else if (change === 'moves') {
      o.position.z = -2;
      o.updateMatrixWorld();
    } else o.geometry = new THREE.BoxGeometry().translate(0, 0, 8);
    await picture(o);
    expect(now.drawn).toBe(away + 1);
  });
  it('releases a departed district promptly and keeps a street outside the field of view', async () => {
    const { picture, held, it: now } = drawn(1);
    const scene = new THREE.Scene(), district = new THREE.Group(), stall = box(), street = box();
    district.add(stall);
    scene.add(district, street);
    for (let i = 0; i < 20; i++) await picture(stall);
    for (let i = 0; i < 60; i++) await picture(street);
    expect(held()).toBe(2);
    scene.remove(district);
    for (let i = 0; i < 60; i++) await picture(street);
    expect(held()).toBe(1);
    scene.add(district);
    const before = now.drawn;
    await picture(stall);
    expect(now.drawn).toBe(before + 1);
    expect(held()).toBe(2);
  });
  it('hides what is always on its way in a room of its own, and shows it again', async () => {
    const run = async (roomy: boolean): Promise<[hidden: number, back: number]> => {
      const { it: now, picture } = drawn(1), o = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3); if (roomy) staysIn(o, new THREE.Box3(new THREE.Vector3(-2, -2, -14), new THREE.Vector3(2, 2, -8))); let t = 0;
      const goes = async (n: number): Promise<number> => { const was = now.drawn; for (let i = 0; i < n; i++) { o.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, Math.sin(t++), -10)); o.instanceMatrix.needsUpdate = true; await picture(o); } return now.drawn - was; };
      await goes(20); now.far = 0; await goes(40); const hidden = await goes(10); now.far = 1; return [hidden, await goes(20)];
    };
    expect((await run(false))[0]).toBe(10); const [hidden, back] = await run(true); expect(hidden).toBe(0); expect(back).toBeGreaterThan(15);
  });
});
