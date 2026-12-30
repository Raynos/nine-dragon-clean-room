import { expect, it } from 'vitest';
import { Block } from '../../src/look/kit/block';
import { KIOSKS, FLOOR } from '../../src/districts/dragon-gate/plan';
import { middle } from '../../src/districts/dragon-gate/square';

it('fits the freight behind the table legs, leaving the kite seller’s place clear', () => {
  const b = new Block();
  middle(b);
  const labels = b.walls.boards.filter(q => q.id === 'carter' && q.at[1] < FLOOR + .7);
  const sites = new Set<number>();
  for (const q of labels) {
    const [x,y,z] = q.at;
    expect(q.glow).toBe(0);
    expect(y).toBeGreaterThan(FLOOR + .05);
    expect(y + q.tall).toBeLessThan(FLOOR + .69);
    const i = KIOSKS.findIndex(([px,pz,turn]) => {
      const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      return [0,q.wide].every(u => {
        const dx = x + u * q.right[0] - px, dz = z + u * q.right[2] - pz;
        return Math.abs(dx * c - dz * s) < 1.5 && Math.abs(dx * s + dz * c) < .94;
      });
    });
    expect(i).toBeGreaterThanOrEqual(0);
    sites.add(i);
  }
  expect(sites.has(1)).toBe(true);
  expect(sites.size).toBeGreaterThanOrEqual(3);
  expect(sites.size).toBeLessThan(KIOSKS.length);
});

it('keeps the stored wares below the counter boards', () => {
  const b = new Block();
  middle(b);
  const g = b.walls.build();
  const v = g.getAttribute('position');
  const crossing: number[] = [];
  for (let j = 0; j < v.count; ++j) {
    if (v.getY(j) <= FLOOR + .705 || v.getY(j) >= FLOOR + .739) continue;
    for (const [px, pz, turn] of KIOSKS) {
      const a = turn * Math.PI / 180, dx = v.getX(j) - px, dz = v.getZ(j) - pz;
      const x = Math.abs(dx * Math.cos(a) - dz * Math.sin(a));
      const z = Math.abs(dx * Math.sin(a) + dz * Math.cos(a));
      if (x < 1.25 && z < .88) crossing.push(j);
    }
  }
  expect(crossing.length).toBe(0);
  g.dispose();
});
