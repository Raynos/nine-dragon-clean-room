import { Bone, Vector3 } from 'three/webgpu';
import { clamp, smooth } from './footing';
import type { StreetCat } from './prowl';

const TAU = 2 * Math.PI;
const down = new Vector3(0, -1, 0),
  back = new Vector3(0, 0, -1);
const v = new Vector3(),
  u = new Vector3();
export const TAIL = 0.034;
export const LINK = 0.112;

export interface Leg {
  front: boolean;
  side: number;
  upper: number;
  lower: number;
  ankle: number;
  paw: number;
}
const sides = [-1, 1];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Positions in the local space of the cat, nose along +z. The limbs solve from
 * the pads back up to the shoulders and hips. The hind hocks fold under the
 * haunches when the cat sits, and clear the floor before the toes on a step. */
export class CatRig {
  readonly bones: Bone[] = [];
  readonly rest: Vector3[] = [];
  private bone(name: string, x: number, y: number, z: number) {
    const b = new Bone();
    b.name = name;
    b.position.set(x, y, z);
    this.rest.push(b.position.clone());
    return this.bones.push(b) - 1;
  }
  readonly pelvis = this.bone('hips', 0, 0.211, -0.146);
  readonly ribs = this.bone('shoulders', 0, 0.221, 0.128);
  readonly neck = this.bone('neck', 0, 0.245, 0.179);
  readonly head = this.bone('head', 0, 0.298, 0.218);
  readonly eyes = this.bone('eyes', 0, 0.308, 0.271);
  readonly ears = sides.map(s => this.bone('ear' + s, s * 0.041, 0.335, 0.215));
  readonly tail = Array.from({ length: 12 }, (_, i) => this.bone('tail' + i, 0, 0.232, -0.193 - TAIL * i));
  readonly legs: Leg[] = [false, true].flatMap(front =>
    sides.map(side => {
      const x = (front ? 0.047 : 0.056) * side,
        z = front ? 0.128 : -0.146,
        y = front ? 0.221 : 0.211;
      return {
        side,
        front,
        upper: this.bone('upper', x, y, z),
        lower: this.bone('lower', x, y - LINK, z),
        ankle: front ? -1 : this.bone('hock', x, y - LINK * 2, z),
        paw: this.bone('paw', x, y - LINK * (front ? 2 : 3), z),
      };
    })
  );
  private link(index: number, x: number, y: number, z: number, bx: number, by: number, bz: number) {
    const bone = this.bones[index];
    bone.position.set(x, y, z);
    v.set(bx - x, by - y, bz - z);
    bone.scale.y = v.length() / LINK;
    bone.quaternion.setFromUnitVectors(down, v.normalize());
  }
  private limb(c: StreetCat, l: Leg, walk: number, run: number) {
    const { side: s, front } = l;
    const seat = c.seat,
      turn = clamp(c.turn * 0.11, -1, 1);
    const t = (c.stride + (front ? 0.25 : 0) + (s > 0 ? 0.5 : 0)) % 1;
    const stance = 0.59 - 0.22 * run;
    const swing = clamp((t - stance) / (1 - stance));
    // During stance the pad travels back exactly as far as the body advances.
    const stride = 0.295 + 0.235 * run;
    const foot = (0.5 * stance - t + smooth(swing)) * stride * walk;
    const lift = Math.sin(swing * Math.PI) * (0.037 + 0.036 * run) * walk;
    const x = (front ? 0.047 : 0.056) * s;
    const anchor = this.bones[front ? this.ribs : this.pelvis].position;
    const sx = x + anchor.x,
      sy = anchor.y,
      sz = anchor.z;
    const px = x + s * (front ? 0.002 : 0.015 * seat) + turn * (front ? 1 : -1) * foot;
    const py = 0.019 + lift + c.tuck * (front ? 0.098 : 0.086);
    const pz = (front ? 0.151 : -0.144) + foot + (front ? -0.027 : 0.1) * seat + c.tuck * (front ? 0.057 : -0.07);
    const paw = this.bones[l.paw];
    paw.position.set(px, py, pz);
    paw.rotation.set(Math.sin(TAU * swing) * 0.27 * walk + 0.5 * c.tuck, s * 0.062 + 0.32 * turn * walk, 0);
    const ay = front ? py : py + 0.061 - 0.047 * seat;
    const az = front ? pz : pz - 0.065 - 0.02 * seat;
    const dy = ay - sy,
      dz = az - sz,
      d = Math.max(0.035, Math.hypot(dy, dz));
    const a = front ? 0.103 : 0.122,
      b = front ? 0.12 : 0.131;
    const along = (a * a - b * b + d * d) / (2 * d);
    const bow = (front ? -1 : 1) * Math.sqrt(Math.max(0, a * a - along * along));
    const ky = sy + (dy * along + dz * bow) / d;
    const kz = sz + (dz * along - dy * bow) / d;
    const kx = (px + sx) * 0.5 + (front ? 0 : s * 0.013 * seat);
    this.link(l.upper, sx, sy, sz, kx, ky, kz);
    this.link(l.lower, kx, ky, kz, px, ay, az);
    if (!front) this.link(l.ankle, px, ay, az, px, py, pz);
  }
  pose(c: StreetCat) {
    const t = c.time,
      phase = t + (c.seed % 100) * 0.29;
    const step = c.stride * TAU,
      walk = smooth(c.pace / 0.42),
      run = smooth((c.pace - 0.8) / 1.8);
    const sit = c.seat,
      dip = 0.049 * c.compress + 0.025 * c.tuck;
    const breath = 0.0043 * Math.sin(phase * 2.68);
    const rock = 0.009 * Math.sin(2 * step + 0.46) * walk;
    const backY = 0.211 - 0.118 * sit - dip + rock;
    const frontY = 0.221 + 0.003 * sit - dip + breath - rock;
    const hip = this.bones[this.pelvis],
      chest = this.bones[this.ribs],
      head = this.bones[this.head];
    hip.position.set(Math.sin(step + 0.8) * walk * 0.013, backY, -0.146 + 0.026 * sit);
    chest.position.set(-Math.sin(step) * walk * 0.011, frontY, 0.128 - 0.071 * sit);
    hip.rotation.set(-0.58 * sit, walk * 0.093 * Math.cos(step), 0);
    chest.rotation.set(-0.54 * sit, walk * -0.083 * Math.cos(step), 0);
    for (const l of this.legs) this.limb(c, l, walk, run);

    const sniff = smooth((Math.sin(phase * 1.57) - 0.7) / 0.29) * (1 - sit) * (1 - c.watch) * (1 - walk);
    const yaw = c.look * (1 - 0.76 * walk) + 0.095 * Math.sin(phase * 3.1);
    head.position.set(
      chest.position.x + 0.041 * Math.sin(yaw),
      frontY + 0.077 + 0.019 * sit - 0.05 * sniff + 0.009 * c.fright,
      chest.position.z + 0.09 - 0.021 * sit + 0.007 * Math.cos(step) * walk
    );
    head.rotation.set(c.pitch + 0.56 * sniff + 0.08 * walk + 0.052 * Math.sin(phase * 1.93), yaw, -0.11 * Math.sin(phase * 1.07), 'YXZ');
    const collar = this.bones[this.neck];
    collar.position.lerpVectors(chest.position, head.position, 0.57);
    collar.position.y -= 0.009;
    collar.quaternion.copy(chest.quaternion).slerp(head.quaternion, 0.35);
    for (const i of [this.eyes, ...this.ears]) {
      const b = this.bones[i];
      b.position.copy(this.rest[i]).sub(this.rest[this.head]).applyQuaternion(head.quaternion).add(head.position);
      b.quaternion.copy(head.quaternion);
    }
    const blink = Math.pow(Math.max(0, Math.sin(1.57 * phase + 0.31)), 135);
    this.bones[this.eyes].scale.y = 1 - blink * 0.93;
    for (const [i, n] of this.ears.entries()) {
      const twitch = Math.pow(Math.max(0, Math.cos(3.4 * phase + i * 1.07)), 14);
      this.bones[n].rotateX(-0.33 * c.fright - 0.19 * twitch);
      this.bones[n].rotateZ((i === 0 ? 1 : -1) * (0.38 * c.fright + 0.24 * twitch));
    }
    // A quick turn travels down the tail in a wave. At rest it curls around the paws.
    u.copy(hip.position);
    u.y += 0.019;
    u.z -= 0.047;
    for (let i = 0; i < this.tail.length; i++) {
      const b = this.bones[this.tail[i]],
        k = i / (this.tail.length - 1);
      b.position.copy(u);
      const latitude = 1.15 * Math.sin(phase * 1.63 - 1.93 * k) * (0.28 + 0.72 * k) + clamp(c.turn * 0.082, -0.53, 0.53);
      const side = mix(latitude, 0.27 + 2.95 * k + 0.21 * Math.sin(t * 2.17) * k, sit);
      const rise = mix(0.12 + 0.9 * Math.sin(3.06 * k) - run * 0.78 + 0.14 * Math.sin(phase * 1.2 - k), -0.61 + 0.73 * smooth(k * 1.83), sit);
      const y = Math.max(Math.sin(rise), (0.024 - u.y) / TAIL),
        flat = Math.sqrt(Math.max(0, 1 - y * y));
      v.set(Math.sin(side) * flat, y, -Math.cos(side) * flat);
      b.quaternion.setFromUnitVectors(back, v);
      u.addScaledVector(v, TAIL);
    }
  }
}
