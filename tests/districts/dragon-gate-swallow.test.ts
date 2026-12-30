import { Vector3 } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { Kites } from '../../src/districts/dragon-gate/kites';
import type { KitePose, Silk } from '../../src/zone/neighbourhood/dragon-gate/silk';

const eye = { x: -8, y: 252, z: 113 };
function pose(silk: Silk): KitePose {
  const size = .84, at = new Vector3(-13.16, 252.16 - size * .51, silk === 'red' ? 112.19 : 113.81);
  const tail = Array.from({ length: 10 }, (_, i) => at.clone().add(new Vector3(0, -size * (.51 + 1.3 * i / 9), 0)));
  return { silk, at, size, right: { x: 0, y: 0, z: -1 }, up: { x: 0, y: 1, z: 0 },
    normal: { x: 1, y: 0, z: 0 }, phase: .3, flutter: .015, home: true, held: false, tail };
}

it.each([true, false])('fits the peg, tails and canopy contact in one indexed draw, phone %s', phone => {
  const k = new Kites(phone), red = pose('red'), jade = pose('jade');
  const { mesh } = k, g = mesh.geometry, pos = g.getAttribute('position');
  expect(mesh.visible).toBe(false);
  k.draw(.01, [jade, red], eye, false);
  expect(mesh.visible).toBe(true);
  expect(g.groups).toHaveLength(0);
  expect(g.index!.count / 3).toBeLessThan(phone ? 3600 : 6900);
  expect(Math.max(...Array.from(g.index!.array))).toBeLessThan(pos.count);
  const uv = g.getAttribute('uv');
  for (const a of Object.values(g.attributes)) {
    expect(a.count).toBe(pos.count);
    expect(Array.from(a.array).every(Number.isFinite)).toBe(true);
  }
  expect(Array.from(uv.array).every(n => n >= 0 && n <= 1)).toBe(true);
  const near = (q: Vector3): number => {
    let d = Infinity;
    const p = new Vector3();
    for (let i = 0; i < pos.count; ++i) d = Math.min(d, p.fromBufferAttribute(pos, i).add(mesh.position).distanceTo(q));
    return d;
  };
  for (const bird of [jade, red]) {
    expect(near(new Vector3().copy(bird.at).addScaledVector(bird.up, .51 * bird.size))).toBeLessThan(.006);
    for (const p of bird.tail) expect(near(new Vector3().copy(p))).toBeLessThan(.007);
  }
  g.computeBoundingBox();
  const b = g.boundingBox!.clone().translate(mesh.position);
  expect(b.min.z).toBeGreaterThan(111.52);
  expect(b.min.z).toBeLessThan(111.58);
  expect(b.max.z).toBeLessThan(114.48);
  expect(b.max.z).toBeGreaterThan(114.42);
  expect(b.min.x).toBeGreaterThan(-13.27);
  expect(b.max.x).toBeLessThan(-13.01);
  const before = pos.array.slice();
  jade.held = true; jade.home = false; jade.phase += 2; jade.flutter = -.17;
  jade.tail[9]!.x += .27; red.size = 0;
  k.draw(.05, [red, jade], eye, false);
  expect(g.getAttribute('position')).toBe(pos);
  expect(g.drawRange.count).toBe(g.index!.count / 2);
  expect(near(new Vector3().copy(jade.tail[9]!))).toBeLessThan(.007);
  expect(before.some((v, i) => Math.abs(v - pos.array[i]!) > .04)).toBe(true);
  k.draw(.05, [jade], eye, true); expect(mesh.visible).toBe(false);
  k.draw(.05, [], eye, false); expect(mesh.visible).toBe(false);
  k.dispose();
});

it('survives a town survey without canvas paths and releases paper, mesh and material together', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
  vi.stubGlobal('Path2D', undefined);
  try {
    const k = new Kites(false), old = vi.fn();
    k.draw(.016, [pose('red')], eye, false);
    k.mesh.geometry.addEventListener('dispose', old);
    k.mesh.material.addEventListener('dispose', old);
    k.mesh.material.map!.addEventListener('dispose', old);
    k.dispose();
    expect(old).toHaveBeenCalledTimes(3);
  } finally { vi.unstubAllGlobals(); }
});
