// A resident has one animated bend for the four fingers. Each digit
// still turns around its own three joints. Resolve those small rotations
// once, when writing the skin, outside the repeated whole-body solves.
import { Quaternion, Vector3 } from 'three/webgpu';
import { fingerRest, HAND, type Rig, type Side } from '../hero/skeleton';
import type { Skin } from '../hero/geo';
import { clamp, lerp, ss } from '../hero/rng';
import type { Doll } from '../town/jobs';
import type { Bones } from './body';

const sides = ['L', 'R'] as const;
const turns = [new Quaternion(), new Quaternion(), new Quaternion()];
const tip = new Vector3();

/** Two sets of twelve in the unused part of the existing 64-bone row.
 * The independently posed thumb already has a pair of its own. */
export function fingers(rig: Rig): Rig['finger'] {
  return (side, f, k) => f ? rig.names.length + (side === 'R' ? 12 : 0) + (f - 1) * 3 + k : rig.finger(side, f, k);
}

/** Arch the end of the palm over the metacarpals. The little finger
 * turns nearly two centimetres behind the middle finger. Carry the
 * web between them on their nearest two joints as the grasp closes. */
export function palm(rig: Rig, side: Side, joint: Rig['finger']) {
  const hand = rig.id['hand' + side], q = rig.restQ[hand], centre = rig.restPos[hand];
  const across = new Vector3(side === 'L' ? 1 : -1, 0, 0).applyQuaternion(q);
  const ahead = new Vector3(0, 1, 0).applyQuaternion(q);
  const back = new Vector3(0, 0, 1).applyQuaternion(q);
  const offset = new Vector3(), scale = rig.m.hand / .189;
  return (point: Vector3, skin: Skin, y: number): void => {
    if (y < .047) return;
    const x = offset.subVectors(point, centre).dot(across) / scale;
    const f = x >= HAND.knuckle[2][0] ? 1 : x >= HAND.knuckle[3][0] ? 2 : 3;
    const a = HAND.knuckle[f], b = HAND.knuckle[f + 1];
    const u = clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
    const reach = lerp(a[1], b[1], u) + .002 - .0015 * ss(.03, .042, Math.abs(x));
    const arch = lerp(a[2], b[2], u);
    const lift = ss(.047, .108, y) * scale;
    point.addScaledVector(ahead, (reach - .107) * lift).addScaledVector(back, arch * lift);
    const carry = .69 * ss(.078, .107, y);
    if (carry) skin.clear().add(hand, 1 - carry).add(joint(side, f, 0), carry * (1 - u)).add(joint(side, f + 1, 0), carry * u);
  };
}

export class Knuckles {
  private readonly points: Vector3[] = [];
  constructor(rig: Rig) {
    const scale = rig.m.hand / .189;
    for (const side of sides) {
      const hand = rig.id['hand' + side];
      for (let f = 1; f <= 4; f++) {
        const { pos, d } = fingerRest(f, side === 'L' ? 1 : -1, scale, rig.restPos[hand], rig.restQ[hand]);
        for (const length of HAND.len[f]) {
          this.points.push(pos.clone());
          pos.addScaledVector(d, scale * length);
        }
      }
    }
  }

  lay(bones: Bones, row: number, d: Doll, inverse: readonly Quaternion[]): void {
    const { rig } = d, row0 = row * bones.wide, m = bones.data;
    let next = 0;
    for (const side of sides) {
      const base = rig.finger(side, 2, 0), end = rig.finger(side, 2, 1);
      turns[0].copy(d.wq[base]).multiply(inverse[base]);
      turns[2].copy(d.wq[end]).multiply(inverse[end]);
      // Roughly two thirds of the curl at the middle joint, one at the tip.
      turns[1].slerpQuaternions(turns[0], turns[2], .67);
      for (let f = 1; f <= 4; f++) {
        let parent = rig.id['hand' + side];
        for (let j = 0; j < 3; j++, next++) {
          const at = rig.names.length + next, i = (row0 + parent) * 12;
          const p = this.points[next], { x, y, z } = p;
          // Meet the parent exactly at p, with the child's new rotation.
          tip.copy(p).applyQuaternion(turns[j]);
          bones.set(row, at, turns[j],
            m[i] * x + m[i + 1] * y + m[i + 2] * z + m[i + 3] - tip.x,
            m[i + 4] * x + m[i + 5] * y + m[i + 6] * z + m[i + 7] - tip.y,
            m[i + 8] * x + m[i + 9] * y + m[i + 10] * z + m[i + 11] - tip.z);
          parent = at;
        }
      }
    }
  }
}
