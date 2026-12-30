import { expect, it } from 'vitest';
import { FLOOR, HOUSES, PLAN } from '../../src/districts/dragon-gate/plan';
import { paneMesh } from '../../src/look/parts/panes';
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

it('fixes a projecting frame around each edge of the tea-house glass, under the grille', () => {
  const street = streetShapes(PLAN).look.shapes[PLAN.id]!;
  const p = street.panes.find(({at:[x,y,z],right:[u]}) =>
    x > -17.9 && x < -10.5 && y > 253 && y < 259 && u > .99 && Math.abs(z - 97.7) < .04)!;
  const [x,y,z] = p.at, ends = new Set<string>();
  street.each((...points) => {
    for (const [a,b,c] of points) {
      if (c - z < .024 || c - z > .057) continue;
      const left = a < x-.02 && a > x-.05, right = a > x+p.wide+.02 && a < x+p.wide+.05;
      const low = b < y-.02 && b > y-.05, high = b > y+p.tall+.02 && b < y+p.tall+.05;
      if ((left || right) && (low || high)) ends.add((left ? 'left' : 'right') + (low ? ' foot' : ' head'));
    }
  });
  expect([...ends].sort()).toEqual(['left foot','left head','right foot','right head']);
});

it('keeps the residents and unlit rooms in their own windows when a street streams back in another order', () => {
  const { panes } = streetShapes(PLAN).look.shapes[PLAN.id]!;
  const read = (items: typeof panes) => {
    const g = paneMesh(items), home = g.getAttribute('aHome');
    expect(home?.normalized).toBe(true);
    expect(home.array).toBeInstanceOf(Uint8Array);
    const data = items.map((p, i) => {
      const a = i * 4;
      const key = (n: number) => [home.getX(n), home.getY(n), home.getZ(n), home.getW(n)];
      for (let j = 1; j < 4; j++) expect(key(a + j)).toEqual(key(a));
      expect(Math.abs(home.getY(a) - (p.who ?? 0))).toBeLessThan(.002);
      return key(a);
    });
    g.dispose();
    return data;
  };
  const first = read(panes);
  expect(read([...panes].reverse()).reverse()).toEqual(first);
  const dark = new Set<string>();
  let people = 0;
  panes.forEach((p, i) => {
    if (!p.lit) dark.add(first[i]!.join(','));
    if (p.who !== undefined) {
      expect(p.lit).toBeGreaterThan(0);
      expect(p.room).toBeLessThan(8);
      people++;
    }
  });
  expect(dark.size).toBeGreaterThan(90);
  expect(people).toBe(15);
});
