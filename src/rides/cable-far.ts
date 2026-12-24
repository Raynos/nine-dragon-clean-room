// The other cable car as one sees it, twelve metres off: the same car the other way round, with its red brake handle on the roof, the
// lamp his hook bites on, and the rescue plank between the two as long as it lies. Where it all is says move/gap.ts; this only draws it.
//
// Cost: the car's own draws (cable-look.ts), and one more for the plank.
import * as THREE from 'three/webgpu';
import { Shape } from '../look/parts/shape';
import type { Vec } from '../core/hook';
import { CUBE_HALF } from '../core/space';
import { drawn, type Ride } from '../core/rides';
import { HANDLE, PLANK } from '../move/gap';
import { CABLE_CAR } from '../move/cars';
import { BRAKE } from '../look/kit/car';
import { PAINTS, plain, type CableLook } from './cable-look';

/** An aluminium rescue plank: two rails, rungs with holes between them, and hooks at both ends. It lies along z, `long` metres, its top at y = 0. */
export function plankShape(long: number, half = PLANK.half, thick = PLANK.thick): Shape {
  const s = new Shape(), metal = plain(0.34, 0.33, 0.31, { metal: 0.9, grime: 0.35 }), n = Math.round(long / 0.3);
  for (const e of [-1, 1]) { s.box([e * half - 0.03, -thick - 0.05, -long / 2], [e * half + 0.03, 0.012, long / 2], metal, { bevel: 0.008 }); for (const z of [-1, 1]) s.tube([[e * half, 0, z * long / 2], [e * half, -0.02, z * (long / 2 + 0.12)], [e * half, -0.16, z * (long / 2 + 0.13)]], 0.022, PAINTS.red, 6, true); }
  s.box([-half + 0.03, -thick, -long / 2], [half - 0.03, -0.004, long / 2], plain(0.2, 0.19, 0.18, { metal: 0.85, grime: 0.6 }));
  for (let i = 0; i < n; i++) s.box([-half + 0.03, -0.006, -long / 2 + (i + 0.5) * long / n - 0.02], [half - 0.03, 0.004, -long / 2 + (i + 0.5) * long / n + 0.02], metal, { skip: 'y' });
  for (const z of [-1, 1]) s.box([-half + 0.03, -0.003, z * (long / 2 - 0.35) - 0.12], [half - 0.03, 0.006, z * (long / 2 - 0.35) + 0.12], PAINTS.red, { skip: 'y' });
  return s;
}

export interface FarCarView { group: THREE.Group; /** once a picture, `k` of the way from the last tick to this one */ update(ride: Ride, cars: { plank: { a: Vec; b: Vec } | null; pulled: number }, k?: number): void }
export function farCar(look: CableLook): FarCarView {
  const group = new THREE.Group(), car = look.car({ hatch: true, seed: 5, number: 5, bracket: 'far', brake: { at: [HANDLE.x, CABLE_CAR.roof, HANDLE.z], turn: 0 } }); let wood: THREE.Mesh | null = null, long = 0; const a = new THREE.Vector3(), b = new THREE.Vector3();
  group.add(car);
  return { group, update(ride, cars, k = 1) {
    const { pose } = ride.cars[0], at = drawn(ride.cars[0], k); car.position.set(at.x, at.y, at.z); car.quaternion.set(pose.rot.x, pose.rot.y, pose.rot.z, pose.rot.w); car.visible = Math.abs(at.z) < CUBE_HALF - 7; /* (it is 12 m long: past the city's side nothing is drawn) */
    if (car.lever) car.lever.rotation.x = (BRAKE.off + (BRAKE.on - BRAKE.off) * cars.pulled) * Math.PI / 180;
    if (!cars.plank) { if (wood) wood.visible = false; return; }
    a.set(cars.plank.a.x, cars.plank.a.y, cars.plank.a.z); b.set(cars.plank.b.x, cars.plank.b.y, cars.plank.b.z); const l = a.distanceTo(b);
    if (!wood || Math.abs(l - long) > 0.05) { if (wood) { group.remove(wood); wood.geometry.dispose(); } long = l; wood = look.mesh(plankShape(l)); group.add(wood); }
    wood.visible = true; wood.position.copy(a).add(b).multiplyScalar(0.5); wood.position.y += 2 * PLANK.thick; wood.lookAt(b);
  } };
}
