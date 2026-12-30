import { Quaternion, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { bend, carry, stance } from '../../src/crowd/poses';
import { cityRoster } from '../../src/crowd/wardrobe';
import { makeBody } from '../../src/hero/body';
import { resolveParams } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';
import { Doll } from '../../src/town/jobs';

it('keeps the palms ahead of the apron through a call, a breath and a sweep over the goods', () => {
  for (const o of cityRoster().filter(o => o.outfit.apron)) {
    const p = resolveParams(o.params, o.seed), rig = buildRig(p, o.outfit.boots.sole, false);
    const body = makeBody(rig, p, .5), d = new Doll(rig), scale = rig.m.hand / .189;
    const { id } = rig, at = new Vector3(), back = new Quaternion(), v = new Vector3();
    const forward = new Vector3(), hand = new Vector3();
    let press = Infinity, lip = Infinity, bendAtWrist = 0, pause = Infinity;
    const habit = .22; // seller west of the well
    for (let i = 0; i <= 291; i++) {
      const t = i / 30 + 9.7 * 4;
      d.set(rig.localQ, rig.localPos[0]); d.solve();
      stance(d, habit, t, 'calls'); carry(d, habit, t, 'calls'); d.solve(); bend(d, 'calls', t, habit); d.solve();
      back.copy(d.wq[id.hips]).invert();
      for (const side of ['L', 'R'] as const) {
        const wrist = id['hand' + side], knuckle = rig.finger(side, 2, 1);
        forward.subVectors(d.wp[wrist], d.wp[id['fore' + side]]);
        hand.set(0, 1, 0).applyQuaternion(d.wq[wrist]);
        bendAtWrist = Math.max(bendAtWrist, forward.angleTo(hand));
        if (side === 'R' && i >= 41 && i <= 60) pause = Math.min(pause, d.wp[wrist].y - d.wp[id.hips].y);
        for (const bone of [wrist, knuckle]) {
          v.set(0, (bone === wrist ? .089 : .041) * scale, 0).applyQuaternion(d.wq[bone]).add(d.wp[bone]);
          lip = Math.min(lip, v.distanceTo(d.wp[id.head]));
          // Test the palm and finger pad in the resting waist frame.
          at.subVectors(v, d.wp[id.hips]).applyQuaternion(back).add(rig.restPos[id.hips]);
          if (at.y > body.chestY + .12) continue;
          const ring = body.torso(Math.max(body.crotchY, Math.min(body.chestY, at.y)));
          const reach = Math.hypot(at.x / (ring.w + .024), (at.z - ring.cz) / (ring.f + .033));
          press = Math.min(press, reach);
        }
      }
    }
    expect(press, o.key).toBeGreaterThan(1.1);
    expect(lip, o.key).toBeGreaterThan(.105);
    expect(lip, o.key).toBeLessThan(.16);
    expect(pause, o.key).toBeGreaterThan(.226);
    expect(bendAtWrist, o.key).toBeLessThan(1.18);
  }
});
