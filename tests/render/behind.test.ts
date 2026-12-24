import * as THREE from 'three/webgpu';
import { describe, expect, it, vi } from 'vitest';
import { bounds, Seen } from '../../src/render/behind';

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
});
