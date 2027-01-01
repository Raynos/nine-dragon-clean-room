import { expect, it, vi } from 'vitest';
import { MAT } from '../../src/hero/geo';
import { umbrellaGeo } from '../../src/hero/props';
import { UmbrellaFrame } from '../../src/hero/umbrella';

for (const phone of [true, false]) {
  it('updates the moving canopy normals in place and agrees with the full indexed mesh pass', () => {
    const frame = new UmbrellaFrame(.967, phone), g = frame.geometry;
    const reference = g.clone(), normals = g.getAttribute('normal');
    const rebuild = vi.spyOn(g, 'computeVertexNormals');
    reference.setAttribute('position', g.getAttribute('position'));
    for (const open of [.06, .5, .98, 1, 1, .18]) {
      frame.update(.017, open, { x: 5, y: -3.6, z: 7 }, 1.3 * open);
      reference.computeVertexNormals();
      expect(g.getAttribute('normal')).toBe(normals);
      expect(normals.array.every((n, i) => n === reference.getAttribute('normal').array[i])).toBe(true);
    }
    expect(rebuild).not.toHaveBeenCalled();
  });

  it('puts the water-repellent fabric outside and the lining inside', () => {
    const g = umbrellaGeo(1, phone);
    expect(g.nrm[1]).toBeGreaterThan(.5);
    const ends = g.mat.map((m, i) => m === MAT.metal && Math.hypot(g.pos[i * 3], g.pos[i * 3 + 2]) > .881);
    expect(ends.filter(Boolean).length).toBeGreaterThanOrEqual(30);
    expect(g.tris).toBeLessThan(phone ? 1490 : 4100);
  });

  it('bows under a braking dive without lengthening the spokes, then unloads', () => {
    const frame = new UmbrellaFrame(1, phone), at = frame.geometry.getAttribute('position');
    const tip = frame.layout.tip, y = at.getY(tip);
    const length = () => Math.hypot(at.getX(tip), at.getY(tip) - .84, at.getZ(tip));
    const before = length();
    let peak = 0, error = 0;
    for (let i = 0; i < 60; i++) {
      const speed = i < 12 ? -18 - i * .5 : Math.min(-2.6, -24 + 40 * (i - 12) / 60);
      frame.update(1 / 60, 1, { x: 0, y: speed, z: 0 }, 0);
      error = Math.max(error, Math.abs(length() - before));
      if (i < 12) expect(at.getY(tip) - y).toBeLessThan(.03);
      else peak = Math.max(peak, at.getY(tip) - y);
    }
    expect(peak).toBeGreaterThan(.083);
    expect(peak).toBeLessThan(.16);
    expect(error).toBeLessThan(.0001);
    expect(Math.abs(at.getY(tip) - y)).toBeLessThan(.03);
    frame.stow();
    frame.update(.016, 1, { x: 0, y: 5, z: 0 }, 0);
    expect(Math.abs(at.getY(tip) - y)).toBeLessThan(.01);
  });

  it('opens on the moving runner without stretching the shaft or the cloth along a rib', () => {
    const frame = new UmbrellaFrame(1, phone), g = frame.geometry;
    const at = g.getAttribute('position');
    const fixed = at.array.slice(frame.layout.fixed * 3);
    const tip = frame.layout.tip;
    const span = () => Math.hypot(at.getX(tip), at.getY(tip) - .84, at.getZ(tip));
    const before = span(), runner = frame.layout.runner;
    const rail = at.getY(runner);
    const still = { x: 0, y: 0, z: 0 };
    frame.update(.021, .062, still, 0);
    expect(Math.hypot(at.getX(tip), at.getZ(tip))).toBeLessThan(.23);
    expect(at.getY(runner)).toBeLessThan(rail - .29);
    expect(span()).toBeCloseTo(before, 3);
    for (let i = 1; i <= 32; i++) {
      frame.update(.016, i / 32, still, 0);
      expect(span()).toBeCloseTo(before, 3);
    }
    expect(at.getY(runner)).toBeCloseTo(rail, 4);
    expect(at.array.slice(frame.layout.fixed * 3)).toEqual(fixed);
    expect(Math.hypot(at.getX(tip), at.getZ(tip))).toBeCloseTo(.88, 2);
    const y = at.getY(tip);
    for (let i = 0; i < 16; i++) frame.update(.016, 1, { x: 5, y: 3.5, z: 3 }, 1.25);
    expect(Math.abs(at.getY(tip) - y)).toBeGreaterThan(.004);
    expect(Math.abs(at.getY(tip) - y)).toBeLessThan(.075);
    expect(g.getAttribute('normal').array.every(Number.isFinite)).toBe(true);
    expect(at.array.slice(frame.layout.fixed * 3)).toEqual(fixed);
  });
}
