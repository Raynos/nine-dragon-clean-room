import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { xyz } from './space.mjs';
import { bit } from './volume.mjs';
import { add } from './geometry.mjs';
import { markLine } from './scene.mjs';

/** At rest at both ends. Same triangular or trapezoidal speed profile as Ride.eta.
 * Dwell, door travel and recovery are explicit, never folded into walking distance. */
export function travelTime(length, speed, accel, wait = 0, slide = 0) {
  if (!(length >= 0 && speed > 0 && accel > 0 && wait >= 0 && slide >= 0)) throw new Error('Invalid ride motion');
  if (!length) return 0;
  const peak = Math.min(speed, Math.sqrt(length * accel));
  return wait + slide + 2 * peak / accel + Math.max(0, length - peak * peak / accel) / peak;
}

export async function transit({ load, root, cards }, world, M) {
  const [{ Physics }, train, { CAR }, cable] = await Promise.all([
    'src/core/physics.ts', 'src/rides/city-train.ts', 'src/rides/train.ts', 'src/one/m1/line.ts',
  ].map(load));
  const phys = await Physics.create(), rides = [];
  const register = (r) => {
    if (r.path.length < 2 || r.stops.length < 2) throw new Error('No usable trajectory ' + r.id);
    for (const p of r.stops) world.mark(p.at, bit.travel | bit.portal);
    for (let i = 1; i < r.path.length; i++) {
      const a = r.path[i - 1], b = r.path[i];
      markLine(world, a, b, bit.travel);
      if (r.roof > 0) markLine(world, add(a, [0, r.roof, 0]), add(b, [0, r.roof, 0]), bit.travel);
    }
    rides.push(r);
  };
  try {
    for (const { id } of cards) {
      const f = 'src/districts/' + id + '/' + (id === 'pot-line' ? 'train' : 'ride') + '.ts';
      if (!existsSync(join(root, f))) continue;
      const { make, paceAt } = await load(f);
      const ride = make(phys), { spec, track } = ride, rail = spec.kind === 'rail';
      const speed = typeof spec.speed === 'function' ? spec.speed() : spec.speed ?? (rail ? M.railSpeed : M.liftSpeed);
      const wait = rail ? M.railDwell : M.liftWait, accel = rail ? M.railAccel : M.liftAccel, slide = spec.car.slide ?? 0;
      const stops = spec.stops.map((s) => ({ id: s.id, at: xyz(s.at), along: track.nearest(s.at).s }));
      const n = Math.ceil(track.length * 2);
      const path = Array.from({ length: n + 1 }, (_, i) => xyz(track.at(i / n * track.length)));
      const times = [];
      for (let i = 1; i < stops.length; i++) {
        const length = Math.abs(stops[i].along - stops[i - 1].along);
        const boarded = paceAt ? Math.max(...Array.from({ length: 101 }, (_, j) => paceAt(j / 100))) : speed;
        times.push({ length, wait, slide, speed: boarded, accel, lowerSeconds: travelTime(length, boarded, accel, wait, slide),
          extraWaitAfterStop: rail ? 0 : M.liftStay - M.liftWait, recovery: 'time after a missed boarding in play' });
      }
      const roof = Math.max(0, ...[...spec.car.boxes, ...(spec.car.lid ? [spec.car.lid] : [])].map((b) => b.y + b.hy));
      register({ id: spec.id, kind: spec.kind, path, roof, stops, times, source: f });
    }
    const straight = ([a, b]) => {
      const n = Math.ceil(Math.hypot(...b.at.map((q, j) => q - a.at[j])) * 2);
      return Array.from({ length: n + 1 }, (_, i) => a.at.map((v, j) => v + i / n * (b.at[j] - v)));
    };
    const { TRACK } = train;
    const end = (id, x) => ({ id, at: [x, TRACK.y + CAR.rails, TRACK.z] });
    const stops = [end('west', TRACK.from), end('east', TRACK.to)];
    register({ id: 'city-train', kind: 'train', path: straight(stops), stops, roof: CAR.roof - CAR.rails,
      source: 'src/rides/city-train.ts', issue: 'visible track limits, time the coach under story control' });
    const line = Object.entries(cable.STOPS).map(([id, z]) => ({ id, at: [cable.X, cable.FLOOR, z] }));
    register({ id: 'm1-cable', kind: 'cable', path: straight(line), stops: line,
      source: 'src/one/m1/line.ts', issue: 'time the ride, fight and recovery at the car' });
    return rides;
  } finally {
    phys.world.free();
  }
}
