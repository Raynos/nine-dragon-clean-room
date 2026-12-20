import * as THREE from 'three/webgpu';
import type { Ride } from '../core/rides';
import type { Vec } from '../core/hook';
import type { StackRailSpec } from '../ground/stack-rail';
import { railPaint } from './livery';
import { platform, viaduct } from './viaduct';
import { Carriage } from './train';

export function stackLine(scene: THREE.Scene, ride: Ride, phone: boolean) {
  const spec = ride.spec as Partial<StackRailSpec>;
  if (!spec.platforms || !spec.bearings) return null;
  const { material, stop } = railPaint(spec.platforms);
  const { geometry, piers, hangers } = viaduct(spec as StackRailSpec, ride.track);
  const beam = new THREE.Mesh(geometry, material);
  beam.name = 'Through-Tower monorail';
  scene.add(beam);
  for (const [i, s] of spec.platforms.entries()) {
    const roof = new THREE.Mesh(platform(s, i), material);
    roof.name = s.name + ' station';
    scene.add(roof);
  }
  const cars = ride.cars.map((_, i) => new Carriage(scene, material, i, phone));
  return {
    piers, hangers, cars,
    draw(eye: Vec, k: number, rider: Vec) {
      stop.value = ride.at ?? ride.to ?? 0;
      for (const car of cars) car.update(ride, eye, k, rider);
    },
  };
}
