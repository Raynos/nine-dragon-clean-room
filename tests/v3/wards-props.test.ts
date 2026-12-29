import { Scene, type Mesh } from 'three/webgpu';
import { expect, it } from 'vitest';
import { CRATES, H } from '../../src/districts/ring-above/where';
import { STEP } from '../../src/districts/white-wards/where';
import { Shape } from '../../src/look/parts/shape';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { cabinet, cloth, linen, stitches } from '../../src/zone/neighbourhood/white-wards/linen';
import { anchor, crown, gaskets, latch, rope, ticket, valve } from '../../src/zone/neighbourhood/white-wards/signs';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

it('runs along both cords, over one five-step rise between adjoining clips', () => {
  const s = new Shape();
  for (const back of [false, true]) {
    rope(s, back);
    for (let i = back ? 3 : 5; i < (back ? 7 : 10); i++) {
      const a = anchor(i, back), b = anchor(i + 1, back);
      expect(b.y - a.y).toBeCloseTo(STEP);
      for (const u of [0, .31, .85, 1]) {
        const q = ticket(i + u, back);
        for (const axis of ['x','y','z'] as const) expect(q[axis]).toBeCloseTo(a[axis] + (b[axis] - a[axis]) * u);
      }
    }
  }
  gaskets(s); valve(s); latch(s);
  expect(s.lamps).toEqual([]);
  expect(s.triangles).toBeLessThan(6500);
});

it('keeps the cabinet on the approved end of the meter counter, behind the front', () => {
  const s = new Shape();
  cabinet(s);
  let outside = 0;
  s.each((...tri) => {
    for (const [x,y,z] of tri)
      if (22.315 + x < 22.029 || 22.315 + x > 22.601 || y < -.001 || z > .001 || z < -.15) outside++;
  });
  expect(outside).toBe(0);
});

it('reverses the long stitch on the second tag and leaves the climbable tops exposed', () => {
  for (const back of [false, true]) {
    const s = new Shape();
    stitches(s, back);
    let x = 0;
    s.each((...tri) => { for (const [u,h] of tri) if (h > .17) x = u; });
    expect(x * (back ? -1 : 1)).toBeGreaterThan(.06);
  }
  const s = new Shape();
  crown(s);
  let inside = 0, lip = 0, nearest = Infinity;
  s.each((...tri) => {
    for (const [x,y,z] of tri) for (const [u,w,h,a,b] of CRATES)
      if (Math.abs(x-u) < w-.08 && Math.abs(y-H-h) < .075 && z > a+.08 && z < b-.08) inside++;
    for (const [x,y,z] of tri) if (y > H + 4.8) {
      // The roof in bay 33 ends 5.7 m out from its own frontage.
      const a = Math.PI / 12;
      const local = 20.9 - (20.9-z) * Math.cos(a) + x * Math.sin(a);
      nearest = Math.min(nearest, local + 5.7);
      lip++;
    }
  });
  expect(inside).toBe(0);
  expect(lip).toBeGreaterThan(100);
  expect(nearest).toBeGreaterThan(.65);
  cloth(s);
  expect(s.lamps).toEqual([]);
  expect(s.triangles).toBeLessThan(8000);
});

it('releases only its own linen and the spare hand bell, including after a second visit', async () => {
  const visit = new SaveShelf('red-door').visit(), scene = new Scene(), life = streetLife(visit);
  for (let i = 0; i < 2; i++) {
    const display = new Scenery({ visit, game: { scene }, near: () => true } as unknown as Zone, life);
    linen(display);
    await display.ready();
    expect(scene.getObjectByName('Spare hand bell')).toBeDefined();
    const mesh = scene.getObjectByName('Old siding')!.children[0] as Mesh;
    const p = mesh.geometry.getAttribute('position');
    const rails = Array.from({length: p.count}, (_, i) => i).filter(i => p.getY(i) < .1);
    expect(Math.min(...rails.map(i => p.getY(i)))).toBeCloseTo(.025);
    expect(Math.max(...rails.map(i => p.getY(i)))).toBeCloseTo(.046);
    display.end();
    expect(scene.children).toHaveLength(0);
  }
});
