import * as THREE from 'three/webgpu';
import { streetSet } from '../look/ranges';
import type { Trolley } from '../chapter/trolley';
import type { StepsFire } from '../chapter/steps-fire';
import type { Vec } from '../core/hook';
import { SQUARE_Y } from '../ground/atlas';
import { bridges, head, signs, terraces, waterworks } from './stair-street';
import { Geo } from '../look/geo';
import { workshopMetal } from './hoist';
import { FAN, fanRotor, underpass } from './bridge-house';
import { StairFire } from './stair-fire';
import { Freight, grade } from './trolley';

export class Steps {
  readonly group = new THREE.Group();
  private readonly freight: Freight;
  private readonly emergency: StairFire;
  private readonly rotor: THREE.Mesh;
  constructor(scene: THREE.Scene, private phone: boolean) {
    this.group.name = 'Eighteen Steps';
    const material = workshopMetal(), track = new Geo();
    this.freight = new Freight(material);
    this.emergency = new StairFire(material, phone);
    this.group.add(this.emergency.group);
    grade(track, phone);
    const town = new THREE.Group();
    town.position.y = SQUARE_Y;
    signs(town);
    const rotor = new Geo();
    fanRotor(rotor, phone);
    this.rotor = new THREE.Mesh(rotor.build(), material);
    this.rotor.position.set(FAN.x, FAN.y, FAN.z);
    town.add(this.rotor);
    for (const build of [bridges, head, terraces, waterworks, underpass]) {
      const g = new Geo(); build(g, phone);
      town.add(streetSet(g.build(), material));
    }
    this.group.add(town);
    this.group.add(this.freight.group, streetSet(track.build(), material));
    scene.add(this.group);
  }

  update(eye: Vec, seconds: number, trolley: Trolley['state'], fire: StepsFire['state']) {
    this.group.visible = Math.abs(eye.z - 82) < (this.phone ? 67 : 92) && Math.abs(eye.y - 240) < 71;
    if (!this.group.visible) return;
    this.rotor.rotation.y = seconds * 1.772;
    this.freight.update(seconds, trolley);
    this.emergency.update(seconds, fire);
  }
}
