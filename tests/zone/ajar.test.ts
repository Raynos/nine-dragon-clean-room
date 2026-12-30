import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { indoors } from '../../src/districts/dragon-gate/indoors';
import { Shape } from '../../src/look/parts/shape';
import { front } from '../../src/zone/rooms/front';

it('shows the three chalk marks at Second Water and lets light out only through the gap', () => {
  const card = indoors.find(c => c.id === 'second-water')!;
  expect(card.front!.hidden).toBe(true);
  const s = new Shape();
  front(s, card.front!);
  const g = s.build(), m = new Mesh(g, new MeshBasicMaterial());
  const across = (x: number, y: number) => {
    const ray = new Raycaster(new Vector3(x,y,1), new Vector3(0,0,-1));
    const i = ray.intersectObject(m)[0]!.face!.a;
    return { plain: g.getAttribute('aSurf').getX(i) === 1, light: g.getAttribute('aSurf').getZ(i), tint: g.getAttribute('aTint').getX(i) };
  };
  const gap = Array.from({ length: 112 }, (_, i) => across(-.555 + i * .01, 1.5)).filter(c => c.light > 0);
  expect(gap.length).toBeGreaterThanOrEqual(4);
  expect(gap.length).toBeLessThanOrEqual(12);
  let pale = false, marks = 0;
  for (let i = -200; i < 190; ++i) {
    const p = across(i / 1000,1.32);
    const chalk = p.plain && p.tint > .26 && p.light === 0;
    if (chalk && !pale) ++marks;
    pale = chalk;
  }
  expect(marks).toBe(3);
  g.dispose();
  m.material.dispose();
});
