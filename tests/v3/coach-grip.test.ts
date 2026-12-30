import { Quaternion, Scene, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { HO } from '../../src/foes/clips/crew';
import { Standing } from '../../src/one/standing';

it('keeps the bail across the knuckles while Ho offers, lowers and carries the bucket', () => {
  const scene = new Scene(), ho = new Standing(scene, HO, { x: 0, z: 1.9, facing: .41 }, { bucket: true });
  const { body } = ho, { rig, bones } = body, grip = body.sockets.gripL;
  const bucket = grip.children.find(o => o.userData.level)!;
  const at = (i: number) => bones[i].getWorldPosition(new Vector3());
  const orient = (i: number) => bones[i].getWorldQuaternion(new Quaternion());
  const s = body.body.s, { id } = rig;
  let skew = 0, bend = 0, thumb = 0, turn = 0;
  const previous = new Quaternion();
  try {
    for (let i = 0; i < 198; i++) {
      ho.bears = i < 135 ? 'bucket' : null;
      ho.gesture = i < 135 ? i / 65 : null;
      ho.tick(1 / 30); ho.draw(1 / 30); scene.updateMatrixWorld();
      const wire = new Vector3(-1, 0, 0).transformDirection(bucket.matrixWorld);
      const palm = new Vector3(0, 1, 0).transformDirection(grip.matrixWorld);
      skew = Math.max(skew, wire.angleTo(palm));
      const finger = rig.finger('L', 0, 2), pad = new Vector3(0, .019 * s, 0)
        .applyQuaternion(orient(finger)).add(at(finger));
      pad.sub(grip.getWorldPosition(new Vector3())).divideScalar(s);
      thumb = Math.max(thumb, pad.addScaledVector(wire, -wire.dot(pad)).length());
      const q = orient(id.handL), hand = new Vector3(0, 1, 0).applyQuaternion(q);
      bend = Math.max(bend, hand.angleTo(at(id.handL).sub(at(id.foreL))));
      if (i) turn = Math.max(turn, previous.angleTo(q));
      previous.copy(q);
    }
    expect(skew).toBeLessThan(.001);
    expect(turn).toBeLessThan(.43);
    expect(bend).toBeLessThan(.75);
    expect(thumb).toBeLessThan(.049);
    expect(rig.fullFingers).toBe(true);
  } finally { ho.stop(); }
});
