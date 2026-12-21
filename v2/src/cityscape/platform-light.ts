// The long hood above the centre door spreads a warm stripe down onto
// the sill. Its position is interpolated by Carriage before each draw.
import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Lamp } from '../look/lamps';
import type { StackRailSpec } from '../ground/stack-rail';
import { HALF } from '../course/car-plan';

export const HOOD = { y: 2.653, out: HALF.x + .095 };
type Platform = StackRailSpec['platforms'][number];

export function platformLight(platform: Platform) {
  const [x, y, z] = platform.at;
  const { sideX, sideZ, canopy } = platform;
  const source = new T.Vector3();
  const lamp: Lamp = { x, y, z, r: 1, g: .548, b: .215, power: 0, radius: 4.96 };
  const beam = new T.Vector3();
  return {
    lamp, beam,
    follow(car: Pick<T.Object3D, 'position' | 'quaternion'>, eye: Vec) {
      // The train reverses on the same bearings. Switching sides based on
      // velocity would send the light through the carriage on departure.
      source.set(HOOD.out, HOOD.y, 0).applyQuaternion(car.quaternion).add(car.position);
      const along = (source.x-x)*sideZ - (source.z-z)*sideX;
      const half = canopy.length / 2;
      const gate = (1 - T.MathUtils.smoothstep(Math.abs(along), half - .6, half + 4.2)) *
        (1 - T.MathUtils.smoothstep(Math.abs(y - car.position.y), .12, .7)) *
        (1 - T.MathUtils.smoothstep(Math.abs(z - car.position.z), .2, 1.35));
      // Centre the pool just beyond the lens. It falls short of the rear
      // wall. The far return on the stanchions belongs to the rail paint.
      lamp.x = source.x;
      lamp.y = source.y - .28;
      lamp.z = source.z + 1.435;
      const distance = Math.hypot(eye.x-lamp.x,eye.y-lamp.y,eye.z-lamp.z);
      lamp.power = 26.4 * gate * (1 - T.MathUtils.smoothstep(distance, 15, 26));
      beam.set(source.x, source.y, gate);
    },
  };
}
