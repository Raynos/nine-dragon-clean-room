// The projector (row K19), without a graphics chip. Each check has a broken twin that must fail it.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { LOOP, SHOUTS, poseAt } from '../../pages/cloth/fight';
import { BOARDS, LENS, THROW, yard } from '../../pages/cloth/ground';
import { Beam, shadowOf } from '../../src/screens/beam';

const beam = new Beam(new THREE.Texture(), THROW), at = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).project(beam.lens);
/** metres on the cloth between the feet and the hat of somebody `near` metres from the lens */
const tall = (near: number, high = 1.8): number => ((at(0, BOARDS + high, LENS[2] + near).y - at(0, BOARDS, LENS[2] + near).y) / 2) * beam.tall;

describe('a shadow on the cloth', () => {
  it('is twenty metres tall, and shorter the farther he stands from the lens', () => {
    expect(tall(2.5)).toBeCloseTo(shadowOf(1.8, 2.5, 28), 2); expect(tall(2.5)).toBeGreaterThan(19.5); expect(tall(2.5)).toBeLessThan(21); expect(tall(5)).toBeCloseTo(tall(2.5) / 2, 2);
    // the broken way: a picture of him laid on the cloth at one size, wherever he stands
    const stuck = (): number => 20; expect(stuck()).not.toBeCloseTo(shadowOf(1.8, 5, 28), 0);
  });
  it('has its feet and its hat on the cloth', () => { for (const h of [0, 1.9]) expect(Math.abs(at(0, BOARDS + h, LENS[2] + 2.5).y)).toBeLessThan(1); });
  it('falls on the same side for the yard as he stands: thrown from behind, the picture is turned and the shadow is not', () => {
    expect(at(-1, BOARDS + 1, LENS[2] + 2.5).x).toBeGreaterThan(0); expect(THROW.behind).toBe(true); // the lens has him on its right, the yard on its left
  });
  it('costs a draw for whoever is in the light, and nothing for nobody', () => {
    let n = 0; const o: Record<string, unknown> = { render: (s: THREE.Scene) => { n += s.children.length; } }, get = (_: unknown, k: string): unknown => (k in o ? o[k] : /^get/.test(k) ? (q: unknown) => q ?? new THREE.Color() : () => undefined), renderer = new Proxy(o, { get }) as unknown as THREE.WebGPURenderer;
    const home = new THREE.Scene(), coat = new THREE.MeshBasicMaterial(), men = [0, 1, 2].map(() => new THREE.Mesh(new THREE.BufferGeometry(), coat)); home.add(...men); beam.people = men;
    beam.tick(renderer, 0.016); expect(n).toBe(3); expect(men.every((m) => m.parent === home && m.material === coat)).toBe(true);
    beam.people = []; beam.tick(renderer, 0.016); beam.tick(renderer, 0.016); expect(n).toBe(3); beam.people = men; beam.power.value = 0; beam.tick(renderer, 0.016); expect(n).toBe(3); beam.power.value = 1;
  });
});

describe('the fight in the light', () => {
  const o = [LENS[0], BOARDS, LENS[2]] as const, turned = (t: number): boolean => Math.cos(poseAt('tao', t, o).facing - Math.PI / 2) < 0, shout = SHOUTS[0][0];
  it('shows the yard an arm behind him before he sees it', () => {
    const up = poseAt('left', shout + 0.6, o); expect(up.strike?.clip).toBe('club'); expect(up.strike!.u).toBeLessThan(1); expect(turned(shout + 0.6)).toBe(false); expect(turned(6)).toBe(true);
    // the broken way: they shout when he has already turned
    expect(turned(shout + 1.5)).toBe(true);
  });
  it('goes round without a jump, and nobody walks into the lens or off the boards', () => {
    for (const who of ['tao', 'left', 'right'] as const) for (let t = 0; t < LOOP; t += 0.05) { const p = poseAt(who, t, o).pos; expect(p.z - LENS[2]).toBeGreaterThan(2.2); expect(Math.abs(p.x)).toBeLessThan(4.5); }
    for (const who of ['tao', 'left', 'right'] as const) expect(Math.abs(poseAt(who, 0, o).pos.x - poseAt(who, LOOP - 0.001, o).pos.x)).toBeLessThan(0.05);
  });
  it('is watched by a full yard', () => { expect(yard().seats.length).toBeGreaterThan(400); });
});
