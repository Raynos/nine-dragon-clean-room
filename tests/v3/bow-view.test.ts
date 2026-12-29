import * as T from 'three/webgpu';
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { bowLens } from '../../src/bow/play';
import { ArcView } from '../../src/bow/view';
import { Dummy } from '../../src/bow/yard';
import { yard } from './bow-yard';

it('keeps both physical plates under the two swept circles before, during and after the demonstration', async () => {
  const { r, plates, demonstrate } = await yard();
  const pair = plates!, dummy = new Dummy(pair);
  const origin = new T.Vector3().copy(r.fighter.eye);
  for (let frame = 0; frame <= 90; frame++) {
    if (frame === 30) demonstrate();
    dummy.draw(1 / 60); dummy.group.updateMatrixWorld(true);
    if (frame % 10) continue;
    for (const ring of pair.rings) {
      const d = new T.Vector3().copy(ring).sub(origin).normalize();
      const hit = new T.Raycaster(origin, d).intersectObject(dummy.group)[0];
      expect(hit.point.distanceTo(new T.Vector3().copy(ring))).toBeLessThan(.1);
      expect(hit.object.visible).toBe(true);
    }
  }
  dummy.stop();
});

for (const [width, height] of [[1440, 900], [402, 874], [874, 402]]) {
  it('leaves the charged aim clear and his hands in frame at ' + width + '×' + height, async () => {
    const { buy, r, haul } = await yard();
    buy();
    const { fight, fighter: f, hand } = r;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(66, width / height), cam = new SpringCamera(fight.phys);
    const view = new ArcView({ scene, camera, cam, fight, id: 'city' }, haul, { device: 'desktop' });
    // An earned bow is ready before draw, and still completely stowed.
    view.draw(1 / 60);
    expect(scene.getObjectByName('Arc crossbow')?.visible).toBe(false);
    hand.tap('holster'); r.run(.4);
    const arc = f.arc!;
    const check = (sight: boolean, charged: boolean) => {
      const lens = bowLens(arc, r.hero.pos, cam)!;
      expect(f.sights).toBe(+sight);
      expect(arc.tension).toBe(+charged);
      camera.position.copy(lens.eye); camera.fov = lens.fov; camera.near = lens.near!;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      view.draw(1 / 60); scene.updateMatrixWorld(true);
      const model = scene.getObjectByName('Arc crossbow')!;
      expect(model.visible).toBe(true);
      expect(model.children.every(o => !o.frustumCulled)).toBe(true);
      const ray = new T.Raycaster(), at = new T.Vector2();
      const first = (x: number, y: number) => {
        ray.setFromCamera(at.set(x, y), camera);
        return ray.intersectObject(model).find(h => h.object.visible)?.object;
      };
      const pose = (sight ? 'sights' : 'drawn') + (charged ? ' charged' : '');
      for (const x of [-8, -4, 0, 4, 8]) for (const y of [-8, -4, 0, 4, 8]) {
        const hit = first(x * 2 / width, y * 2 / height);
        expect(hit?.name, pose + ' at ' + [x, y]).toBeUndefined();
      }
      const grip = model.getObjectByName('Hands on the Arc');
      let visible = 0;
      for (let j = -3; j >= -15 && !visible; j--) for (let i = -15; i <= 15; i++) if (first(i / 16, j / 16) === grip) visible++;
      expect(visible, pose + ' hands').toBeGreaterThan(0);
    };
    check(false, false);
    hand.press('fire'); r.run(.8); check(false, true);
    hand.tap('aim'); r.run(.3); check(true, true);
    hand.release('fire'); r.run(.65); check(true, false);
    hand.tap('holster'); r.run(.2); view.draw(.2);
    expect(scene.getObjectByName('Arc crossbow')!.visible).toBe(false);
    view.stop();
    expect(scene.children).toHaveLength(0);
  });
}
