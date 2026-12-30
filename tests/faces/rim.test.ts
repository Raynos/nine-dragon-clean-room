import { readFileSync } from 'node:fs';
import { Mesh, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { Eyes } from '../../src/faces/eyes';
import type { HeadFile } from '../../src/faces/file';

const poured = (who: string) => JSON.parse(readFileSync(new URL('../../src/faces/heads/' + who + '/head.json', import.meta.url), 'utf8')) as HeadFile;
const wet = (eyes: Eyes) => eyes.group.children.filter((o): o is Mesh => o instanceof Mesh && o.material.name === 'head: tears');

it.each(['ho', 'officer', 'porter', 'ren-tao', 'second-girl', 'su-wan'])('the lower rim joins %s’s actual lids to the globe', who => {
  const file = poured(who);
  for (const size of ['close', 'play'] as const) {
    const eyes = new Eyes(file, size);
    expect(wet(eyes)).toHaveLength(2);
    wet(eyes).forEach((piece, i) => {
      const eye = new Vector3(...file.eyes[i]), lower = file.lids[i ? 1 : 3];
      const p = piece.geometry.getAttribute('position'), mid = new Vector3(...lower[lower.length >> 1]);
      const points = Array.from({ length: p.count }, (_, j) => new Vector3().fromBufferAttribute(p, j).multiplyScalar(1000));
      expect(Math.min(...points.map(v => v.distanceTo(mid)))).toBeLessThan(.57);
      expect(Math.min(...points.map(v => v.distanceTo(eye)))).toBeLessThan(file.radius - .26);
      expect(piece.geometry.index!.count / 3).toBeLessThanOrEqual(size === 'play' ? 48 : 280);
    });
  }
  expect(wet(new Eyes(file, 'far'))).toHaveLength(0);
});

it('raises the rim with the cheek, including the fitted lower lids of both car speakers', () => {
  const squint = { eyeSquintRight: .57 };
  for (const name of ['ho', 'officer', 'ren-tao', 'porter']) {
    const eyes = new Eyes(poured(name), 'play');
    const paired = name === 'ho' || name === 'officer';
    eyes.close(0, 0, squint, paired);
    const [left, right] = wet(eyes);
    if (paired) {
      expect(left.position.y).toBeCloseTo(.000798, 6);
      expect(left.position.y).toBe(right.position.y);
    } else {
      expect(left.position.y).toBe(0);
      if (name === 'ren-tao') expect(right.position.y).toBeGreaterThan(.0015);
      else expect(right.position.y).toBe(0);
    }
    eyes.close(0, 1);
    expect(left.position.y).toBe(0);
    expect(right.position.y).toBe(0);
    expect(right.position.z).toBeLessThan(-.0005);
    expect(left.position.z).toBe(0);
  }
});
