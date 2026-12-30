import { Line3, Matrix4, Scene, type Mesh, type SkinnedMesh, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { HO, lidOf } from '../../src/foes/clips/crew';
import { crooked } from '../../src/one/crooked';
import { Standing } from '../../src/one/standing';

it('keeps two gloved fingers under the moving lip, then lets the helmet slip back over his ear', () => {
  const stage = new Scene(), ho = new Standing(stage, HO, { x: 0, z: 1.9, facing: 0 }, { bucket: true });
  const { body } = ho, { rig, bones } = body, hat = lidOf(body)!;
  const brim = (hat.children[0] as Mesh).geometry.attributes.position;
  const push = crooked(body, hat), askew = hat.quaternion.clone(), wrist = bones[rig.id.handR];
  const glove = body.meshes.find(o => o.name === 'skin') as SkinnedMesh;
  const { position, skinIndex } = glove.geometry.attributes;
  const index = [1, 2].map(f => rig.finger('R', f, 2));
  const pads = index.map(j => Array.from({ length: skinIndex.count }, (_, i) => i)
    .filter(i => skinIndex.getX(i) === j));
  // Follow the lower edge of the rolled return on the right side.
  const lip: Line3[] = [];
  const onLip = (i: number) => new Vector3().fromBufferAttribute(brim, i);
  for (let i = 1; i + 27 < brim.count; i += 27) {
    const a = onLip(i);
    if (a.x < -.045 && a.z > 0) lip.push(new Line3(a, onLip(i + 27)));
  }
  const at = new Vector3(), point = new Vector3(), local = new Matrix4(), prev = new Vector3();
  const advance = (t: number | null) => {
    ho.gesture = t === null ? null : .15 * t;
    ho.tick(1 / 30); ho.draw(1 / 30); push(1 / 30, t);
    stage.updateMatrixWorld();
    wrist.getWorldPosition(at);
  };
  try {
    ho.looks = () => ({ x: 0, y: 0, z: 3.4 }); ho.bears = 'bucket';
    for (let i = 0; i < 24; i++) advance(0);
    prev.copy(at);
    for (let i = 0; i <= 100; i++) {
      const t = i / 135; advance(t);
      expect(at.distanceTo(prev)).toBeLessThan(.056);
      prev.copy(at);
      if (t < .21 || t > .312) continue;
      // The leather still meets the sleeve when the palms turn in
      // opposite directions to lift the two props.
      for (const side of ['L', 'R'] as const) {
        const hand = rig.id['hand' + side], turn = bones[rig.id['twist' + side]].rotation.y;
        const q = bones[hand].quaternion.clone().multiply(rig.localQ[hand].clone().invert());
        expect(Math.abs(turn)).toBeGreaterThan(.08);
        expect(Math.tan(turn)).toBeCloseTo(q.y / q.w, 5);
      }
      local.copy(hat.matrixWorld).invert().multiply(glove.matrixWorld);
      for (const pad of pads) {
        let gap = Infinity;
        for (const j of pad) {
          glove.applyBoneTransform(j, at.fromBufferAttribute(position, j)).applyMatrix4(local);
          expect(at.y).toBeLessThan(-.009);
          for (const edge of lip) gap = Math.min(gap, edge.closestPointToPoint(at, true, point).distanceTo(at));
        }
        expect(gap).toBeLessThan(.003);
      }
      if (i === 40) expect(hat.quaternion.angleTo(askew)).toBeGreaterThan(.09);
    }
    expect(hat.quaternion.angleTo(askew)).toBeLessThan(.0001);
    // Answering early does not leave the helmet tilted up for the next line.
    advance(.29); prev.copy(at);
    advance(null);
    expect(at.distanceTo(prev)).toBeLessThan(.1);
    for (let i = 0; i < 15; i++) advance(null);
    expect(hat.quaternion.angleTo(askew)).toBeLessThan(.0001);
    expect(at.y).toBeLessThan(1.25);
  } finally { ho.stop(); }
});
