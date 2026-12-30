import { expect, it } from 'vitest';
import { FLOOR, HOUSES, PLAN } from '../../src/districts/dragon-gate/plan';
import { streetShapes } from '../../src/look/street/look';

it('seats the glass between the solid city wall and the outer grille on all four bearings', () => {
  const { panes } = streetShapes(PLAN).look.shapes[PLAN.id]!;
  const sides = new Set<string>();
  let count = 0;
  for (const [id,[west,east,north,south,roof]] of Object.entries(HOUSES)) {
    const seats: number[] = [];
    for (const p of panes) {
      const [a,y,b] = p.at, [u,,v] = p.right;
      if (y < FLOOR + 3 || y > roof) continue;
      const x = a + u*p.wide/2, z = b + v*p.wide/2;
      // A projecting room has its own walls. Check every opening
      // cut into a flat front against the permanent wall underneath.
      function check(faces: boolean, gap: number, side: string) {
        if (!faces || Math.abs(gap) > .16) return;
        seats.push(gap);
        sides.add(side);
        count++;
      }
      const along = x >= west && x <= east, across = z >= north && z <= south;
      check(u > .97 && along, z - south, 's');
      check(u < -.97 && along, north - z, 'n');
      check(v < -.97 && across, x - east, 'e');
      check(v > .97 && across, west - x, 'w');
    }
    expect(seats.length,id).toBeGreaterThan(0);
    expect(Math.min(...seats),id).toBeGreaterThan(.009);
    expect(Math.max(...seats),id).toBeLessThan(.031);
  }
  expect(sides.size).toBe(4);
  expect(count).toBeGreaterThan(180);
});
