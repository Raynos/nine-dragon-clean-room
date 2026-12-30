import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { make, MOST } from '../../src/crowd/cut';
import { cityRoster } from '../../src/crowd/wardrobe';
import { MAT } from '../../src/hero/geo';
import { resolveParams } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';

it('fastens each drop to its own lobule after the whole resident has been cut', async () => {
  for (const o of cityRoster().filter(o => ['bun 4', 'shop 1', 'granny 2', 'granny 10'].includes(o.key))) {
    const { body: b } = await make({ ...o, figure: undefined });
    expect(b.idx.length / 3).toBeLessThanOrEqual(MOST.near);
    const r = buildRig(resolveParams(o.params, o.seed), o.outfit.boots.sole, false);
    for (const sign of [1, -1]) {
      const lobe: Vector3[] = [], metal: Vector3[] = [];
      for (const v of new Set(b.idx)) {
        const p = new Vector3().fromArray(b.pos, v * 3).sub(r.restPos[r.id.head]).multiplyScalar(1000 / r.m.hk);
        if (sign * p.x < 66 || p.y < -35 || p.y > 22 || Math.abs(p.z) > 24) continue;
        if (Math.floor(b.mat[v]) === MAT.face && Math.abs(b.uv1[v * 2] - .004) < .0001) lobe.push(p);
        if (Math.floor(b.mat[v]) === MAT.metal) metal.push(p);
      }
      const hook = metal.filter(p => p.y > 0);
      expect(Math.min(...metal.map(p => p.y)), o.key).toBeLessThan(-13);
      expect(Math.min(...hook.flatMap(a => lobe.map(b => a.distanceTo(b)))), o.key).toBeLessThan(2.5);
      // A drop should project past the ear, not float beside the jaw.
      expect(Math.max(...metal.map(p => sign * p.x)), o.key).toBeLessThan(97);
    }
  }
});
