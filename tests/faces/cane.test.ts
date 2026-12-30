import { readFileSync } from 'node:fs';
import { Matrix4, Texture, Vector3, Vector4 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Cane, HAT, WHOLE, drops, hatGeometry, hatMaterial, sliceGeometry, tuck } from '../../src/faces/hat';
import { geometry, type Head, type HeadFile } from '../../src/faces/file';

it('tucks the courier’s roots under the winding at every size without pulling the brows or loose ends', () => {
  const read = (name: string) => readFileSync(new URL('../../src/faces/heads/ren-tao/' + name, import.meta.url));
  const file = JSON.parse(read('head.json').toString()) as HeadFile;
  const data = Object.fromEntries(['play', 'far', 'close', 'hair'].map(key => [key, new Uint8Array(read(key + '.bin')).buffer]));
  const head = { file, data } as unknown as Head;
  const hat = { up: .05, back: -.078, tilt: .05 }, c = Math.cos(hat.tilt), s = Math.sin(hat.tilt);
  for (const part of ['hair play', 'hair far', 'hair']) {
    const hair = geometry(head, part, false), p = hair.getAttribute('position'), before = p.clone();
    tuck(hair, hat);
    let under = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) - hat.up, z = p.getZ(i) - hat.back, h = y * c + z * s;
      if (h >= .002 && (x / .071) ** 2 + ((z * c - y * s) / .094) ** 2 > 1) throw Error(part + ' through the band');
      if (before.getX(i) !== x || before.getY(i) !== p.getY(i) || before.getZ(i) !== p.getZ(i)) {
        if (before.getY(i) < .03) throw Error('pulled a loose end or brow');
        under++;
      }
    }
    expect(under).toBeGreaterThan(26);
    expect(under).toBeLessThan(p.count * .15);
    hair.dispose();
  }
});

it('supports both crowns on the same oval winding without breaking through the upper weave or cut', () => {
  for (const size of ['close', 'play', 'far'] as const) for (const h of [HAT, WHOLE]) {
    const g = hatGeometry(h, size), p = g.getAttribute('position'), kind = g.getAttribute('kind');
    const contacts = new Set<number>(), braces = new Set<number>();
    let rx = 0, rz = 0, count = 0;
    for (let i = 0; i < p.count; i++) {
      if (kind.getX(i) < 5) continue;
      ++count;
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
      const gap = h.rise * (1 - r / h.radius) + .010 * Math.sin(Math.PI * r / h.radius) - y;
      if (gap < .001 || r > h.radius - h.deep - .04 || y < -.006) throw Error('head ring through the cane');
      if (gap < .0022) {
        const turn = Math.floor((Math.atan2(x, z) / (Math.PI * 2) + 1) * 8 + .25) % 8;
        if (kind.getX(i) === 6) braces.add(turn);
        else contacts.add(turn);
      }
      if (y < .014) { rx = Math.max(rx, Math.abs(x)); rz = Math.max(rz, Math.abs(z)); }
    }
    expect(contacts.size).toBe(8);
    expect(braces.size).toBe(8);
    expect(rx).toBeCloseTo(.079, 2);
    expect(rz).toBeCloseTo(.102, 2);
    expect(count).toBeLessThan(size === 'close' ? 780 : size === 'play' ? 260 : 120);
    g.dispose();
  }
});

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

it('keeps one glass shader through a worn hat change, with independent droplets', () => {
  const cut = drops(HAT, 150, true), full = drops(WHOLE, 150, true);
  expect(cut.material).toBe(full.material);
  expect(cut.material).not.toBe(drops(HAT).material);
  expect(cut.instanceMatrix).not.toBe(full.instanceMatrix);
  expect(cut.instanceMatrix.array).not.toEqual(full.instanceMatrix.array);
  cut.count = 13;
  expect(full.count).toBe(150);
});
