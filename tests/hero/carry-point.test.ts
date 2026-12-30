import { Line3, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { SWORD } from '../../src/hero/jian';
import { idleState } from '../../src/hero/state';
import { M } from '../../src/metrics';

for (const tier of ['heroPhone','hero'] as const) {
  it(`keeps the ${tier} point outside his knee without throwing a cut when he brakes`, () => {
    const h = create(HIM.params,HIM.seed,tier), st = idleState();
    const dt = tier==='heroPhone' ? 1/30 : 1/60;
    st.armed = st.travelling = true;
    const tip = new Vector3(), before = new Vector3(), edge = new Line3();
    const wrist = new Vector3(), fore = new Vector3(), palm = new Vector3();
    const knee = new Vector3(), ankle = new Vector3(), calf = new Vector3(), near = new Vector3();
    const id = h.rig.id;
    let speed = 0, reach = 0, floor = Infinity, room = Infinity, bend = 0, seen = false;
    const walk = (seconds: number, goal: number) => {
      for (let i=0;i<seconds/dt;i++) {
        st.vel.z += Math.max(-60*dt, Math.min(28*dt, goal-st.vel.z));
        st.sprinting = goal===M.sprintSpeed;
        st.pos.z += st.vel.z*dt;
        h.update(dt,st);
        h.group.updateMatrixWorld(true);
        const blade = h.sword!.matrixWorld, s = h.body.s;
        edge.start.set(0,SWORD.guard*s,0).applyMatrix4(blade);
        edge.end.set(0,(SWORD.guard+SWORD.blade)*s,0).applyMatrix4(blade);
        // Include the whole shin. A near-opposite interpolation used to
        // sweep back through his stride at intermediate stick deflection.
        knee.setFromMatrixPosition(h.bones[id.shinR].matrixWorld);
        ankle.setFromMatrixPosition(h.bones[id.footR].matrixWorld);
        for (let j=0;j<=8;j++) {
          calf.lerpVectors(knee,ankle,j/8);
          room = Math.min(room,edge.closestPointToPoint(calf,true,near).distanceTo(calf));
        }
        fore.setFromMatrixPosition(h.bones[id.foreR].matrixWorld);
        wrist.setFromMatrixPosition(h.bones[id.handR].matrixWorld);
        palm.set(0,1,0).transformDirection(h.bones[id.handR].matrixWorld);
        bend = Math.max(bend,palm.angleTo(wrist.sub(fore)));
        tip.copy(edge.end).sub(h.group.position);
        floor = Math.min(floor,tip.y);
        reach = Math.max(reach,Math.abs(tip.x));
        if (seen) speed = Math.max(speed,tip.distanceTo(before)/dt);
        seen = true;
        before.copy(tip);
      }
    };
    for (let i=0;i<42;i++) h.update(1/30,st);
    walk(.55,0); walk(.8,M.runSpeed); walk(.65,0);
    walk(.6,M.runSpeed); walk(.68,M.sprintSpeed); walk(.86,4.05);
    walk(.7,-M.runSpeed); walk(.48,0);
    const why = JSON.stringify({ speed, reach, floor, room, bend });
    expect(h.sword!.parent).toBe(h.sockets.gripR);
    expect(speed,why).toBeLessThan(8);
    expect(reach,why).toBeLessThan(.69);
    expect(floor,why).toBeGreaterThan(.14);
    expect(room,why).toBeGreaterThan(.095);
    expect(bend,why).toBeLessThan(.55);
  });
}
