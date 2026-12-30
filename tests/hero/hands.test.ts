import { Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { buildHand, buildLimb, makeBody } from '../../src/hero/body';
import { Geo, MAT } from '../../src/hero/geo';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';
import { resolveParams, TIERS } from '../../src/hero/params';
import { buildRig, fingerRest, HAND } from '../../src/hero/skeleton';

describe('hand anatomy', () => {
  it('cuts and rubs a leather glove independently of skin tone while keeping the grip and wrist', () => {
    const make = (skin: number, dye: number) => {
      const p = resolveParams({ height: 1.68, skin, age: 18 }), body = makeBody(buildRig(p, .032, false), p, .5);
      const bare = new Geo(), leather = new Geo();
      buildHand(bare, body, 'L');
      buildHand(leather, body, 'L', MAT.leather, [dye, dye, dye]);
      expect(leather.sw).toEqual(bare.sw); expect(leather.si).toEqual(bare.si);
      expect(leather.pos.slice(0, 24)).toEqual(bare.pos.slice(0, 24));
      expect(leather.uv1.some((n, i) => !(i % 2) && n > 3.4)).toBe(true);
      expect(bare.uv1.some((n, i) => !(i % 2) && n > 1)).toBe(false);
      return leather.col.filter((_, i) => i % 4 === 1);
    };
    const black = make(.12, .006);
    expect(black).toEqual(make(.82, .006));
    expect(Math.max(...black)).toBeGreaterThan(.045);
    expect(Math.min(...black)).toBeLessThan(.023);
    expect(Math.max(...black)).toBeLessThan(.12);
    const pale = make(.5, .69);
    expect(Math.max(...pale)).toBeGreaterThan(.6);
    expect(Math.max(...pale)).toBeLessThan(1);
  });
  for (const tier of ['heroPhone', 'npc'] as const) it(`${tier} pinches the edge of the ticket between thumb and index`, () => {
    const actor = create(HIM.params, HIM.seed, tier), st = idleState(), rig = actor.rig;
    const edge = new Vector3(-.13, .88, .42);
    st.mode = 'sit';
    st.contact = { weight: 1, right: { x: edge.x, y: edge.y, z: edge.z, pinch: true,
      palm: { fingers: [0, 0, 1], back: [-1, 0, 0] } }, curl: .88 };
    for (let i = 0; i < 60; i++) actor.update(1 / 60, st);
    actor.group.updateMatrixWorld(true);
    const scale = rig.m.hand / .189, wrist = rig.id.handR;
    const pads = [0, 1].map(f => {
      const digit = fingerRest(f, -1, scale, rig.restPos[wrist], rig.restQ[wrist]);
      const tip = HAND.len[f].reduce((a, b) => a + b, 0) - .75 * HAND.rad[f];
      const bone = rig.finger('R', f, 2);
      return digit.pos.addScaledVector(digit.d, tip * scale).sub(rig.restPos[bone])
        .applyQuaternion(rig.restQ[bone].clone().invert()).applyMatrix4(actor.bones[bone].matrixWorld);
    });
    for (const pad of pads) expect(pad.distanceTo(edge)).toBeLessThan(.013);
    expect(pads[0].distanceTo(pads[1])).toBeGreaterThan(.006);
    expect(pads[0].distanceTo(pads[1])).toBeLessThan(.021);
  });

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
