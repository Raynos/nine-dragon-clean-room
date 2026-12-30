import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { FloorShade, underLamps } from '../../src/crowd/floor-shade';

function casts(shade: FloorShade) {
  const g = shade.mesh.geometry as THREE.InstancedBufferGeometry, at = g.getAttribute('iAt'), how = g.getAttribute('iHow');
  return Array.from({ length: g.instanceCount }, (_, i) => ({
    dx: how.getX(i), dz: how.getY(i), length: how.getZ(i), dark: at.getW(i),
  })).filter(p => p.length > 0);
}

it('casts away from the brightest two lamps, in proportion to the floor light, then fades as a circuit dies', () => {
  const scene = new THREE.Scene(), shade = new FloorShade(); let power = 1;
  underLamps(scene, { onFloor(x, y, z, light) {
    expect([x, y, z]).toEqual([10, 250, -8]);
    light(2, 4, 0, 2 * power); light(0, 3, -3, power); light(-2, 4, 0, .2 * power);
  } });
  const draw = () => { shade.begin(scene); shade.add('porter', 10, 250, -8, 1.8, 4); shade.end(); return casts(shade); };
  const a = draw();
  expect(a).toHaveLength(2);
  expect(a[0].dx).toBeCloseTo(1); expect(a[0].length).toBeCloseTo(2 * 1.8 / (4 - 1.8));
  expect(a[1].dz).toBeCloseTo(-1); expect(a[1].length).toBeLessThanOrEqual(2.61);
  expect(a[0].dark).toBeCloseTo(a[1].dark * 2);
  power = 0;
  expect(draw()[0].dark).toBeLessThan(a[0].dark);
  for (let i = 0; i < 36; i++) draw();
  expect(draw()).toEqual([]);
  expect(shade.mesh.visible).toBe(true); // the contact remains
});

it('lets no city light through to a set with its own local coordinates', () => {
  const scene = new THREE.Scene(), set = new THREE.Group(), shade = new FloorShade();
  set.position.y = 250; scene.add(set);
  underLamps(scene, { onFloor() { throw Error('used world lamps at a local point'); } });
  shade.begin(set); shade.add('passenger', 0, .03, 0, 1.7, 5); shade.end();
  expect(casts(shade)).toEqual([]);
});
