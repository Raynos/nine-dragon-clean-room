import { expect, it } from 'vitest';
import { makeBody } from '../../src/hero/body';
import { CAST } from '../../src/hero/cast';
import { MAT } from '../../src/hero/geo';
import { buildHead } from '../../src/hero/head';
import { resolveParams, TIERS } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';

it.each(['npc', 'heroPhone', 'hero'] as const)('the %s cornea is smooth through the seam and the sclera has radial normals', tier => {
  const r = CAST.grandpa, t = TIERS[tier], p = resolveParams(r.params, r.seed);
  const rig = buildRig(p, r.outfit.boots.sole, t.fingers);
  const { geo } = buildHead(makeBody(rig, p, t.q), { normals: false });
  let most = 0, count = 0, edge = 0;
  for (let i = 0; i < geo.mat.length; i++) {
    if (geo.mat[i] !== MAT.eye) continue;
    const c = rig.restPos[geo.si[4 * i]!]!;
    const x = geo.pos[3*i]! - c.x, y = geo.pos[3*i+1]! - c.y, z = geo.pos[3*i+2]! - c.z;
    const nx = geo.nrm[3*i]!, ny = geo.nrm[3*i+1]!, nz = geo.nrm[3*i+2]!;
    const radius = Math.hypot(x, y, z), a = Math.acos(Math.min(1, z / radius));
    expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 5);
    if (a >= .57 && a < 1.1) {
      most = Math.max(most, 1 - (nx*x + ny*y + nz*z) / radius);
      count++;
    } else if (a > .4 && a < .46) edge = Math.max(edge, Math.hypot(nx, ny) - Math.sin(a));
  }
  expect(count).toBeGreaterThan(40);
  expect(most).toBeLessThan(.00001);
  expect(edge).toBeGreaterThan(.08);
});
