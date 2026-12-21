import * as THREE from 'three/webgpu';
import type { Ride } from '../core/rides';
import type { Vec } from '../core/hook';
import type { StackRailSpec } from '../ground/stack-rail';
import { railPaint } from './livery';
import { platform, viaduct } from './viaduct';
import { Carriage } from './train';
import { platformLight } from './platform-light';
import { PostTrain } from './post-train';

export function stackLine(scene: THREE.Scene, ride: Ride, phone: boolean) {
  const spec = ride.spec as Partial<StackRailSpec>;
  if (!spec.platforms || !spec.bearings) return null;
  const platformAt = spec.platforms.find(p => p.district === 'station');
  const spill = platformAt && platformLight(platformAt);
  const { material, stop } = railPaint(spec.platforms, spill?.beam);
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
  const station = spec.platforms.findIndex((s) => s.district === 'station');
  const post = station < 0 ? null : new PostTrain(scene, material, phone, station, spec.platforms[station].door);
  return {
    piers, hangers, cars, lamp: spill?.lamp,
    draw(eye: Vec, k: number, rider: Vec) {
      stop.value = ride.at ?? ride.to ?? 0;
      post?.update(eye, ride, k);
      for (const car of cars) car.update(ride, eye, k, rider);
      if (cars[1]) spill?.follow(cars[1].group, eye);
    },
  };
}
