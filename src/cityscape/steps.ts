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
import { POLE, sleeve } from './barber';
import { StairFire } from './stair-fire';
import { Landings } from './landings';
import { Freight, grade } from './trolley';

export class Steps {
  readonly group = new THREE.Group();
  private readonly freight: Freight;
  private readonly landings: Landings;
  private readonly emergency: StairFire;
  private readonly rotor: THREE.Mesh;
  private readonly pole: THREE.Mesh;
  constructor(scene: THREE.Scene, private phone: boolean) {
    this.group.name = 'Eighteen Steps';
    const material = workshopMetal(), track = new Geo();
    this.freight = new Freight(material);
    this.emergency = new StairFire(material, phone);
    this.group.add(this.emergency.group);
    const town = new THREE.Group();
    town.position.y = SQUARE_Y;
    signs(town);
    this.landings = new Landings(town,material,phone);
    // Use one spatially clipped batch for the rails and arches.
    // The grade follows the mover in world space; the rest is local.
    grade(track.at(0, -SQUARE_Y, 0), phone);
    track.pop();
    bridges(track, phone);
    town.add(streetSet(track.build(), material));
    const rotor = new Geo();
    fanRotor(rotor, phone);
    this.rotor = new THREE.Mesh(rotor.build(), material);
    this.rotor.position.set(FAN.x, FAN.y, FAN.z);
    town.add(this.rotor);
    const stripes = new Geo();
    sleeve(stripes, phone);
    this.pole = new THREE.Mesh(stripes.build(), material);
    this.pole.position.set(POLE.x, POLE.y, POLE.z);
    town.add(this.pole);
    for (const build of [head, terraces, waterworks, underpass]) {
      const g = new Geo(); build(g, phone);
      town.add(streetSet(g.build(), material));
    }
    this.group.add(town);
    this.group.add(this.freight.group);
    scene.add(this.group);
  }

  detachDetails(): void { this.landings.release(); }

  update(eye: Vec, seconds: number, trolley: Trolley['state'], fire: StepsFire['state']) {
    this.group.visible = Math.abs(eye.z - 82) < (this.phone ? 67 : 92) && Math.abs(eye.y - 240) < 71;
    this.landings.update(eye,seconds);
    if (!this.group.visible) return;
    this.rotor.rotation.y = seconds * 1.772;
    this.pole.rotation.y = seconds * 1.58;
    this.freight.update(seconds, trolley);
    this.emergency.update(seconds, fire);
  }
}
