// Whoever is carried is put on the back in the city's metres. Where the place hangs in the city somewhere else, that was told twice: Fei was far away (m17), and his arms reached for the sky (m2).
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Standing } from '../../src/one/standing';
import { onHerBack } from '../../src/one/m17/garden';
import { FEI } from '../../src/one/fei';
import { YUN } from '../../src/one/m3/yun-look';

it('Fei sits on Yun\'s back wherever the place hangs in the city', () => {
  for (const turn of [0, 2]) {
    const city = new THREE.Scene(), place = new THREE.Group(); place.position.set(228, 434, -115); place.rotation.y = turn; city.add(place); city.updateMatrixWorld(true);
    const yun = new Standing(place, YUN, { x: 1, z: 2, facing: 1 }), fei = new Standing(place, FEI, { x: 0, z: 0, facing: 0 }); onHerBack(yun, fei);
    for (let i = 0; i < 20; i++) { yun.draw(1 / 60); fei.draw(1 / 60); } city.updateMatrixWorld(true);
    const at = (s: Standing, bone: string): THREE.Vector3 => s.body.bones[s.body.rig.id[bone as never]]!.getWorldPosition(new THREE.Vector3());
    expect(fei.body.group.parent).toBe(place); expect(at(fei, 'chest').distanceTo(at(yun, 'chest'))).toBeLessThan(0.6);
    for (const hand of ['handL', 'handR']) expect(at(fei, hand).distanceTo(at(yun, 'neck')), hand).toBeLessThan(0.6);
  }
});
