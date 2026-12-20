import { Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { buildHand, buildLimb, makeBody } from '../../src/hero/body';
import { Geo } from '../../src/hero/geo';
import { resolveParams, TIERS } from '../../src/hero/params';
import { buildRig, fingerRest, HAND } from '../../src/hero/skeleton';

describe('hand anatomy', () => {
  for (const [tier, { q, fingers }] of Object.entries(TIERS)) it(`${tier} joins the forearm and keeps five separate tips`, () => {
    const p = resolveParams({ height: 1.53, build: 0.55, age: 64, sex: 1 });
    const rig = buildRig(p, 0, fingers), body = makeBody(rig, p, q);
    const point = new Vector3();
    for (const side of ['L', 'R'] as const) {
      const hand = new Geo(), arm = new Geo(), hb = rig.id['hand' + side], hs = rig.m.hand / 0.189;
      buildHand(hand, body, side);
      buildLimb(arm, body, 'arm', side, 1.2, 2);
      const nearest = (mesh: Geo, p: Vector3) => {
        let best = Infinity, vertex = 0;
        for (let i = 0; i < mesh.verts; i++) {
          const d = point.fromArray(mesh.pos, 3 * i).distanceToSquared(p);
          if (d < best) { best = d; vertex = i; }
        }
        return { vertex, distance: Math.sqrt(best) };
      };
      // A reduced skeleton shares the finger curls, never the rest positions.
      for (let i = 0; i < 5; i++) {
        const digit = fingerRest(i, side === 'L' ? 1 : -1, hs, rig.restPos[hb], rig.restQ[hb]);
        const tip = digit.pos.addScaledVector(digit.d, HAND.len[i].reduce((a, b) => a + b) * hs);
        expect(nearest(hand, tip).distance).toBeLessThan(0.002);
      }
      // Coincident positions, bone influences and normals survive a wrist bend.
      const ring = body.limbRing('arm', side, 2);
      for (let i = 0; i < 8; i++) {
        const { distance, vertex } = nearest(arm, new Vector3().fromArray(hand.pos, 3 * i));
        expect(distance).toBeLessThan(1e-7);
        expect(hand.si.slice(i * 4, i * 4 + 4)).toEqual(arm.si.slice(vertex * 4, vertex * 4 + 4));
        expect(hand.sw.slice(i * 4, i * 4 + 4)).toEqual(arm.sw.slice(vertex * 4, vertex * 4 + 4));
        expect(new Vector3().fromArray(hand.nrm, 3 * i).dot(point.fromArray(arm.nrm, 3 * vertex))).toBeCloseTo(1, 6);
        expect(point.dot(new Vector3(0, 1, 0).applyQuaternion(ring.q))).toBeCloseTo(0, 6);
      }
    }
  });
});
