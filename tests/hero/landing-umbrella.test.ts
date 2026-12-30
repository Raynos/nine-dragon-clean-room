import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { SWORD } from '../../src/hero/garments';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';

function glide(tier: 'heroPhone' | 'hero', hz: number, seen = false) {
  const actor = create(HIM.params, HIM.seed, tier);
  const st = idleState();
  st.mode = 'glide';
  st.armed = tier === 'hero';
  st.grounded = false;
  st.pos.y = 2.6;
  st.vel.y = -2.6;
  st.vel.x = .4;
  for (let i = 0; i < hz; i++) {
    st.pos.y += st.vel.y / hz;
    st.pos.x += st.vel.x / hz;
    if (seen) st.floorIn = st.pos.y / -st.vel.y;
    actor.update(1/hz, st);
  }
  st.floorIn = undefined;
  st.mode = 'move';
  st.grounded = true;
  st.vel.y = -2;
  st.vel.x = 0;
  return { actor, st };
}

for (const [tier, hz] of [['heroPhone',20],['hero',30],['hero',60]] as const) {
  it.each([false,true])(`${tier} at ${hz} Hz folds above the brim and keeps the hook to the belt, sees floor %s`, seen => {
    const { actor, st } = glide(tier,hz,seen);
    const shade = actor.umbrella!, { head, gripL, gripR } = actor.sockets;
    const q = new Quaternion(), v = new Vector3(), p = new Vector3(), socket = new Vector3();
    const ferrule = new Vector3(), last = new Vector3();
    const elbow = new Vector3(), wrist = new Vector3(), before = new Vector3();
    const inHat = new Matrix4();
    const cloth = shade.geometry.getAttribute('position');
    let clearance = 10, shared = 0, speed = 0, closed = 0, absent = 0, off = 0, rim = 0;
    let opening = 1, rate = 0, reach = 0;
    let separation = 1, sleeve = 1, wristSpeed = 0;
    for (let j = 0; j <= hz * 1.25; j++) {
      if (j) actor.update(1/hz, st);
      actor.group.updateMatrixWorld(true);
      if (!shade.visible) absent++;
      const u = actor.anim.umbrella;
      rate = Math.max(rate, (opening-u)*hz);
      opening = u;
      const t = j/hz;
      shade.localToWorld(ferrule.set(0,.955,0));
      if (t > .28) reach = Math.max(reach, Math.abs(ferrule.x - actor.group.position.x));
      if (j) speed = Math.max(speed, last.distanceTo(ferrule)*hz);
      last.copy(ferrule);
      // A straight blend down to idle sends the right fist through the
      // left at about 230 ms, then the forearm through the straw brim.
      separation = Math.min(separation, gripL.getWorldPosition(v).distanceTo(gripR.getWorldPosition(p)));
      actor.bones[actor.rig.id.foreR].getWorldPosition(elbow);
      actor.bones[actor.rig.id.handR].getWorldPosition(wrist);
      if (j) wristSpeed = Math.max(wristSpeed, before.distanceTo(wrist)*hz);
      before.copy(wrist);
      for (let i = 0; i <= 10; i++) {
        head.worldToLocal(p.lerpVectors(elbow, wrist, i/10));
        const r = Math.hypot(p.x, p.z - .004), k = actor.rig.m.hk;
        const crown = k*(.07-.15*Math.pow(r/(.294*k),.92));
        sleeve = Math.min(sleeve, Math.max(r-.294*k, Math.abs(p.y-crown)));
      }
      const axis = v.set(0,1,0).applyQuaternion(shade.getWorldQuaternion(q));
      for (const hand of [gripL,gripR]) {
        const offset = hand.getWorldPosition(socket).sub(shade.getWorldPosition(p));
        offset.addScaledVector(axis,-offset.dot(axis));
        if (t <= .13) shared = Math.max(shared,offset.length());
        if (hand === gripL && t > .2 && t < .89) off = Math.max(off,offset.length());
      }
      if (u === 0 && !closed) closed = t;
      inHat.copy(head.matrixWorld).invert().multiply(shade.matrixWorld);
      for (let tip = 0; tip < shade.frame.layout.cloth; tip++) {
        p.fromBufferAttribute(cloth,tip);
        if (t > 1) rim = Math.max(rim, Math.hypot(p.x,p.z));
        p.applyMatrix4(inHat);
        const r = Math.hypot(p.x, p.z - .004), k = actor.rig.m.hk;
        const crown = k*(.07-.15*Math.pow(r/(.294*k),.92));
        const brim = Math.max(r-.294*k, p.y-crown, -p.y-.09*k);
        const face = Math.hypot(r,p.y+.137*k)-.135*k;
        clearance = Math.min(clearance,brim,face);
      }
    }
    const got = JSON.stringify({ absent, rate, speed, shared, off, clearance, closed, rim, reach, separation, sleeve, wristSpeed });
    expect(absent, got).toBe(0);
    expect(rate, got).toBeLessThan(5);
    expect(closed, got).toBeGreaterThan(.32);
    expect(closed, got).toBeLessThan(.53);
    expect(reach, got).toBeLessThan(.96);
    expect(separation, got).toBeGreaterThan(.082);
    expect(sleeve, got).toBeGreaterThan(.05);
    expect(wristSpeed, got).toBeLessThan(6.2);
    expect(speed, got).toBeLessThan(7.3);
    expect(shared, got).toBeLessThan(.013);
    expect(off, got).toBeLessThan(.017);
    expect(clearance, got).toBeGreaterThan(.025);
    expect(rim, got).toBeLessThan(.09);
    expect(shade.parent).toBe(actor.bones[actor.rig.id.hips]);
    expect(actor.anim.swordInHand).toBe(st.armed);
  });
}

for (const [tier, hz] of [['heroPhone',20],['hero',30],['hero',60]] as const) {
  it(`${tier} at ${hz} Hz takes the hilt and slides the point out of the scabbard before the turn`, () => {
    const { actor, st } = glide(tier, hz);
    st.armed = true;
    const { sheath, gripR } = actor.sockets, sword = actor.sword!;
    const tip = new Vector3(), before = new Vector3(), palm = new Vector3();
    const inMouth = new Matrix4(), size = actor.body.s;
    let taken = false, clear = false, entered = 1, peak = 0, radial = 0, sliding = 0;
    for (let j = 0; j <= 1.3*hz; j++) {
      if (j) actor.update(1/hz, st);
      actor.group.updateMatrixWorld(true);
      inMouth.copy(sheath.matrixWorld).invert();
      tip.set(0, (SWORD.guard + SWORD.blade)*size, 0).applyMatrix4(sword.matrixWorld);
      if (j) peak = Math.max(peak, before.distanceTo(tip)*hz);
      before.copy(tip);
      if (sword.parent !== gripR) continue;
      palm.setFromMatrixPosition(gripR.matrixWorld).applyMatrix4(inMouth);
      tip.applyMatrix4(inMouth);
      if (!taken) {
        entered = Math.hypot(palm.x, palm.y + SWORD.guard*size + .004, palm.z);
        taken = true;
      }
      if (tip.y < 0) clear = true;
      if (!clear) {
        if (tip.y > .13 && tip.y < .65) sliding++;
        radial = Math.max(radial, Math.hypot(tip.x, tip.z), Math.hypot(palm.x, palm.z));
      }
    }
    const got = JSON.stringify({ entered, sliding, clear, radial, peak });
    expect(entered, got).toBeLessThan(.006);
    expect(sliding, got).toBeGreaterThanOrEqual(3);
    expect(clear, got).toBe(true);
    expect(radial, got).toBeLessThan(.003);
    expect(peak, got).toBeLessThan(8);
    expect(sword.parent).toBe(gripR);
  });
}

it.each([20,30,60])('keeps control of the shaft when a running landing meets the rail at %i Hz', hz => {
  // Hold right on the approach to the Night Market. He can reach the
  // rail at a full run before the canopy has finished closing.
  for (const side of [-1, 1]) {
    const { actor, st } = glide(hz === 20 ? 'heroPhone' : 'hero', hz);
    st.armed = true;
    const shade = actor.umbrella!, { head } = actor.sockets;
    const tip = new Vector3(), was = new Vector3(), elbow = new Vector3(), wrist = new Vector3(), p = new Vector3();
    let fastest = 0, gap = 2;
    for (let i = 1; i <= hz; ++i) {
      const t = i/hz;
      st.facing = side*.76*Math.exp(-15*t);
      st.vel.z = t < .36 ? 6.25-3.45*Math.exp(-12*t) : 0;
      st.pos.z += st.vel.z/hz;
      actor.update(1/hz,st);
      shade.localToWorld(tip.set(0,.955,0)).sub(actor.group.position);
      if (i > 1) fastest = Math.max(fastest,tip.distanceTo(was)*hz);
      was.copy(tip);
      actor.bones[actor.rig.id.foreR].getWorldPosition(elbow);
      actor.bones[actor.rig.id.handR].getWorldPosition(wrist);
      for (let j=0; j<=10; ++j) {
        head.worldToLocal(p.lerpVectors(elbow,wrist,j/10));
        const r = Math.hypot(p.x,p.z-.004), k = actor.rig.m.hk;
        const crown = k*(.07-.15*Math.pow(r/(.294*k),.92));
        gap = Math.min(gap, Math.max(r-.294*k,Math.abs(p.y-crown)));
      }
    }
    const got = JSON.stringify({ side, fastest, gap });
    expect(fastest, got).toBeLessThan(9.5);
    expect(gap, got).toBeGreaterThan(.043);
  }
});

it.each([5, 21, 30])('leaves both hands available for a cut on landing frame %i', j => {
  const { actor, st } = glide('hero',30);
  for (let i=0; i<j; i++) actor.update(1/30,st);
  st.action = { name: 'slash1', t: .07 };
  actor.update(1/30,st);
  expect(actor.anim.swordInHand).toBe(true);
  expect(actor.umbrella!.parent).toBe(actor.bones[actor.rig.id.hips]);
  expect(actor.sword!.parent).toBe(actor.sockets.gripR);
});

it.each([5, 21, 30])('yields immediately to the city fighter on landing frame %i', j => {
  const { actor, st } = glide('hero', 30);
  for (let i=0; i<j; i++) actor.update(1/30, st);
  st.clip = { name: 'cut', u: .18 };
  actor.update(1/30, st);
  expect(actor.anim.closing).toBeLessThan(0);
  expect(actor.umbrella!.parent).toBe(actor.bones[actor.rig.id.hips]);
  expect(actor.sword!.parent).toBe(actor.sockets.gripR);
});
