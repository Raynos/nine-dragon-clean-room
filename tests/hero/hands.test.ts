import { Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { buildHand, buildLimb, makeBody } from '../../src/hero/body';
import { Geo, MAT } from '../../src/hero/geo';
import { create, type Hero } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';
import { resolveParams, TIERS } from '../../src/hero/params';
import { buildRig, fingerRest, HAND } from '../../src/hero/skeleton';
import { M } from '../../src/metrics';

it.each([true, false])('binds each bend to the named bone in both hands (full fingers %s)', (full) => {
  const rig = buildRig(resolveParams({}, 5), .02, full);
  const digits = full ? ['th', 'ix', 'mi', 'ri', 'pi'] : ['th', 'mi', 'mi', 'mi', 'mi'];
  for (const side of ['L', 'R'] as const) for (let f = 0; f < 5; f++) for (let k = 0; k < 3; k++) {
    const joint = full ? k + 1 : Math.min(2, k + 1);
    expect(rig.names[rig.finger(side, f, k)]).toBe(digits[f] + side + joint);
  }
});

/** Centre of the soft tissue of a fingertip after the live pose. */
function pad(actor: Hero, side: 'L' | 'R', f: number) {
  const rig = actor.rig, scale = rig.m.hand / .189, wrist = rig.id['hand' + side];
  const digit = fingerRest(f, side === 'L' ? 1 : -1, scale, rig.restPos[wrist], rig.restQ[wrist]);
  const tip = HAND.len[f].reduce((a, b) => a + b, 0) - .75 * HAND.rad[f];
  const bone = rig.finger(side, f, 2);
  return digit.pos.addScaledVector(digit.d, tip * scale).sub(rig.restPos[bone])
    .applyQuaternion(rig.restQ[bone].clone().invert()).applyMatrix4(actor.bones[bone].matrixWorld);
}

describe('hand anatomy', () => {
  it.each(['hero','heroPhone'] as const)('wraps each finger around the crook, releases and takes it back on %s', tier => {
    const actor = create(HIM.params,HIM.seed,tier), st = idleState(), shaft = actor.umbrella!;
    const dt = tier==='hero' ? 1/60 : 1/30;
    st.armed = true; st.grounded = false; st.pos.y = 265;
    st.vel.x = 3; st.vel.z = 8;
    for (let i=0;i*dt<3.45;i++) {
      const t = i*dt;
      st.mode = t>3 ? 'move' : t<1 || t>1.6 ? 'glide' : 'dive';
      st.grounded = t>3;
      st.vel.y = t<1 ? -3 : t<1.6 ? -Math.min(24,3+(t-1)*42) : t>3 ? 0 : Math.min(9,-24+40*(t-1.6));
      st.facing = t*.52; st.pos.y += dt*st.vel.y;
      actor.update(dt,st);
      if (![.8,1.4,2.8,3.4].some(time=>Math.abs(time-t)<1e-5)) continue;
      actor.group.updateMatrixWorld(true);
      expect(shaft.visible).toBe(true);
      for (const side of ['L','R'] as const) {
        const fingers = Array.from({ length:5 },(_,f)=>shaft.worldToLocal(pad(actor,side,f)));
        const touch = fingers.slice(1).map(v=>Math.hypot(v.x,v.z));
        if (st.mode==='dive' && side==='L' || st.mode==='move' && side==='R') {
          expect(Math.min(...touch)).toBeGreaterThan(.15);
          continue;
        }
        // 13–14 mm of wood, then the pad. The last two fingers used
        // to close through the centreline. The thumb rests on the index.
        expect(Math.min(...touch)).toBeGreaterThan(.018);
        expect(Math.max(...touch)).toBeLessThan(.025);
        const pinch = fingers[0].distanceTo(fingers[1]);
        expect(pinch).toBeGreaterThan(.016);
        expect(pinch).toBeLessThan(.024);
      }
    }
  });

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
    const actor = create(HIM.params, HIM.seed, tier), st = idleState();
    const edge = new Vector3(-.13, .88, .42);
    st.mode = 'sit';
    st.contact = { weight: 1, right: { x: edge.x, y: edge.y, z: edge.z, pinch: true,
      palm: { fingers: [0, 0, 1], back: [-1, 0, 0] } }, curl: .88 };
    for (let i = 0; i < 60; i++) actor.update(1 / 60, st);
    actor.group.updateMatrixWorld(true);
    const pads = [pad(actor, 'R', 0), pad(actor, 'R', 1)];
    for (const pad of pads) expect(pad.distanceTo(edge)).toBeLessThan(.013);
    expect(pads[0].distanceTo(pads[1])).toBeGreaterThan(.006);
    expect(pads[0].distanceTo(pads[1])).toBeLessThan(.021);
  });

  for (const tier of ['hero', 'heroPhone'] as const) it(`${tier} runs straight through the shoulder, fingers loose near the thumb`, () => {
    const actor = create(HIM.params, HIM.seed, tier), st = idleState();
    st.armed = st.travelling = true;
    const wrist = actor.bones[actor.rig.id.handL];
    for (const speed of [M.runSpeed, M.sprintSpeed]) {
      const dt = tier === 'hero' ? 1/60 : 1/30;
      st.vel.z = speed;
      st.sprinting = speed > M.runSpeed;
      const front: number[] = [], back: number[] = [], across: number[] = [];
      for (let t = 0; t < 2.3; t += dt) {
        st.pos.z += speed * dt;
        actor.update(dt, st);
        if (t < 1) continue;
        actor.group.updateMatrixWorld(true);
        const thumb = pad(actor, 'L', 0), index = pad(actor, 'L', 1);
        const height = wrist.matrixWorld.elements[13];
        if (height > 1.15) front.push(thumb.distanceTo(index));
        if (height < .97) back.push(thumb.distanceTo(index));
        // With the former inward swing the fingers crossed the centre
        // of his chest by up to 12 cm, just below the eye-level lens.
        for (let f = 0; f < 5; f++) across.push(pad(actor, 'L', f).x);
      }
      expect(front.length).toBeGreaterThan(4);
      expect(Math.min(...across)).toBeGreaterThan(0);
      expect(Math.min(...front)).toBeGreaterThan(.014);
      expect(Math.max(...front)).toBeLessThan(.036);
      expect(Math.max(...back)).toBeGreaterThan(Math.max(...front) + .008);
      expect(actor.anim.pose.handR.curl).toBeGreaterThan(.99);
      expect(actor.anim.pose.handR.pinch).toBe(0);
    }
    st.mode = 'glide';
    st.grounded = st.travelling = false;
    for (let i = 0; i < 30; i++) actor.update(1/30, st);
    expect(actor.anim.pose.handL.pinch).toBe(0);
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
