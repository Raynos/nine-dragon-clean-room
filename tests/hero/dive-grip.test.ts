import { expect, it } from 'vitest';
import { Matrix4, Vector3 } from 'three/webgpu';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';

it.each(['hero', 'heroPhone'] as const)('takes the folded shaft through the plunge and reaches back up with it on %s', tier => {
  for (const hz of [20,30,60]) {
    const body = create(HIM.params,HIM.seed,tier), st = idleState();
    const u = body.umbrella!, grip = body.sockets.gripR, dt = 1/hz;
    const palm = new Vector3(), v = new Vector3(), last = new Vector3(), tip = new Vector3();
    st.armed = true; st.grounded = false; st.pos.y = 258;
    const inHat = new Matrix4(), silk = u.geometry.getAttribute('position'), k = body.rig.m.hk;
    let missing = 0, drawn = 0, low = Infinity, peak = 0, gap = 0, clearance = 1, hands = 1;
    for (let i = 0; i < 2.6*hz; i++) {
      const t = i*dt-1;
      st.mode = t >= 0 && t < .6 ? 'dive' : 'glide';
      st.vel.y = t < 0 ? 3.5 : t < .6 ? -Math.min(24,39*t) : Math.min(9, -23.4+39*(t-.6));
      st.facing = 3.18 + .4*t;
      st.pos.y += st.vel.y*dt;
      body.update(dt,st);
      if (t < -.08) continue;
      body.group.updateMatrixWorld(true);
      if (!u.visible || u.parent !== grip) missing++;
      if (body.anim.swordInHand) drawn++;
      grip.getWorldPosition(palm);
      gap = Math.max(gap,palm.distanceTo(u.getWorldPosition(v)));
      hands = Math.min(hands,palm.distanceTo(body.sockets.gripL.getWorldPosition(v)));
      inHat.copy(body.sockets.head.matrixWorld).invert().multiply(u.matrixWorld);
      for (let j = 0; j < u.frame.layout.cloth; j++) {
        v.fromBufferAttribute(silk,j).applyMatrix4(inHat);
        const r = Math.hypot(v.x,v.z-.004);
        const crown = k*(.07-.15*(r/(.294*k))**.92);
        const brim = Math.max(r-.294*k,v.y-crown,-v.y-.09*k);
        clearance = Math.min(clearance,brim,Math.hypot(r,v.y+.137*k)-.135*k);
      }
      u.localToWorld(tip.set(0,.955,0));
      low = Math.min(low,tip.y-palm.y);
      tip.sub(body.group.position);
      if (t >= 0) peak = Math.max(peak,last.distanceTo(tip)*hz);
      last.copy(tip);
    }
    const note = JSON.stringify({ tier,hz,missing,drawn,low,peak,gap,clearance,hands });
    expect.soft(missing,note).toBe(0);
    expect.soft(drawn,note).toBe(0);
    expect.soft(low,note).toBeGreaterThan(.55);
    expect.soft(gap,note).toBeLessThan(.002);
    expect.soft(peak,note).toBeLessThan(12);
    expect.soft(clearance,note).toBeGreaterThan(.02);
    expect.soft(hands,note).toBeGreaterThan(.08);
  }
});

it('does not put an umbrella into the hand of somebody diving from a ledge', () => {
  const body = create(HIM.params,HIM.seed,'heroPhone'), st = idleState();
  st.grounded = false; st.mode = 'dive'; st.vel.y = -12;
  for (let i = 0; i < 30; i++) {
    st.pos.y -= .4;
    body.update(1/30,st);
    expect(body.umbrella!.visible).toBe(false);
  }
});
