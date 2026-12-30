// A passenger's tool balances on its point against the rolled lip.
// In a quick change of direction it can fall away from that support,
// slide a short distance round it, and strike it on the return.
import { BufferAttribute, DynamicDrawUsage, Quaternion, Vector3, type BufferGeometry, type Object3D } from 'three/webgpu';
import { clamp } from '../../core/rng';
import type { Tool } from './cutlery';

type Load = Pick<Tool, 'foot' | 'lean' | 'yaw'>;
const up = new Vector3(0, 1, 0), axis = new Vector3(1, 0, 0);

class Balance {
  slide = 0; gap = 0;
  shownSlide = 0; shownGap = 0;
  private across = 0; private speed = 0;
  constructor(readonly load: Load) {}

  reset(): void { this.slide = this.gap = this.across = this.speed = 0; }

  advance(dt: number, force: Vector3): number {
    const { yaw, lean } = this.load;
    const s = Math.sin(yaw + this.slide), c = Math.cos(yaw + this.slide);
    const tangential = force.x * c - force.z * s;
    const forward = force.x * s + force.z * c;
    // Components in the plane through the centre and across the lip.
    // Slide is resisted by the heel and by the twist in the handle.
    const angle = lean - this.gap;
    const torque = forward * Math.cos(angle) - force.y * Math.sin(angle);
    this.across += dt * (tangential * 6 - this.slide * 165 - this.across * 12);
    this.slide = clamp(this.slide + dt * this.across, -.087, .087);
    if (this.gap === 0 && this.speed === 0 && torque >= 0) return 0;
    this.speed -= dt * (torque * 5.4 + this.speed * 6);
    this.gap += this.speed * dt;
    if (this.gap < 0) {
      this.gap = 0;
      const hit = -this.speed;
      this.speed = hit > .45 ? hit * .12 : 0;
      return hit;
    }
    if (this.gap > .082) { this.gap = .082; this.speed = 0; }
    return 0;
  }
}

// The metal and wood are already two batches. Keep the wire,
// washers and wooden grip still, and move the correct spans of
// both batches from their original vertices, once per picture.
function batch(g: BufferGeometry, lengths: number[]) {
  const p = g.attributes.position as BufferAttribute, n = g.attributes.normal as BufferAttribute;
  p.setUsage(DynamicDrawUsage); n.setUsage(DynamicDrawUsage);
  const first = p.count - lengths.reduce((sum, k) => sum + k, 0);
  let offset = 0;
  const begin = lengths.map(size => { const from = offset; offset += size; return from; });
  const points = p.array.slice(first * 3), normals = n.array.slice(first * 3), v = new Vector3();
  return {
    turn(i: number, q: Quaternion, shift: Vector3) {
      const end = begin[i] + lengths[i];
      for (let j = begin[i]; j < end; j++) {
        v.fromArray(points, j * 3).applyQuaternion(q).add(shift);
        p.setXYZ(first + j, v.x, v.y, v.z);
        v.fromArray(normals, j * 3).applyQuaternion(q);
        n.setXYZ(first + j, v.x, v.y, v.z);
      }
    },
    send() {
      p.clearUpdateRanges(); n.clearUpdateRanges();
      p.addUpdateRange(first * 3, points.length); n.addUpdateRange(first * 3, normals.length);
      p.needsUpdate = n.needsUpdate = true;
    },
  };
}

export function rattle(s: number, pieces: readonly Tool[], iron: BufferGeometry, wood: BufferGeometry) {
  const count = (a: BufferGeometry[]) => a.reduce((n, g) => n + g.attributes.position.count, 0);
  const metal = batch(iron, pieces.map(p => count(p.iron))), timber = batch(wood, pieces.map(p => count(p.wood)));
  const tools = pieces.map(({ foot, lean, yaw }) => new Balance({ foot, lean, yaw }));
  const centre = new Vector3(), was = new Vector3(), velocity = new Vector3(), prior = new Vector3();
  const gravity = new Vector3(), force = new Vector3(), shift = new Vector3(), toe = new Vector3();
  const yaw = new Quaternion(), twist = new Quaternion(), delta = new Quaternion();
  let ready = false, moving = false;
  return (bucket: Object3D, dt: number): number => {
    centre.set(0, -.27 * s, 0).applyMatrix4(bucket.matrixWorld);
    const jump = !ready || dt > .1 || centre.distanceToSquared(was) > .16;
    if (!jump && !(dt > 0)) return 0;
    if (jump) {
      ready = true; moving = false; force.setScalar(0);
    } else {
      velocity.subVectors(centre, was).multiplyScalar(1 / dt);
      // The first measured velocity includes the speed of the
      // carriage. It is not an acceleration.
      if (moving) {
        gravity.subVectors(prior, velocity).multiplyScalar(1 / dt).clampLength(0, 12);
        force.lerp(gravity, 1 - Math.exp(-26 * dt));
      }
      prior.copy(velocity); moving = true;
    }
    was.copy(centre);
    bucket.getWorldQuaternion(twist).invert();
    gravity.copy(force); gravity.y -= 9.81; gravity.applyQuaternion(twist);
    const steps = Math.max(1, Math.ceil(dt * 120));
    let hit = 0, moved = false;
    for (let i = 0; i < tools.length; i++) {
      const t = tools[i], { yaw: bearing, foot } = t.load;
      if (jump) t.reset();
      else for (let k = 0; k < steps; k++) hit = Math.max(hit, t.advance(dt / steps, gravity));
      // At the tip, a third of a millimetre. Quiet breathing cannot
      // keep the vertex buffers dirty forever.
      const movement = Math.abs(t.slide - t.shownSlide) * .16 + Math.abs(t.gap - t.shownGap) * .34;
      if (!movement || (movement < .00032 && !jump && !hit)) continue;
      t.shownSlide = t.slide; t.shownGap = t.gap;
      yaw.setFromAxisAngle(up, bearing + t.slide);
      delta.copy(yaw).multiply(twist.setFromAxisAngle(axis, -t.gap)).multiply(twist.setFromAxisAngle(up, -bearing));
      toe.set(0, -.416, foot).applyAxisAngle(up, bearing).applyQuaternion(delta);
      shift.set(0, -.416, foot).applyQuaternion(yaw).sub(toe).multiplyScalar(s);
      metal.turn(i, delta, shift); timber.turn(i, delta, shift); moved = true;
    }
    if (moved) { metal.send(); timber.send(); }
    return hit;
  };
}
