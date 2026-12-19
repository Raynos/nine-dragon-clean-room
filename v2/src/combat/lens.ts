// The camera rule: melee in third person, the crossbow in first. Drawing runs the lens back down the very way
// the spring arm came (boom, shoulder, up from the neck), so in between it is never in a wall either.
import { FOV_TALL, FOV_WIDE, type SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import { lerp, smooth } from '../core/rng';
import { M } from '../metrics';
import { RULES } from './data';

const NECK = M.bodyRadius + 2 * M.bodyHalfHeight;
/** degrees, up and down: at the eye, and down the sights */
const FP = { wide: 60, tall: 80, sightsWide: 38, sightsTall: 52 };

/** Call after cam.update(): moves cam.eye and cam.fov. Gives the arm left, for who shows the hero. */
export function fightLens(cam: SpringCamera, phys: Physics, feet: Vec, aspect: number, fp: number, sights: number): number {
  if (fp <= 0) return cam.arm;
  const tall = aspect < 1, e = cam.eye, k = 1 - smooth(0, 1, fp);
  // the corners of the way, from the head out
  const rise = phys.sweepBall(M.lensRadius, feet.x, feet.y + NECK, feet.z, 0, 1, 0, RULES.eyeHeight - NECK);
  const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw), side = (e.x - feet.x) * rx + (e.z - feet.z) * rz;
  const up = feet.y + Math.min(NECK + rise, tall ? M.pivotTall : M.pivotWide); // a low roof holds the pivot down as well
  const way: Vec[] = [{ x: feet.x, y: feet.y + NECK + rise, z: feet.z }, { x: feet.x, y: up, z: feet.z }, { x: feet.x + rx * side, y: up, z: feet.z + rz * side }, { ...e }];
  const legs = way.slice(1).map((p, i) => Math.hypot(p.x - way[i].x, p.y - way[i].y, p.z - way[i].z));
  let left = k * legs.reduce((a, b) => a + b, 0);
  let at = way[0];
  for (let i = 0; i < legs.length; i++) {
    const t = legs[i] > 1e-6 ? Math.min(1, left / legs[i]) : 1;
    at = { x: lerp(way[i].x, way[i + 1].x, t), y: lerp(way[i].y, way[i + 1].y, t), z: lerp(way[i].z, way[i + 1].z, t) };
    if (t < 1) break;
    left -= legs[i];
  }
  Object.assign(e, at);
  const eye = lerp(tall ? FP.tall : FP.wide, tall ? FP.sightsTall : FP.sightsWide, smooth(0, 1, sights));
  cam.fov = lerp(cam.fov, eye + (cam.fov - (tall ? FOV_TALL : FOV_WIDE)), 1 - k);
  return cam.arm * k;
}
