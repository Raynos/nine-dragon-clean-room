import { Matrix4, Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { idleState } from '../../src/hero/state';
import { Shadows } from '../../src/town/light';

function planted() {
  const actor = create({}, 1, 'npc'), st = idleState();
  st.pos = { x: -82, y: 250.03, z: -41 };
  st.facing = Math.PI / 2;
  actor.update(1 / 60, st);
  return { actor, st };
}

describe('contact shadows', () => {
  it('places the courier and both soles in the crowd batch, including after a turn', () => {
    const { actor, st } = planted(), mesh = new Shadows(3, null);
    for (const angle of [Math.PI / 2, -Math.PI / 3]) {
      st.facing = angle;
      actor.update(1 / 60, st);
      mesh.begin();
      mesh.end(mesh.feet(0, actor, true));
      expect(mesh.count).toBe(3);
      const matrix = new Matrix4(), soles = mesh.geometry.getAttribute('aSole');
      for (const [i, id] of [actor.rig.id.toeL, actor.rig.id.toeR].entries()) {
        mesh.getMatrixAt(i + 1, matrix);
        const p = new Vector3().setFromMatrixPosition(matrix), toe = new Vector3().setFromMatrixPosition(actor.bones[id].matrixWorld);
        expect(Math.hypot(p.x - toe.x, p.z - toe.z)).toBeLessThan(0.16);
        expect(soles.getX(i + 1)).toBeGreaterThan(0.1);
      }
    }
  });

  it('clears reused slots and removes airborne or hidden contacts', () => {
    const { actor, st } = planted(), mesh = new Shadows(1, null);
    mesh.begin();
    expect(mesh.feet(0, actor)).toBe(1);
    mesh.begin();
    expect(mesh.geometry.getAttribute('aSole').getX(0)).toBe(0);
    actor.group.visible = false;
    expect(mesh.feet(0, actor, true)).toBe(0);
    actor.group.visible = true;
    st.grounded = false;
    actor.update(1 / 60, st);
    expect(mesh.feet(0, actor, true)).toBe(0);
  });
});
