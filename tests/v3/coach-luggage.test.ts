// Use the real passengers, poses, hand sockets, bag instances and floor shade.
// CrowdView reads the phone tier when the module loads.
import { PerspectiveCamera, Scene, Vector3, type InstancedBufferGeometry, type Mesh } from 'three/webgpu';
import { afterAll, expect, it, vi } from 'vitest';

afterAll(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('boards with the bag in the passenger’s hand on a phone', async () => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(pointer: coarse)' }));
  vi.stubGlobal('innerHeight', 402);
  const { passengers } = await import('../../src/one/crowds');
  const { Things } = await import('../../src/crowd/things');
  const { FloorShade } = await import('../../src/crowd/floor-shade');
  const held = vi.spyOn(Things.prototype, 'held'), sole = vi.spyOn(FloorShade.prototype, 'sole');
  const scene = new Scene(), camera = new PerspectiveCamera(44, 874 / 402);
  camera.position.set(.62, 1.6, 3.05);
  camera.lookAt(0, 1.32, 1.9);
  camera.updateMatrixWorld();
  const p = await passengers({ scene, camera, hero: { pos: { x: 0, y: .03, z: 3.4 } } });
  try {
    const bag = scene.getObjectByName('bag') as Mesh<InstancedBufferGeometry>;
    for (let frame = 0; frame < 16; frame++) {
      held.mockClear(); sole.mockClear();
      p.tick(1 / 30); p.draw(1 / 30);
      const feet = p.people.find(a => a.holds?.includes('bag'))!.pos;
      expect(sole.mock.calls.filter(([x, , z]) => Math.hypot(x - feet.x, z - feet.z) < .5)).toHaveLength(2);
      expect(bag.visible).toBe(true);
      expect(bag.geometry.instanceCount).toBe(1);
      const [, doll, x, y, z, facing] = held.mock.calls.find(([kind]) => kind === 'bag')!;
      const hand = doll!.wp[doll!.rig.id.handL].clone().applyAxisAngle(new Vector3(0, 1, 0), facing);
      const { iX, iY, iZ } = bag.geometry.attributes;
      // The wire sits six centimetres down the palm from the wrist.
      const grip = new Vector3(iX.getW(0) - x, iY.getW(0) - y + .06, iZ.getW(0) - z);
      expect(grip.distanceTo(hand)).toBeLessThan(.001);
    }
  } finally { p.stop(); }
}, 30000);
