import type { Mesh } from 'three/webgpu';
import { expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { detailTextures, LAYER } from '../../src/hero/textures';

it.each(['hero', 'heroPhone', 'npc'] as const)('keeps the nail and joint on each finger in the %s cut', tier => {
  const actor = create(HIM.params,HIM.seed,tier);
  const g = (actor.meshes.find(m=>m.name==='skin') as Mesh).geometry;
  const arc = g.getAttribute('uv1'), uv = g.getAttribute('uv');
  let palm = 0, tips = 0, folds = 0;
  for (let i=0;i<arc.count;i++) {
    if (arc.getX(i)>-.2) continue;
    const u = uv.getX(i)*20, v = uv.getY(i)*20;
    if (arc.getX(i)>-.6) {
      palm++;
      expect(u).toBeGreaterThan(.63);
      expect(u).toBeLessThan(.98);
    } else {
      if (arc.getY(i)<.36 && arc.getX(i)<-2.65) tips++;
      if (tier==='npc') continue;
      expect(u).toBeGreaterThan(.03);
      expect(u).toBeLessThan(.6);
      if (Math.abs(arc.getY(i)-1)<1e-5) {
        folds++;
        expect(v).toBeCloseTo(.49,4);
      }
    }
    expect(v).toBeGreaterThan(.02);
    expect(v).toBeLessThan(.98);
  }
  expect(tips).toBeGreaterThan(10);
  if (tier==='npc') expect(palm).toBe(0);
  else {
    expect(folds).toBeGreaterThan(60);
    expect(palm).toBeGreaterThan(150);
  }
});

it('recesses both folds and polishes the pad in the same skin sample', () => {
  const image = detailTextures().image;
  const strip = (y: number, c: number) => {
    let sum = 0;
    for (let x=70;x<88;x++) sum += image.data![4*((LAYER.hand*256+y)*256+x)+c]!;
    return sum/18;
  };
  const between = strip(104,2);
  expect(strip(72,2)).toBeLessThan(between-65);
  expect(strip(125,2)).toBeLessThan(between-65);
  expect(strip(196,3)).toBeGreaterThan(strip(104,3)+26);
});
