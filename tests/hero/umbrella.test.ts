import { Quaternion, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';

for (const tier of ['heroPhone', 'hero'] as const) {
  it(`${tier} grips Kang's shaft with both hands across a change of tack`, () => {
    const actor = create(HIM.params, HIM.seed, tier), st = idleState();
    st.mode = 'glide'; st.grounded = false;
    const { gripR: r, gripL: l } = actor.sockets;
    const a = new Vector3(), b = new Vector3(), axis = new Vector3(), up = new Vector3(), q = new Quaternion();
    let closest = 9, farthest = 0, miss = 0, skew = 1, crown = 9, brim = 9;
    const fore = new Vector3(), wrist = new Vector3(), p = new Vector3();
    for (let j = 0; j < 180; j++) {
      st.vel.x = 7 * Math.sin(j * .044);
      st.vel.z = 4 * Math.sin(j * .03);
      st.vel.y = 3.4 * Math.cos(j * .031);
      st.facing = 1.78 * Math.sin(j * .024);
      actor.update(1 / 60, st);
      if (j < 40) continue;
      actor.group.updateMatrixWorld(true);
      r.getWorldPosition(a);
      l.getWorldPosition(b).sub(a);
      axis.set(0, 1, 0).applyQuaternion(r.getWorldQuaternion(q));
      up.set(0, 1, 0).applyQuaternion(l.getWorldQuaternion(q));
      skew = Math.min(skew, up.dot(axis));
      const d = -b.dot(axis);
      closest = Math.min(closest, d);
      farthest = Math.max(farthest, d);
      miss = Math.max(miss, b.addScaledVector(axis, d).length());
      crown = Math.min(crown, a.y - actor.sockets.head.getWorldPosition(b).y);
      // Sample both forearms against the conical straw hat in its own space.
      for (const side of ['L', 'R']) {
        actor.bones[actor.rig.id['fore' + side]].getWorldPosition(fore);
        actor.bones[actor.rig.id['hand' + side]].getWorldPosition(wrist);
        for (let i = 0; i < 11; i++) {
          actor.sockets.head.worldToLocal(p.lerpVectors(fore, wrist, i / 10));
          const radius = Math.hypot(p.x, p.z - .004), k = actor.rig.m.hk;
          const above = p.y - k * (.07 - .15 * Math.pow(radius / (.294 * k), .92));
          brim = Math.min(brim, Math.max(radius - .294 * k, Math.abs(above)));
        }
      }
    }
    const got = JSON.stringify({ closest, farthest, miss, skew, crown, brim });
    expect(miss, got).toBeLessThan(.005);
    expect(closest, got).toBeGreaterThan(.078);
    expect(farthest, got).toBeLessThan(.12);
    expect(skew, got).toBeGreaterThan(.97);
    expect(crown, got).toBeGreaterThan(.171);
    expect(brim, got).toBeGreaterThan(.052);
  });
}
