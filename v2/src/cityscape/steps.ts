import * as THREE from 'three/webgpu';
import type { Trolley } from '../chapter/trolley';
import type { StepsFire } from '../chapter/steps-fire';
import type { Vec } from '../core/hook';
import { Geo } from '../look/geo';
import { workshopMetal } from './hoist';
import { Freight, grade } from './trolley';

export class Steps {
  readonly group = new THREE.Group();
  private readonly freight: Freight;
  constructor(scene: THREE.Scene, private phone: boolean) {
    this.group.name = 'Eighteen Steps';
    const material = workshopMetal(), track = new Geo();
    this.freight = new Freight(material);
    grade(track, phone);
    this.group.add(this.freight.group, new THREE.Mesh(track.build(), material));
    scene.add(this.group);
  }

  update(eye: Vec, seconds: number, trolley: Trolley['state'], _fire: StepsFire['state']) {
    this.group.visible = Math.abs(eye.z - 82) < (this.phone ? 67 : 92) && Math.abs(eye.y - 240) < 71;
    if (!this.group.visible) return;
    this.freight.update(seconds, trolley);
  }
}
