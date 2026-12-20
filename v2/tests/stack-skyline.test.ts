import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Skin } from '../src/cityscape/faces';
import { highStreet, liftHeight } from '../src/cityscape/high-street';
import { platform } from '../src/cityscape/viaduct';
import { PLATFORMS } from '../src/ground/stack-rail';

it('keeps the first street well open beyond the real bridge', () => {
  const skin = new Skin();
  for (let d = 0; d < 138; d += .25)
    expect(skin.inside(-104 + d, 250.23 + 1.8 * d, -28.12)).toBe(false);
});

it('runs the goods cage between the bridge roof and the flats on both tiers', () => {
  for (const phone of [true, false]) {
    const { lift, fixed } = highStreet(new THREE.MeshBasicMaterial(), phone);
    lift.position.set(-56.35, 0, -26.16);
    const box = new THREE.Box3().setFromObject(lift);
    expect(box.min.x).toBeGreaterThan(-58.5 + 1.75);
    expect(box.max.x).toBeLessThan(-55.8);
    const positions = fixed.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      if (x > -90 && x < -72 && z > -38 && z < -22 && y < 284) throw new Error('piece intrudes on Pigeon Roofs');
    }
    const heights = Array.from({ length: 351 }, (_, i) => liftHeight(i / 10));
    expect(heights[0]).toBe(heights.at(-1));
    expect(Math.min(...heights) + box.min.y).toBeGreaterThan(260);
    expect(Math.max(...heights) + box.max.y).toBeLessThan(292);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(28);
  }
});

it('keeps the moving passenger camera below the departure boards', () => {
  const index = PLATFORMS.findIndex(s => s.district === 'square');
  const roof = new THREE.Mesh(platform(PLATFORMS[index], index), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const cast = new THREE.Raycaster();
  cast.far = 1.5;
  const cam = new THREE.PerspectiveCamera(66, 1.69, .05, 200);
  cam.rotation.set(-.22, -2.49, 0, 'YXZ');
  for (let x = -26; x < -19; x += .1) {
    cam.position.set(x, 264.23, -16.27);
    cam.updateMatrixWorld();
    for (const u of [-.4, 0, .4]) {
      cast.setFromCamera(new THREE.Vector2(u, 0), cam);
      expect(cast.intersectObject(roof)).toHaveLength(0);
    }
  }
});
