// Nobody who is carried is farther from whoever carries them than an arm, however the place where both of them stand lies in the city. (Fei hung 500 m from Yun in the cells of mission 17)
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { seat } from '../../src/kit/people';
import { FEI } from '../../src/one/fei';
import { YUN } from '../../src/one/m3/yun-look';
import { Standing } from '../../src/one/standing';

const at = (s: Standing, bone: string): THREE.Vector3 => s.body.bones[s.body.rig.id[bone as never]]!.getWorldPosition(new THREE.Vector3());
const looks = (s: Standing): THREE.Vector3 => s.body.group.getWorldDirection(new THREE.Vector3());
const PLACES = { 'in the city itself': [0, 0, 0, 0], 'in a place far off': [228, 434, -115, 0], 'in a place that lies turned': [-170, 110, 40, 2.3] } as const;

for (const [says, [x, y, z, turn]] of Object.entries(PLACES)) it(`whoever is carried stays with who carries them, ${says}`, () => {
  for (const how of ['onBack', 'onArmL', 'onArmR', 'across'] as const) {
    const city = new THREE.Scene(), place = new THREE.Group(), room = new THREE.Group(); place.position.set(x, y, z); place.rotation.y = turn; city.add(place); place.add(room); city.updateMatrixWorld(true);
    const yun = new Standing(room, YUN, { x: 1, z: 2, facing: 1 }), fei = new Standing(room, FEI, { x: 0, z: 0, facing: 0 });
    for (let i = 0; i < 20; i++) { yun.pos.x += 0.02; yun.draw(1 / 60); seat(fei.body, yun.body, how, yun.facing, 1 / 60); }
    city.updateMatrixWorld(true); expect(fei.body.group.parent, how).toBe(room); expect(at(fei, 'chest').distanceTo(at(yun, 'chest')), how).toBeLessThan(0.7);
    for (const hand of ['handL', 'handR']) expect(at(fei, hand).distanceTo(at(yun, 'chest')), `${how} ${hand}`).toBeLessThan(0.7);
    if (how === 'onBack') expect(looks(fei).dot(looks(yun))).toBeGreaterThan(0.95);
  }
});
