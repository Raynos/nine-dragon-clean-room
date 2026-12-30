import { Group, Mesh, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { Inside } from '../../src/hero/inside';
import { idleState } from '../../src/hero/state';

for (const tier of ['heroPhone','hero'] as const) {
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
