import { expect, it } from 'vitest';
import { CACHES } from '../../src/chapter/finds';
import { cacheModel } from '../../src/cityscape/street-finds';

it('puts each red tag on a different street object within the pickup footprint', () => {
  const shapes = new Set<string>();
  let triangles = 0;
  for (const { id } of CACHES) {
    const mesh = cacheModel(id);
    expect(mesh.pos.every(Number.isFinite) && mesh.nor.every(Number.isFinite),id).toBe(true);
    expect(Math.max(...mesh.idx),id).toBeLessThan(mesh.vertexCount);
    let foot=Infinity, top=0, radius=0;
    for (let i=0; i<mesh.pos.length; i+=3) {
      foot = Math.min(foot, mesh.pos[i+1]);
      top = Math.max(top, mesh.pos[i+1]);
      radius = Math.max(radius, Math.hypot(mesh.pos[i], mesh.pos[i+2]));
    }
    expect(Math.abs(foot),id).toBeLessThan(.003);
    expect(top,id).toBeLessThan(.8);
    expect(radius,id).toBeLessThan(.5);
    shapes.add([radius.toFixed(3),top.toFixed(3),mesh.triangleCount].join('/'));
    expect(mesh.triangleCount,id).toBeLessThan(2500);
    triangles += mesh.triangleCount;
  }
  expect(shapes.size).toBe(CACHES.length);
  expect(triangles).toBeLessThan(16000);
});
