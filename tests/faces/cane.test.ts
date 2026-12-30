import { readFileSync } from 'node:fs';
import { Matrix4, Texture, Vector3, Vector4 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Cane, HAT, WHOLE, drops, hatGeometry, hatMaterial, sliceGeometry } from '../../src/faces/hat';

it('uses a single filtered weave, including the piece Zhen cuts away', () => {
  for (const [suffix, n, levels] of [['-half', 512, 10], ['', 1024, 11]] as const) {
    const packed = new Uint8Array(readFileSync(new URL('../../src/faces/heads/ren-tao/cane' + suffix + '.ktx2', import.meta.url)));
    // UASTC stays at most one byte per pixel before its mip chain.
    expect(packed.length).toBeLessThan(n*n * 4/3 + 4096);
    const file = new DataView(packed.buffer);
    expect([20, 24, 40].map(i => file.getUint32(i, true))).toEqual([n, n, levels]);
  }
  for (const g of [hatGeometry(HAT), hatGeometry(WHOLE, 'far'), sliceGeometry(HAT)]) {
    const a = g.getAttribute('position');
    for (let i = 0; i < a.count; i++) {
      if (g.getAttribute('kind').getX(i) !== 0) continue;
      if (Math.hypot(a.getX(i), a.getZ(i)) >= .24) throw Error('weave wraps');
    }
    g.dispose();
  }
  const mat = hatMaterial(HAT, new Cane(0).wet, new Texture());
  expect(mat.normalNode).toBeTruthy();
  expect(mat.clearcoatNormalNode).toBeTruthy();
  mat.dispose();
});

it('keeps film lighting until play starts, warms every mesh once and never draws beads on a dry day', () => {
  const hat = new Cane(.62), coat = new Vector4(0, 0, 0, 0), water = coat.clone();
  const cut = drops(HAT), whole = drops(WHOLE);
  hat.beads.push(cut, whole);
  const today = { wet: { value: .62 }, drops: { value: 1 } };
  expect(hat.wet.value).toBe(.62);
  hat.rain(water, coat, today, false);
  expect(cut.visible && whole.visible).toBe(true);
  expect(cut.count).toBeGreaterThan(0);
  expect(hat.wet.value).toBe(0);
  hat.rain(water, coat, today, true);
  expect(cut.visible || whole.visible).toBe(false);
  expect(today.drops.value).toBe(0);
  const dry = today.wet.value;
  water.set(1, 1, 1, 6);
  coat.set(.4, .8, 1, 6);
  hat.rain(water, coat, today, true);
  expect(hat.wet.value).toBe(1);
  expect(today.wet.value).toBeGreaterThan(dry);
  expect(today.wet.value).toBeLessThan(coat.y);
  expect(today.drops.value).toBeGreaterThan(0);
  expect(cut.visible && whole.visible).toBe(true);
  expect(whole.count).toBeLessThan(60);
  const sectors = new Set(), m = new Matrix4(), p = new Vector3();
  for (let i = 0; i < whole.count; i++) {
    whole.getMatrixAt(i, m); p.setFromMatrixPosition(m);
    sectors.add(Math.floor(8 + Math.atan2(p.x, p.z) * 8 / Math.PI));
  }
  expect(sectors.size).toBe(16);
});
