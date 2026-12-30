import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { cut } from '../../src/core/ktx-cut';
import { setProbes, fronts } from '../../src/districts/dragon-gate/glass';
import { PLAN } from '../../src/districts/dragon-gate/plan';
import { paneMesh } from '../../src/look/parts/panes';
import { streetShapes } from '../../src/look/street/look';

it('keeps the correct street in the glass of each house, even on the oblique wall', () => {
  const { panes } = streetShapes(PLAN).look.shapes[PLAN.id]!;
  setProbes(panes);
  const glass = paneMesh(panes).getAttribute('aProbe');
  expect(glass.array).toBeInstanceOf(Uint8Array);
  expect(glass.normalized).toBe(true);
  expect(fronts.map(f => f.id)).toEqual([
    'w1 e','w2 e','w3 e','w4 e','w5 e','w6 e','e1 w','e2 w','e3 w','e4 w','e5 w','e6 w',
    'tea e','tea s','tea n','corner s','south0 n','south1 n','south2 n','askew',
  ]);
  const walls = new Set<number>();
  for (const [i,p] of panes.entries()) {
    const code = Math.round(glass.getX(4*i)*255);
    if (p.room%16 >= 8) { expect(code).toBe(0); continue; }
    if (!code) continue;
    const f = fronts[code-1]!;
    walls.add(code);
    const x = p.at[0] + p.right[0]*p.wide/2 - f.x, z = p.at[2] + p.right[2]*p.wide/2 - f.z;
    expect(Math.abs(p.right[0]*f.u + p.right[2]*f.v - 1)).toBeLessThan(.001);
    expect(glass.getX(4*i+3)).toBe(glass.getX(4*i));
    expect(Math.abs((glass.getY(4*i)*255-128)/16 - (x*f.u + z*f.v))).toBeLessThan(.032);
    expect(Math.abs((glass.getZ(4*i)*255-64)/8 + 256.04 - (p.at[1]+p.tall/2))).toBeLessThan(.063);
    expect(glass.getW(4*i)*255/4).toBeGreaterThan(2);
  }
  expect(walls.size).toBe(20);
});

it('packs twenty day and night pairs with a smaller set of mipmaps for phones', () => {
  const data = new Uint8Array(readFileSync(new URL('../../src/look/painted/probes.ktx2',import.meta.url)));
  const field = (index: number) => new DataView(data.buffer).getUint32(index,true);
  expect(field(20)).toBe(5 * 384);
  expect(field(24)).toBe(8 * 240);
  expect(field(40)).toBe(11);
  expect(data.byteLength).toBeLessThan(900_000);
  expect(cut(data)!.low.byteLength).toBeLessThan(400_000);
});
