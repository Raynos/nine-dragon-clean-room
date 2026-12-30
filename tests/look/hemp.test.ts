import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Shape } from '../../src/look/parts/shape';
import { layerOf, SCANS } from '../../src/look/scans/scans';
import { cut } from '../../src/core/ktx-cut';

it('adds a tile after the 24 published surfaces with matching relief and colour mip chains', () => {
  expect(layerOf('rock-dark')).toBe(23);
  expect(layerOf('rope-hemp')).toBe(24);
  const tile = SCANS[layerOf('rope-hemp')]!;
  expect(tile.grid).toBe(true);
  for (const kind of ['colour','relief']) {
    const pic = new Uint8Array(readFileSync(new URL('../../src/look/scans/files/rope-hemp.' + kind + '.ktx2', import.meta.url)));
    const view = new DataView(pic.buffer);
    expect([20,24,40].map(offset => view.getUint32(offset,true))).toEqual([1024,1024,11]);
    expect(cut(pic)!.low.length).toBeLessThan(260_000);
  }
});

it('a complete number of twists meets at the seam on round and polygonal lines', () => {
  for (const [sides,r] of [[5,.012],[6,.024],[7,.055],[14,.165]] as const) {
    const s = new Shape();
    s.tube([[0,0,0],[0,1.26,0],[.8,1.86,0]], r, { scan: 'rope-hemp' }, sides);
    const g = s.build(), uv = g.getAttribute('uv');
    const around = Math.max(...Array.from({ length: uv.count }, (_,i) => uv.getY(i)));
    expect(around).toBeCloseTo(r > .1 ? 2 : 1, 4);
    const run = Math.max(...Array.from({ length: uv.count }, (_,i) => uv.getX(i)));
    expect(run/around).toBeCloseTo(2.26/(sides*2*r*Math.sin(Math.PI/sides)), 3);
    expect(s.triangles).toBe(4*sides);
    g.dispose();
  }
});
