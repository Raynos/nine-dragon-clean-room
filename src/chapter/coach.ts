// A body stands upright under gravity. The hardware below it is on
// the actual inclined, interpolated coach, including on a banked bend.
import { Quaternion } from 'three/webgpu';
import { drawn, fromCar, type Car, type Pose } from '../core/rides';
import type { Vec } from '../core/hook';
import type { ContactPoint } from '../hero/state';

export type Direction = readonly [number, number, number];

export function coach(car: Car, k: number): Pose {
  const a = car.prev.rot,
    b = car.pose.rot;
  const rot = new Quaternion(a.x, a.y, a.z, a.w).slerp(new Quaternion(b.x, b.y, b.z, b.w), k);
  return { ...drawn(car, k), rot };
}

export function handle(frame: Pose, x: number, y: number, z: number, fingers: Direction, back: Direction, elbow: Direction): ContactPoint {
  const c = Math.cos(frame.yaw),
    s = Math.sin(frame.yaw);
  const axis = ([x, y, z]: Direction): Direction => [x * c + z * s, y, z * c - x * s];
  return { ...fromCar(frame, { x, y, z }), palm: { fingers: axis(fingers), back: axis(back) }, elbow: axis(elbow) };
}

export function seated(frame: Pose, at: Vec): Vec {
  const p = fromCar(frame, at);
  p.y -= at.y;
  return p;
}
