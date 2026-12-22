// A hand shuts round what it holds, whatever the pose says; a ticket does not make a fist; an empty hand hangs open.
import { expect, it } from 'vitest';
import { Object3D, Vector3 } from 'three';
import { create } from '../../src/hero/hero';
import { emptyHands } from '../../src/hero/anim/pose';

/** how far the tip of the middle finger is from the wrist (m), after a second of standing */
function reach(name: string | null, shuts = false): number {
  const b = create({ height: 1.7 }, 5, 'npc'), st = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false };
  if (name !== null) { const o = new Object3D(); o.name = name; b.sockets.gripL.add(o); }
  for (let i = 0; i < 60; i++) { emptyHands(b, shuts); b.update(1 / 60, st as never); }
  b.group.updateMatrixWorld(true); const at = (i: number) => new Vector3().setFromMatrixPosition(b.bones[i].matrixWorld);
  return at(b.rig.finger('L', 2, b.rig.fullFingers ? 2 : 1)).distanceTo(at(b.rig.id.handL));
}
it('shuts round what it holds, and only then', () => {
  const empty = reach(null), ticket = reach('ticket'), held = reach('held');
  expect(held).toBeLessThan(empty - 0.015); expect(held).toBeLessThan(ticket - 0.015); expect(reach('hook', true)).toBeCloseTo(held, 3);
}, 20000);
