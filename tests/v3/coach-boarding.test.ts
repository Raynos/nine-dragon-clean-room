import { PerspectiveCamera, Scene, type Object3D } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { TrueHead } from '../../src/crowd/true-head';
import { FIRST } from '../../src/one/cabin';
import { passengers } from '../../src/one/crowds';

it('already draws the bag carrier’s close mesh before cutting to Ho', async () => {
  vi.stubGlobal('innerHeight', 900);
  vi.stubGlobal('createImageBitmap', vi.fn());
  const scene = new Scene(), camera = new PerspectiveCamera(52, 1440 / 900);
  const hero = { pos: { x: -1.25, y: .03, z: 11 } };
  const fitted = vi.spyOn(TrueHead, 'on').mockResolvedValue(null);
  camera.position.set(-.63, 2.1, 15.3);
  camera.lookAt(0, 1.35, 0);
  const car = await passengers({ scene, camera, hero });
  const draw = () => {
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    car.tick(1 / 30);
    car.draw(1 / 30);
    const { pos } = car.people.find(a => a.holds?.includes('bag'))!;
    const shown: Object3D[] = [];
    scene.traverseVisible(o => {
      if (o.name.startsWith('resident') && o.parent?.position.distanceTo(pos) === 0) shown.push(o);
    });
    expect(shown).toHaveLength(1);
    return shown[0]!;
  };
  try {
    const before = draw();
    const pairs = fitted.mock.calls.map(([body, name]) => [body.who, name]);
    expect(pairs).toHaveLength(3);
    expect(pairs).toEqual(expect.arrayContaining([['car/0', 'tea-seller'], ['car/6', 'porter'], ['car/7', 'carrier']]));
    hero.pos = { x: 0, y: .03, z: 3.4 };
    camera.position.copy(FIRST.eye);
    camera.lookAt(FIRST.at.x, FIRST.at.y, FIRST.at.z);
    camera.fov = FIRST.fov;
    const first = draw();
    expect(first.name).toBe('resident');
    // The renderer budgets uploads by object. A different mesh can be
    // held for a frame while the bag and both sole shadows are visible.
    expect(before.uuid).toBe(first.uuid);
    expect(fitted.mock.calls.map(([body, name]) => [body.who, name])).toEqual(pairs);
    const [porter] = fitted.mock.calls.find(([, name]) => name === 'porter')!;
    car.aisle.hear('fit', 1.25, 0, hero.pos);
    for (let i = 0; i < 10; i++) draw();
    expect(porter.anim.face.cur.smileL).toBeGreaterThan(.29);
    car.aisle.hear('other', .54, 0, hero.pos);
    for (let i = 0; i < 14; i++) draw();
    expect(porter.anim.face.cur.smileL).toBeLessThan(.04);
    expect(porter.anim.face.cur.wideEyes).toBeGreaterThan(.28);
    const [shopper] = fitted.mock.calls.find(([, name]) => name === 'carrier')!;
    const wrist = () => shopper.doll.wp[shopper.rig.id.handR].y;
    car.aisle.hear('other', 1.44, 0, hero.pos);
    draw();
    expect(wrist()).toBeGreaterThan(1.11);
    car.back();
    for (let i = 0; i < 14; i++) { car.tick(1 / 30); car.draw(1 / 30); }
    expect(wrist()).toBeLessThan(1);
  } finally { car.stop(); fitted.mockRestore(); vi.unstubAllGlobals(); }
}, 30000);
