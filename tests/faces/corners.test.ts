import { readFileSync } from 'node:fs';
import { Mesh, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { Eyes } from '../../src/faces/eyes';
import type { HeadFile } from '../../src/faces/file';

it.each(['ho', 'officer', 'ren-tao', 'second-girl'])('fits a rounded corneal apex on %s without swelling the white of the eye', who => {
  const file = JSON.parse(readFileSync(new URL('../../src/faces/heads/' + who + '/head.json', import.meta.url), 'utf8')) as HeadFile;
  const eye = new Eyes(file, 'close').group.children[0] as Mesh;
  const p = eye.geometry.getAttribute('position');
  const apex = p.getZ(0) * 1000, lateral = p.getX(33) * 1000;
  const sag = apex - p.getZ(33) * 1000;
  // Radius of the osculating circle at the first ring, in millimetres.
  const radius = (lateral ** 2 + sag ** 2) / (2 * sag);
  expect(radius).toBeGreaterThan(7.6);
  expect(radius).toBeLessThan(8.14);
  expect(apex - file.radius).toBeGreaterThan(.45);
  expect(apex - file.radius).toBeLessThan(.95);
  for (let i = 0; i < p.count; i += 33) {
    const at = new Vector3().fromBufferAttribute(p, i).multiplyScalar(1000);
    if (Math.abs(at.x) > 5.9) expect(at.length()).toBeCloseTo(file.radius, 4);
  }
});

it.each(['ho', 'officer', 'ren-tao', 'second-girl', 'watchman', 'roofer'])('both %s tear ducts round into the whites without an exposed cut edge', who => {
  const file = JSON.parse(readFileSync(new URL('../../src/faces/heads/' + who + '/head.json', import.meta.url), 'utf8')) as HeadFile;
  for (const cut of ['close', 'play'] as const) {
    const eyes = new Eyes(file, cut);
    const corners = eyes.group.children.filter((o): o is Mesh => o instanceof Mesh && o.material.name === 'head: corner of the eye');
    expect(corners).toHaveLength(2);
    corners.forEach((o, i) => {
      const ball = new Vector3(...file.eyes[i]!);
      const points = o.geometry.getAttribute('position'), rows = cut === 'close' ? 7 : 3;
      const at = (i: number) => new Vector3().fromBufferAttribute(points, i).multiplyScalar(1000).sub(ball);
      const edge = Array.from({ length: rows }, (_, j) => at(points.count - rows + j));
      const middle = edge[rows >> 1]!;
      // Recede under the curved eyeball by more than the mesh chord error
      // of the coarser cut. The pale fold bows inward between the lids.
      for (const p of edge) expect(p.length()).toBeLessThan(file.radius - .43);
      expect(Math.abs(middle.x)).toBeGreaterThan(6.2);
      expect(Math.abs(middle.x)).toBeLessThan(Math.min(Math.abs(edge[0]!.x), Math.abs(edge[rows - 1]!.x)) - .22);
    });
  }
});
