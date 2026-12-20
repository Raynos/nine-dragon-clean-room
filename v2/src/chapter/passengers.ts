import { drawn, type Rides } from '../core/rides';
import { BENCH, CAB } from '../course/car-plan';
import type { Vec } from '../core/hook';
import type { Figure } from '../town/view';
import { LINE_ID } from '../world/open-rides';
import { PASSENGER_SEATS } from './carriage';

// The train render interpolates translation and yaw between physics ticks.
// Apply that same transform to the floor under each bench, even on a turn.
export function floor(on: Vec & { yaw: number }, at: Vec): Vec {
  const c = Math.cos(on.yaw), s = Math.sin(on.yaw);
  return { x: on.x + c * at.x + s * at.z, y: on.y, z: on.z + c * at.z - s * at.x };
}

export function commuters(rides: Rides, k: number, actors: Figure[]): void {
  const { cars } = rides.get(LINE_ID);
  for (const [i, places] of PASSENGER_SEATS.entries()) {
    const on = drawn(cars[i], k);
    for (const { at, yaw, index } of places) {
      actors.push({ key: 'rail/' + i + '/' + index, on, pos: floor(on, at), facing: on.yaw + yaw,
        pace: 0, job: 'sit', seat: at.y, plain: true, sex: (i + index) % 2, age: 21 + (i * 17 + index * 13) % 48 });
    }
    if (i === 0) actors.push({ key: 'rail/driver', on, pos: floor(on, { x: CAB.seat[0], y: 0, z: CAB.seat[1] }),
      facing: on.yaw, pace: 0, job: 'sit', seat: BENCH.seat, plain: true, sex: 1, age: 49 });
  }
}
