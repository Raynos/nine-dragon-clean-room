/** The plan's rides as core/rides.ts runs them, and the platforms they stop at. Plain data: no physics here. */
import type { CityPlan, CityState, RideLine, Station, Vec3 } from '../city/types';
import type { BoxCol } from '../core/physics';
import { turn } from '../core/physics';
import type { RideSpec } from '../core/rides';
import { Track } from '../core/track';
import { CAGE, GAP, TRAM } from '../course/cars';

const vec = (p: Vec3) => ({ x: p[0], y: p[1], z: p[2] });
export const isRail = (r: RideLine): boolean => r.id === 'monorail' || r.id === 'the-940';
/** metres from the middle of one tram to the middle of the next */
export const PITCH = 2 * TRAM.hz + 0.6;
export const CARS = 2;
export const TRAIN = (CARS - 1) * PITCH + 2 * TRAM.hz;
/** a lift's way leans a little, so its landings stand off further */
const LEAN = 0.22;
/** how far a platform reaches from the car */
const REACH = 5;

export const trackOf = (r: RideLine): Track => new Track(r.path.map(vec), r.loop, r.radius ?? 0);

/** At a stop: the way out of the car (a unit vector in plan, square to it), and the car's half width that way. */
function side(r: RideLine, s: Station, track: Track): { out: [number, number]; half: number; long: number; yaw: number; door: number } {
  const dx = s.door[0] - s.at[0], dz = s.door[2] - s.at[2];
  if (isRail(r)) {
    const p = track.at(track.nearest(vec(s.at)).s), l = Math.hypot(p.dx, p.dz), left: [number, number] = [p.dz / l, -p.dx / l], on = left[0] * dx + left[1] * dz > 0;
    return { out: on ? left : [-left[0], -left[1]], half: TRAM.hx + GAP, long: PITCH + 5, yaw: Math.atan2(p.dx, p.dz), door: on ? 0 : 1 };
  }
  const x = Math.abs(dx) > Math.abs(dz), out: [number, number] = x ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
  return { out, half: CAGE.hx + LEAN, long: 3.6, yaw: 0, door: -1 };
}
/** the cage's closed back is its +z side: turn it so that no stop needs that one */
function cageTurn(outs: readonly [number, number][]): number {
  for (let k = 0; k < 4; k++) if (outs.every((o) => cageDoor(o, (k * Math.PI) / 2) >= 0)) return (k * Math.PI) / 2;
  throw new Error('a lift needs a door on every side');
}
function cageDoor(o: readonly [number, number], yaw: number): number {
  // the way out, in the cage's own frame
  const c = Math.cos(yaw), s = Math.sin(yaw), x = o[0] * c - o[1] * s, z = o[0] * s + o[1] * c;
  return z < -0.5 ? 0 : x < -0.5 ? 1 : x > 0.5 ? 2 : -1;
}

/** Exact paving between the car and the street, at every stop. */
export function platforms(plan: CityPlan): (BoxCol & { id: string })[] {
  return plan.rides.flatMap((r) => {
    const track = trackOf(r);
    return r.stations.map((s) => {
      const { out, half, long } = side(r, s, track), m = half + REACH / 2;
      return { id: s.id, x: s.at[0] + out[0] * m, y: s.at[1] - 0.15, z: s.at[2] + out[1] * m, hx: REACH / 2, hy: 0.15, hz: long / 2, rot: turn('y', -Math.atan2(out[1], out[0])) };
    });
  });
}
/** The line of each platform's middle, to clear the air over it. */
export function platformLine(r: RideLine, s: Station): [Vec3, Vec3] {
  const { out, half, long } = side(r, s, trackOf(r)), m = half + REACH / 2 + 0.6, l = long / 2 - 1.6;
  return [[s.at[0] + out[0] * m - out[1] * l, s.at[1], s.at[2] + out[1] * m + out[0] * l], [s.at[0] + out[0] * m + out[1] * l, s.at[1], s.at[2] + out[1] * m - out[0] * l]];
}

export function rideSpecs(plan: CityPlan): RideSpec[] {
  return plan.rides.map((r): RideSpec => {
    const rail = isRail(r), track = trackOf(r), at = r.stations.map((s) => side(r, s, track)), yaw = rail ? 0 : cageTurn(at.map((a) => a.out));
    return {
      id: r.id, kind: rail ? 'rail' : 'lift', corners: r.path.map(vec), loop: r.loop, radius: r.radius, yaw,
      ...(rail ? { car: TRAM, cars: CARS, pitch: PITCH } : { car: CAGE }),
      stops: r.stations.map((s, i) => {
        const { out, half, door } = at[i];
        return {
          id: s.name, at: vec(s.at), doors: [rail ? door : cageDoor(out, yaw)],
          // (a lift's landing is shut by a panel over the drop; a train's platform edge is open, as they are)
          ...(rail ? {} : { gates: [{ x: s.at[0] + out[0] * (half + 0.08), y: s.at[1] + 1.1, z: s.at[2] + out[1] * (half + 0.08), hx: 0.05, hy: 1.1, hz: 1.7, rot: turn('y', -Math.atan2(out[1], out[0])) }], street: { ...vec(s.door), r: 3 } }),
        };
      }),
    };
  });
}
/** rides the story holds still */
export const shutRides = (plan: CityPlan, state: CityState): string[] => plan.rides.filter((r) => r.needs.some((n) => !state[n])).map((r) => r.id);
