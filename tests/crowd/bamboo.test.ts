import { expect, it } from 'vitest';
import { Things } from '../../src/crowd/things';
import { bow } from '../../src/crowd/yoke';

it('weaves both carriers in the existing pole draw and seats the ties on the bowed ends', () => {
  const things = new Things(2);
  const mesh = things.meshes.find(m => m.name === 'pole')!;
  const { position: p, aCol: c } = mesh.geometry.attributes;
  expect(mesh.material).toBe(things.material);
  expect(p.count / 3).toBeLessThan(9000);
  // There must be stems below the visible heads, meeting the packing leaves.
  for (const [x, z] of [[0, 0], [.12, .03], [-.05, .12], [-.12, -.03], [.04, -.12]]) {
    let stems = 0;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < -.714 && p.getY(i) > -.732 && c.getY(i) > c.getX(i) && Math.hypot(p.getX(i) - x, p.getZ(i) - .74 - z) < .016) stems++;
    }
    expect(stems).toBeGreaterThan(8);
  }
  for (const end of [-.74, .74]) {
    const shades = new Set<number>(), courses = new Set<number>();
    const stays = new Set<number>();
    let binding = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), radial = Math.hypot(x, z - end);
      if (radial > .142 && radial < .225 && y > -.89 && y < -.73) {
        shades.add(Math.round(c.getX(i) * 1000));
        courses.add(Math.round(y * 1000));
      }
      if (Math.abs(z - end) < .019 && y + bow(z) > .017) binding++;
      const a = Math.atan2(x, z - end) - .4;
      if (radial > .216 && y > -.723 && y < -.716 && Math.cos(9 * a) > .92) stays.add((9 + Math.round(9 * a / (2 * Math.PI))) % 9);
    }
    expect(courses.size).toBeGreaterThan(16);
    expect(shades.size).toBeGreaterThan(60);
    expect(binding).toBeGreaterThan(5);
    expect(stays.size).toBe(9);
  }
});
