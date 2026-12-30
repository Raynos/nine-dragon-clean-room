// What his hands and feet find in the solids round him: a lip to hold, a wall to run on, a floor that is not there.
// Queries only: nothing here moves anybody.
import RAPIER from '@dimforge/rapier3d-compat';
import type { Vec } from '../core/hook';
import { G_EDGE, G_PLATFORM, G_WORLD, groups, type Physics } from '../core/physics';
import { BODY_C, M } from '../metrics';
import { N } from './numbers';

const SOLID = G_WORLD | G_PLATFORM;
const NO_TURN = { x: 0, y: 0, z: 0, w: 1 };
const PROBE = 0.1;
const probe = new RAPIER.Ball(PROBE);
/** a hair thinner than he is, so the wall he brushes does not count */
const thin = new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius - 0.03);
/** the middle of him stands this far off a wall he holds */
export const OFF_WALL = M.bodyRadius + M.bodySkin + 0.02;

/** is there room for him with his feet here? */
export const fits = (phys: Physics, x: number, y: number, z: number): boolean =>
  !phys.world.intersectionWithShape({ x, y: y + BODY_C + 0.02, z }, NO_TURN, thin, undefined, groups(0xffff, SOLID));

/** how far he can go this way before something stops him, at most `max` */
export function freeWay(phys: Physics, feet: Vec, dx: number, dy: number, dz: number, max: number): number {
  const hit = phys.world.castShape({ x: feet.x, y: feet.y + BODY_C + 0.02, z: feet.z }, NO_TURN, { x: dx, y: dy, z: dz }, thin, 0, max, false, undefined, groups(0xffff, SOLID));
  return hit ? Math.min(max, hit.time_of_impact) : max;
}

/** a top edge his hands can hold */
export interface Lip {
  /** on the face of the wall, at the height of the lip */
  x: number; y: number; z: number;
  /** out of the wall */
  nx: number; nz: number;
  /** where he stands when he is over it; null: there is only room for hands */
  stand: Vec | null;
  /** Rise per metre inwards on a continuous uphill surface. */
  grade?: number;
  collider: RAPIER.Collider;
}

/**
 * The lip in front of him along the level unit direction (dx, dz), between `lo` and `hi` over his feet and no further than
 * `out` from the front of his body. A rail is a lip too: he goes over it, down to the floor behind.
 */
export function findLip(phys: Physics, feet: Vec, dx: number, dz: number, lo: number, hi: number, out: number): Lip | null {
  const g = groups(0xffff, SOLID), from = feet.y + hi + PROBE;
  for (let d = M.bodyRadius + 0.04; d <= M.bodyRadius + out + 0.1; d += 0.19) {
    const hit = phys.world.castShape({ x: feet.x + dx * d, y: from, z: feet.z + dz * d }, NO_TURN, { x: 0, y: -1, z: 0 }, probe, 0, hi - lo + PROBE, false, undefined, g);
    // (it starts in something: the wall goes on up past his hands)
    if (!hit || hit.time_of_impact < 1e-3) continue;
    const y = hit.witness1.y;
    if (y > feet.y + hi || y < feet.y + lo) continue;
    // the top of it must be flat enough to hold: straight down on it, a hand in
    const top = phys.cast(hit.witness1.x + dx * 0.03, y + 0.15, hit.witness1.z + dz * 0.03, 0, -1, 0, 0.3);
    if (!top || top.t < 1e-3 || top.ny < 0.8) continue;
    let lipY = y + 0.15 - top.t;
    // Follow an uphill pitch just below its surface. A level ray can
    // miss the hem and find a grip deep inside the cloth instead.
    const pitch = -(top.nx * dx + top.nz * dz) / top.ny;
    const rise = pitch > .06 && top.collider.handle === hit.collider.handle ? pitch : 0;
    const start = rise ? lipY + ((hit.witness1.x + dx * .03 - feet.x) * top.nx +
      (hit.witness1.z + dz * .03 - feet.z) * top.nz) / top.ny : lipY;
    const scale = rise ? Math.sqrt(1 + rise * rise) : 1;
    const face = phys.cast(feet.x, start - 0.04, feet.z, dx / scale, rise / scale, dz / scale, (d + 0.4) * scale);
    let nx = -dx, nz = -dz, x: number, z: number;
    if (face && face.t > 1e-3 && Math.abs(face.ny) < 0.5) {
      const l = Math.hypot(face.nx, face.nz);
      nx = face.nx / l; nz = face.nz / l;
      if (nx * dx + nz * dz > -0.42) continue;
      const far = face.t / scale;
      x = feet.x + dx * far; z = feet.z + dz * far;
      if (rise && face.collider.handle === top.collider.handle) {
        lipY = start + rise * far;
        if (lipY < feet.y + lo) continue;
      }
    } else {
      // (no face, because he is under the thing and not in front of it: the top of a thin floor over his head is no lip)
      const head = feet.y + 2 * BODY_C;
      if (lipY > head && phys.cast(feet.x, head, feet.z, 0, 1, 0, lipY + 0.1 - head, SOLID)) continue;
      x = hit.witness1.x; z = hit.witness1.z;
    }
    // (a rail at a deadly drop is no hold: his hands would take him over it. From the side of the drop the edge lets him in)
    if (phys.cast(feet.x, lipY + 0.3, feet.z, dx, 0, dz, d + 0.4, G_EDGE)) continue;
    const lip: Lip = { x, y: lipY, z, nx, nz, stand: null, collider: hit.collider };
    // in the open in front of it?
    if (!fits(phys, x + nx * OFF_WALL, Math.min(feet.y, lipY - 0.3), z + nz * OFF_WALL)) continue;
    const grade = (top.nx * nx + top.nz * nz) / top.ny;
    lip.stand = standBehind(phys, lip, grade);
    if (lip.stand && grade > .06 && lip.stand.y > lip.y && top.collider.handle === lip.collider.handle) lip.grade = grade;
    return lip;
  }
  return null;
}

/** the floor behind a lip, and a clear way over to it */
function standBehind(phys: Physics, lip: Lip, grade: number): Vec | null {
  const over = lip.y + 0.05;
  if (!fits(phys, lip.x + lip.nx * OFF_WALL, over, lip.z + lip.nz * OFF_WALL)) return null;
  for (const inward of [M.bodyRadius + 0.14, M.bodyRadius + 0.34]) {
    const x = lip.x - lip.nx * inward, z = lip.z - lip.nz * inward;
    let from = over;
    if (!fits(phys, x, from, z)) {
      // On an eave the slope itself can be in the way of a level step.
      // Only follow that surface, never climb through a second ledge or a beam.
      if (grade <= .06) return null;
      from += inward * grade + .03;
      const uphill = phys.cast(x, from, z, 0, -1, 0, .145, SOLID);
      if (!uphill || uphill.collider.handle !== lip.collider.handle || uphill.ny < .8 || uphill.t < .018 || !fits(phys, x, from, z)) return null;
    }
    const free = phys.sweepBall(M.bodyRadius - 0.03, x, from + M.bodyRadius, z, 0, -1, 0, 1.5);
    // (nothing behind it to stand on: it is the top of a thin wall. He sits on it and is over: no)
    if (free >= 1.5) continue;
    const y = from - free + 0.03;
    if (fits(phys, x, y, z)) return { x, y, z };
  }
  return null;
}

export interface Wall { x: number; z: number; nx: number; nz: number; /** middle of him to the wall */ far: number; collider: RAPIER.Collider }

/** a wall as high as he is, along the level unit direction, within `far` of the middle of him */
export function findWall(phys: Physics, feet: Vec, dx: number, dz: number, far: number): Wall | null {
  const flat = Math.sin((N.wallSteep * Math.PI) / 180);
  const low = phys.cast(feet.x, feet.y + 0.45, feet.z, dx, 0, dz, far);
  if (!low || low.t < 1e-3 || Math.abs(low.ny) > flat) return null;
  const high = phys.cast(feet.x, feet.y + 1.5, feet.z, dx, 0, dz, far + 0.45);
  if (!high || high.t < 1e-3 || Math.abs(high.ny) > flat || low.nx * high.nx + low.nz * high.nz < 0.94) return null;
  const l = Math.hypot(low.nx, low.nz);
  return { x: feet.x + dx * low.t, z: feet.z + dz * low.t, nx: low.nx / l, nz: low.nz / l, far: low.t * -(dx * low.nx + dz * low.nz) / l, collider: low.collider };
}
