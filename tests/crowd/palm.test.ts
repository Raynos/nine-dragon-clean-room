import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { make, MOST } from '../../src/crowd/cut';
import { cityRoster } from '../../src/crowd/wardrobe';
import { MAT } from '../../src/hero/geo';
import { resolveParams } from '../../src/hero/params';
import { buildRig, HAND } from '../../src/hero/skeleton';

it('arches each palm through the knuckles and carries the web along as the fingers curl', async () => {
  for (const o of cityRoster().filter(o => ['shop 1', 'skewer 5', 'granny 10'].includes(o.key))) {
    const { body: b } = await make({ ...o, figure: undefined });
    const r = buildRig(resolveParams(o.params, o.seed), o.outfit.boots.sole, false);
    expect(b.idx.length / 3).toBeLessThanOrEqual(MOST.near);
    for (const side of ['L', 'R'] as const) {
      const hand = r.id['hand' + side], inv = r.restQ[hand].clone().invert();
      let middle = 0, little = 0, rise = 0;
      for (const v of new Set(b.idx)) {
        if (Math.floor(b.mat[v]) !== MAT.skin || b.uv1[v * 2] !== 0) continue;
        const at = new Vector3().fromArray(b.pos, 3 * v).sub(r.restPos[hand])
          .applyQuaternion(inv).multiplyScalar(.189 / r.m.hand);
        if (at.y < .045 || at.y > .13 || Math.abs(at.x) > .05 || Math.abs(at.z) > .03) continue;
        const x = side === 'L' ? at.x : -at.x;
        if (Math.abs(x) < .014) middle = Math.max(middle, at.y);
        if (x < -.024) {
          little = Math.max(little, at.y);
          let fingers = 0, total = 0;
          for (let i = v * 4; i < v * 4 + 4; i++) {
            total += b.weights[i];
            if (b.bones[i] >= r.names.length) fingers += b.weights[i];
          }
          expect(total).toBeCloseTo(1);
          rise = Math.max(rise, fingers);
        }
      }
      expect(middle).toBeGreaterThan(.101);
      expect(little).toBeGreaterThan(HAND.knuckle[4][1] - .003);
      expect(little - HAND.knuckle[4][1], o.key).toBeLessThan(.005);
      expect(rise).toBeGreaterThan(.4);
      expect(rise).toBeLessThan(.85);
    }
  }
});
