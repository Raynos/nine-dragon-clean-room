// Two suns never draw their shadow in one picture when one of them may wait, and what nobody would see throws none (src/draw/shade-turns.ts)
import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { atOnce, BODY, inTurns, shaderNext, ShadeInTurns, tooSmall } from '../../src/draw/shade-turns';

const lamp = (): { sun: THREE.DirectionalLight; shade: ShadeInTurns; draws: () => number } => {
  const sun = new THREE.DirectionalLight(); sun.shadow.autoUpdate = false; const shade = new ShadeInTurns(sun); let n = 0;
  (shade as unknown as { updateShadow(): void }).updateShadow = () => { n++; }; return { sun, shade, draws: () => n };
};
const picture = (frameId: number): THREE.NodeFrame => ({ frameId, renderer: { _precompilationState: null }, camera: new THREE.PerspectiveCamera() }) as unknown as THREE.NodeFrame;

it('draws one map in a picture, and the other one in the next', () => {
  const a = lamp(), b = lamp(); inTurns(a.sun); inTurns(b.sun); for (const s of [a, b]) s.shade.updateBefore(picture(1)); expect([a.draws(), b.draws()]).toEqual([1, 0]);
  for (const s of [a, b]) s.shade.updateBefore(picture(2)); expect([a.draws(), b.draws()]).toEqual([1, 1]);
});
it('lets nobody wait who asks for it at once', () => {
  const a = lamp(), b = lamp(), c = lamp(); inTurns(a.sun); inTurns(b.sun); atOnce(b.sun); c.sun.shadow.needsUpdate = true; for (const s of [a, b, c]) s.shade.updateBefore(picture(11)); expect([a.draws(), b.draws(), c.draws()]).toEqual([1, 1, 1]);
});
it('leaves out what is small and far off, and never what holds many things in one', () => {
  const eye = new THREE.Vector3(), at = (o: THREE.Object3D, x: number, k = 1): THREE.Object3D => { o.position.set(x, 0, 0); o.scale.setScalar(k); o.updateMatrixWorld(); return o; }, ball = (r: number): THREE.Mesh => { const g = new THREE.SphereGeometry(r); g.computeBoundingSphere(); return new THREE.Mesh(g); };
  expect(tooSmall(at(ball(.3), 10), eye)).toBe(false); expect(tooSmall(at(ball(.3), 30), eye)).toBe(true); expect(tooSmall(at(ball(.3), 30, 3), eye)).toBe(false); expect(tooSmall(at(ball(2), 60), eye)).toBe(false);
  const many = new THREE.InstancedMesh(ball(.1).geometry, new THREE.MeshBasicMaterial(), 4); expect(tooSmall(at(many, 60), eye)).toBe(false); expect(tooSmall(at(new THREE.Mesh(new THREE.BufferGeometry()), 60), eye)).toBe(false);
});
it('gives a body its shadow near him and none far off', () => {
  const body = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()), eye = new THREE.Vector3(); for (const [x, out] of [[BODY - 1, false], [BODY + 1, true]] as const) { body.position.set(x, 0, 0); body.updateMatrixWorld(); expect(tooSmall(body, eye)).toBe(out); }
});

it('keeps only optional maps out of the picture promised to a shader, then drains both suns', () => {
  const a = lamp(), b = lamp(), c = lamp(), frame = picture(61);
  const renderer = frame.renderer as THREE.WebGPURenderer;
  shaderNext(renderer);
  inTurns(a.sun); inTurns(b.sun); atOnce(c.sun);
  for (const s of [a, b, c]) s.shade.updateBefore(frame);
  expect([a.draws(), b.draws(), c.draws()]).toEqual([0, 0, 1]);
  frame.frameId++;
  for (const s of [a, b]) s.shade.updateBefore(frame);
  expect([a.draws(), b.draws()]).toEqual([1, 0]);
  frame.frameId++;
  for (const s of [a, b]) s.shade.updateBefore(frame);
  expect([a.draws(), b.draws()]).toEqual([1, 1]);
});

it('forgets a shader turn after a picture with no map due', () => {
  const a = lamp(), frame = picture(71);
  shaderNext(frame.renderer as THREE.WebGPURenderer);
  a.shade.updateBefore(frame);
  frame.frameId++;
  inTurns(a.sun);
  a.shade.updateBefore(frame);
  expect(a.draws()).toBe(1);
});
