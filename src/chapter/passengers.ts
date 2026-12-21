import { fromCar, type Rides } from '../core/rides';
import { angDiff } from '../core/rng';
import { M } from '../metrics';
import { coach, handle, seated } from './coach';
import { BENCH, CAB, LEVERS, POST } from '../course/car-plan';
import type { Vec } from '../core/hook';
import type { Figure } from '../town/view';
import { LINE_ID } from '../world/open-rides';
import { PASSENGER_SEATS } from './carriage';

// The train render interpolates translation and yaw between physics ticks.
// Apply that same transform to the floor under each bench, even on a turn.
export function floor(on: Vec & { yaw: number }, at: Vec): Vec {
  const c = Math.cos(on.yaw),
    s = Math.sin(on.yaw);
  return { x: on.x + c * at.x + s * at.z, y: on.y, z: on.z + c * at.z - s * at.x };
}

export function commuters(rides: Rides, k: number, actors: Figure[], driverVisible = true): void {
  const ride = rides.get(LINE_ID),
    moving = Math.min(1, Math.abs(ride.v) / 4);
  for (const [i, places] of PASSENGER_SEATS.entries()) {
    const car = ride.cars[i],
      on = coach(car, k);
    // Seats face across the coach. A bend pulls one row onto its hands
    // just as the opposite row leans back against the pad. Joint vibration
    // follows distance travelled and dies away at the platform.
    const bend = Math.max(-0.073, Math.min(0.073, (ride.v * angDiff(car.prev.yaw, car.pose.yaw) * 0.022) / M.tick));
    for (const { at, yaw, index } of places) {
      const side = Math.sign(at.x),
        end = Math.sign(at.z);
      const wave = moving * Math.sin(ride.s * 1.53 - at.z * 0.71 + index * 0.15);
      const near = Math.abs(at.z) - POST.z < 0.51;
      const grip = near
        ? handle(
            on,
            side * POST.x,
            1.084,
            end * POST.z,
            [-side * 0.92, -0.08, -0.22 * end],
            [side * 0.12, 0.1, -end * 0.96],
            [side * 0.2, -0.69, -end * 0.67]
          )
        : handle(
            on,
            side * 1.13,
            BENCH.seat + 0.054,
            at.z - end * 0.273,
            [-side * 0.88, -0.22, -end * 0.33],
            [-side * 0.12, 0.95, -end * 0.12],
            [side * 0.23, -0.46, -end * 0.81]
          );
      const contact = {
        weight: 1,
        lean: 0.064 + side * bend + wave * 0.018,
        tilt: -wave * 0.02,
        curl: near ? 0.82 : 0.19,
        ...(side * end < 0 ? { left: grip } : { right: grip }),
      };
      actors.push({
        key: 'rail/' + i + '/' + index,
        on,
        pos: seated(on, at),
        facing: on.yaw + yaw,
        pace: 0,
        job: 'sit',
        seat: at.y,
        plain: true,
        sex: (i + index) % 2,
        age: 21 + ((i * 17 + index * 13) % 48),
        contact,
      });
    }
    if (i === 0 && driverVisible) {
      const drive = (d: number) =>
        handle(on, d * LEVERS.x, LEVERS.y, LEVERS.z, [d * 0.09, -0.81, 0.56], [d * 0.22, 0.58, 0.83], [d * 0.83, -0.61, -0.24]);
      actors.push({
        key: 'rail/driver',
        on,
        pos: seated(on, { x: CAB.seat[0], y: BENCH.seat, z: CAB.seat[1] }),
        facing: on.yaw,
        pace: 0,
        job: 'sit',
        seat: BENCH.seat,
        plain: true,
        sex: 1,
        age: 49,
        look: fromCar(on, { x: -bend * 8, y: 1.44, z: 10 }),
        contact: {
          left: drive(1),
          right: drive(-1),
          weight: 1,
          curl: 0.77,
          lean: 0.123 + 0.022 * moving * Math.sin(ride.s * 1.53),
          turn: -bend * 0.86,
        },
      });
    }
  }
}
