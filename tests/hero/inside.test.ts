import { Group, Mesh, Raycaster, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Viewpoint } from '../../pages/one/viewpoint';
import { M } from '../../src/metrics';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { Inside } from '../../src/hero/inside';
import { idleState } from '../../src/hero/state';

for (const tier of ['heroPhone','hero'] as const) {
  it(`includes a supporting hand in a ${tier} photograph but keeps an empty frame clear`,()=>{
    const him=create(HIM.params,HIM.seed,tier), near=new Inside();
    him.update(1/30,idleState());
    near.show(him,false,true);
    expect(him.group.visible).toBe(false);
    near.restore();
    him.idleHand={weight:1};
    near.show(him,false,true);
    expect(him.group.visible).toBe(true);
    const shown=new Set();
    him.group.traverseVisible(m=>shown.add(m));
    expect(shown.has(him.meshes.find(m=>m.name==='skin'))).toBe(true);
    expect(shown.has(him.head)).toBe(false);
    near.restore();
    him.idleHand.weight=0;
    near.show(him,false,true);
    expect(him.group.visible).toBe(false);
    near.restore();
    near.show(him);
    expect(him.group.visible).toBe(true);
    near.restore();
  });

  it(`keeps the ${tier} belt and chest behind the sightline when diving over the market`, () => {
    const body = create(HIM.params,HIM.seed,tier), st = idleState(), view = new Viewpoint();
    const near = new Inside(), ray = new Raycaster(), origin = new Vector3();
    const gear = body.meshes.find(m=>m.name==='gear') as Mesh;
    const arm = { eye:st.pos,look:{ yaw:0,pitch:0 },yaw:Math.PI,pitch:-1.35,near:.1,fov:76,roll:0,shakes:1,heroShown:true };
    st.armed = true; st.grounded = false;
    st.vel.z = 8;
    view.toggle();
    // Glide, release and reopen with the lens looking all the way down.
    // The chest used to go right through the eyes as his hips tipped.
    for (let i=0;i<77;i++) {
      st.mode = i<32 || i>=56 ? 'glide' : 'dive';
      st.vel.y = st.mode==='glide' ? -4 : -18;
      st.pos.y += st.vel.y/30; st.pos.z += st.vel.z/30;
      view.begin(st.mode,true,false);
      const { eye } = view.lens(null,arm,st.pos,1/30,false,.46);
      st.peering = view.eyes.bend;
      st.facing = view.bearing(0);
      near.restore();
      body.update(1/30,st);
      near.show(body,true);
      body.group.updateMatrixWorld(true);
      if (i<32 || i%3) continue;
      for (const side of [-.32,0,.32]) {
        ray.set(origin.copy(eye),new Vector3(side,-1,-.235).normalize());
        // His wrist can cross the outer frame at arm's length.
        ray.near = .035;
        const d = ray.intersectObject(gear,false)[0]?.distance ?? Infinity;
        expect(d,`gear at tick ${i}, side ${side}`).toBeGreaterThan(.26);
      }
    }
    near.restore();
  });

  it(`meets the front of the ${tier} coat across the lower edge of a downward view`, () => {
    const body = create(HIM.params,HIM.seed,tier), st = idleState(), view = new Viewpoint();
    const near = new Inside(), ray = new Raycaster(), origin = new Vector3();
    const part = (name: string) => body.meshes.find(m=>m.name===name) as Mesh;
    const gear = part('gear'), cloth = part('cloth');
    const before = [gear,cloth].map(m=>({ ...m.geometry.drawRange }));
    const arm = { eye:st.pos,look:{ yaw:0,pitch:0 },yaw:Math.PI,pitch:-1.35,near:.1,fov:52,roll:0,shakes:1,heroShown:true };
    st.travelling = st.armed = true;
    view.toggle();
    // Looking down used to show a detached trouser tube and the ground
    // through his waist. Intersect the actual animated coat on both rigs.
    for (const speed of [0,M.runSpeed,M.sprintSpeed,-M.runSpeed]) {
      st.vel.z = speed;
      st.sprinting = speed === M.sprintSpeed;
      for (let i=0;i<34;i++) {
        st.pos.z += speed/30;
        view.begin('move',true,false);
        const { eye } = view.lens(null,arm,st.pos,1/30,true,.46);
        st.peering = view.eyes.bend;
        st.facing = view.bearing(speed<0 ? Math.PI : 0);
        near.restore();
        body.update(1/30,st);
        near.show(body,true);
        body.group.updateMatrixWorld(true);
        if (i < 25 || i%4) continue;
        expect(cloth.visible).toBe(true);
        expect(cloth.geometry.drawRange.count).toBeGreaterThan(0);
        expect(cloth.geometry.drawRange.count).toBeLessThan(cloth.geometry.index!.count);
        for (const side of [-.12,0,.12]) {
          ray.set(origin.copy(eye),new Vector3(side,-1,-.41).normalize());
          const d = ray.intersectObject(gear,false)[0]?.distance ?? Infinity;
          expect(d).toBeGreaterThan(.064);
          expect(d).toBeLessThan(.51);
        }
      }
    }
    near.restore();
    expect([gear,cloth].map(m=>m.geometry.drawRange)).toEqual(before);
  });

  it(`keeps the real fingers, cuffs, boots and shaft in ${tier} without drawing the collar through the lens`, () => {
    const body = create(HIM.params,HIM.seed,tier), st = idleState();
    const near = new Inside(), gear = body.meshes.find(o=>o.name === 'gear') as Mesh;
    // Fitted heads and their late replacements sit beside the skinned body.
    const face = new Group(), waiting = new Group();
    waiting.visible = false;
    body.group.add(face,waiting);
    const range = { ...gear.geometry.drawRange }, idx = gear.geometry.index!;
    const children = body.group.children.slice(), masks = children.map(o=>o.visible);
    const shadows = body.meshes.map(o=>o.castShadow);
    const pos = gear.geometry.attributes.position, weight = gear.geometry.attributes.skinIndex;
    st.mode = 'glide'; st.grounded = false;
    for (let i=0; i<31; i++) body.update(1/30,st);
    for (let pass=0;pass<3;pass++) {
      near.show(body);
      expect(body.group.visible).toBe(true);
      const seen = new Set();
      body.group.traverseVisible(m=>seen.add(m));
      expect(seen.has(face)).toBe(false);
      expect(seen.has(body.head)).toBe(false);
      expect(seen.has(body.meshes.find(o=>o.name==='skin'))).toBe(true);
      expect(seen.has(body.umbrella)).toBe(true);
      expect(seen.has(body.sword)).toBe(true);
      expect(body.meshes.map(o=>o.castShadow)).toEqual(shadows);
      expect(seen.has(gear)).toBe(true);
      const at = new Vector3(), covered = new Set();
      let collar = 0;
      const draw = gear.geometry.drawRange;
      for (let k=draw.start;k<draw.start+Math.min(draw.count,idx.count);k++) {
        const i = idx.getX(k);
        at.fromBufferAttribute(pos,i);
        if (at.y > 1.24 && Math.abs(at.x)<.10) collar++;
        covered.add(body.rig.names[weight.getX(i)]);
      }
      expect(collar).toBe(0);
      for (const limb of ['footL','footR','foreL','foreR']) expect(covered.has(limb),limb).toBe(true);
      near.restore();
      expect(gear.geometry.drawRange).toEqual(range);
      expect(children.map(o=>o.visible)).toEqual(masks);
      expect(body.group.children).toEqual(children);
    }
  });
}
