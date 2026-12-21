// Carriage Three. Work in the same sampled, inclined frame as the coach.
// The tenant takes the nearer elbow after the Courier's step towards her.
import { Vector3 } from 'three/webgpu';
import { STRAPS } from '../course/car-plan';
import type { Rides } from '../core/rides';
import type { Hero } from '../hero/hero';
import { coach, handle } from './coach';
import { deckSlope } from '../scene/deck';
import type { ActorPose, Score } from '../scene/score';

type Axis = readonly [number, number, number];
const ease = (...parts: number[]) => {
  const f = Math.max(0, Math.min(1, ...parts));
  return f * f * (3 - 2 * f);
};

export function inspectionHands(t: number, score: Score, cast: Map<string, ActorPose>, rides: Rides, k: number) {
  const rider = cast.get('courier'),
    tenant = cast.get('tenant'),
    guard = cast.get('guard');
  const base = rider?.on,
    train = score.data.aboard;
  if (!rider || !tenant || !guard || !base || !train) return;
  const since = (name: string) => t - score.lines.find(l => l.id === name)!.t;
  const c = Math.cos(base.yaw),
    s = Math.sin(base.yaw),
    grade = deckSlope(rides.get(train.ride).cars[train.car], k);
  const axis = ([x, y, z]: Axis): Axis => [x * c + z * s, y, z * c - x * s];
  const point = (x: number, y: number, z: number) => {
    const dx = x * c + z * s,
      dz = z * c - x * s;
    return { x: base.x + dx, y: base.y + y + grade.x * dx + grade.z * dz, z: base.z + dz };
  };
  const hand = (x: number, y: number, z: number, fingers: Axis, back: Axis, elbow: Axis) => ({
    ...point(x, y, z),
    palm: { fingers: axis(fingers), back: axis(back) },
    elbow: axis(elbow),
  });
  const offer = since('tenant.cover'),
    aside = since('tenant.girl'),
    turn = since('tenant.window'),
    second = since('guard.second');
  const up = ease((offer + 0.12) / 0.74, (-aside - 0.34) / 0.71);
  if (up) {
    const settle = 0.013 * Math.sin(t * 2.6);
    rider.contact = {
      weight: up,
      right: hand(0.346, 1.242 + settle, -0.156, [0.81, 0.169, 0.52], [-0.28, 0.96, 0.11], [-0.79, -0.411, 0.21]),
      curl: 0.645,
      lean: 0.078,
      bow: 0.027,
    };
  }
  const take = ease((offer - 0.175) / 0.604, (-aside - 0.84) / 0.74);
  if (take) {
    tenant.contact = { weight: take, lean: 0.16 + 0.02 * Math.sin(t * 2.4 + 0.86), curl: 0.493 };
  }
  // Reach up at each stop in the aisle, release before the lunge.
  const first = ease((t - 2.25) / 0.58, (-aside - 0.34) / 0.69);
  const next = ease((turn + 1.61) / 0.69, (-second - 1.02) / 0.57);
  if (first || next) {
    guard.contact = {
      weight: Math.max(first, next),
      curl: 0.88,
      lean: first ? 0.235 : 0.09,
      left: handle(
        coach(rides.get(train.ride).cars[train.car], k),
        -STRAPS.x,
        STRAPS.ring - STRAPS.r,
        STRAPS.at[first ? 1 : 0],
        [-0.94, -0.03, -0.12],
        [-0.1, 0.94, 0.3],
        [-0.32, -0.66, 0.54]
      ),
    };
  }
  if (since('tenant.duck') > 0.24) {
    tenant.low = true;
    rider.low = true;
  }
}

const fore = new Vector3(),
  wrist = new Vector3();
/** Draw order matters here. The Courier has just been solved and the
 * supporting cast is still to be drawn. No prior-frame world positions. */
export function takeElbow(tenant: ActorPose | undefined, hero: Hero) {
  const hold = tenant?.contact,
    base = tenant?.on;
  if (!hold || !base) return;
  const { bones, rig } = hero;
  bones[rig.id.foreR].getWorldPosition(fore);
  bones[rig.id.handR].getWorldPosition(wrist);
  const c = Math.cos(base.yaw),
    s = Math.sin(base.yaw);
  fore.lerp(wrist, 0.123);
  hold.left = {
    x: fore.x - 0.013 * c + 0.02 * s,
    y: fore.y - 0.045,
    z: fore.z + 0.013 * s + 0.02 * c,
    palm: { fingers: [0.69 * c - 0.665 * s, 0.24, -0.665 * c - 0.69 * s], back: [0.13 * c + 0.08 * s, -0.983, 0.08 * c - 0.13 * s] },
    elbow: [-0.53 * c + 0.16 * s, -0.73, 0.16 * c + 0.53 * s],
  };
}
