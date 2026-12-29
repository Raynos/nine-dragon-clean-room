import { PerspectiveCamera, Scene, type Object3D } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { FIRST } from '../../src/one/cabin';
import { passengers } from '../../src/one/crowds';

it('already draws the bag carrier’s close mesh before cutting to Ho', async () => {
  vi.stubGlobal('innerHeight', 900);
  const scene = new Scene(), camera = new PerspectiveCamera(52, 1440 / 900);
  const hero = { pos: { x: -1.25, y: .03, z: 11 } };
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
    hero.pos = { x: 0, y: .03, z: 3.4 };
    camera.position.copy(FIRST.eye);
    camera.lookAt(FIRST.at.x, FIRST.at.y, FIRST.at.z);
    camera.fov = FIRST.fov;
    const first = draw();
    expect(first.name).toBe('resident');
    // The renderer budgets uploads by object. A different mesh can be
    // held for a frame while the bag and both sole shadows are visible.
    expect(before.uuid).toBe(first.uuid);
  } finally { car.stop(); vi.unstubAllGlobals(); }
}, 30000);
