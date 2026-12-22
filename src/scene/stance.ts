// How a body holds itself, as numbers: where any part of it is once it is tipped, bent and crouched, and where its hands are.
// The score, the checks and whoever draws a body all ask here, so a hand on a collar is on it in all three. No three.js.
import { PARTS, type P3, type Part, type PartAt } from './data';

const RAD = Math.PI / 180;
/** m, for one 1.75 m tall: the shoulder's place, and from it to the middle of the hand */
export const SHOULDER = { up: 1.42, left: 0.19, fwd: 0 } as const;
export const ARM = 0.68;
/** the hips; what is bent is bent about them */
export const HIPS = 0.98;

export interface Hand { at: P3; /** 0: it hangs, 1: it is there */ k: number; /** held out from its own body, as far as it will go: it is on nothing */ out?: boolean }
export interface Held {
  /** degrees tipped over about the feet, as a way over the world's floor */
  lean: { x: number; z: number };
  crouch: number; bend: number; twist: number;
  right: Hand | null; left: Hand | null; fistR: number; fistL: number;
  footR: Hand | null; footL: Hand | null;
}
export const stands = (): Held => ({ lean: { x: 0, z: 0 }, crouch: 0, bend: 0, twist: 0, right: null, left: null, fistR: 0, fistL: 0, footR: null, footL: null });

/** where a point of a body is, given from the middle of its feet: `up` for one 1.75 m tall */
export function bodyPoint(feet: P3, facing: number, tall: number, h: Pick<Held, 'lean' | 'crouch' | 'bend' | 'twist'>, p: { up: number; fwd?: number; left?: number }): P3 {
  const k = tall / 1.75;
  let x = p.left ?? 0, y = p.up, z = p.fwd ?? 0;
  if (y > HIPS) {
    const t = h.twist * RAD, b = h.bend * RAD, up = y - HIPS;
    [x, z] = [x * Math.cos(t) + z * Math.sin(t), z * Math.cos(t) - x * Math.sin(t)];
    y = HIPS + up * Math.cos(b) - z * Math.sin(b);
    z = z * Math.cos(b) + up * Math.sin(b);
  }
  // (the hips come down by all of it, the knees by half)
  y -= h.crouch * Math.min(1, Math.max(0, p.up) / HIPS);
  x *= k; y *= k; z *= k;
  const s = Math.sin(facing), c = Math.cos(facing), v = { x: x * c + z * s, y, z: z * c - x * s };
  const tip = Math.hypot(h.lean.x, h.lean.z);
  if (tip > 1e-6) {
    // about the feet, the way it leans
    const wx = h.lean.x / tip, wz = h.lean.z / tip, a = tip * RAD, along = v.x * wx + v.z * wz, go = along * Math.cos(a) + v.y * Math.sin(a) - along;
    v.y = v.y * Math.cos(a) - along * Math.sin(a);
    v.x += wx * go; v.z += wz * go;
  }
  return { x: feet.x + v.x, y: feet.y + v.y, z: feet.z + v.z };
}
export const partPoint = (feet: P3, facing: number, tall: number, h: Held, part: Part): P3 => {
  const hand = part === 'handR' ? h.right : part === 'handL' ? h.left : null, p: PartAt = PARTS[part], rest = bodyPoint(feet, facing, tall, h, p);
  if (!hand || !hand.k) return rest;
  const at = reach(feet, facing, tall, h, part === 'handR' ? 'right' : 'left', hand.at).at;
  return { x: rest.x + (at.x - rest.x) * hand.k, y: rest.y + (at.y - rest.y) * hand.k, z: rest.z + (at.z - rest.z) * hand.k };
};

/** as near to `to` as that arm gets, and by how much (m) it falls short */
export function reach(feet: P3, facing: number, tall: number, h: Held, side: 'left' | 'right', to: P3): { at: P3; short: number; from: P3 } {
  const from = bodyPoint(feet, facing, tall, h, { ...SHOULDER, left: side === 'left' ? SHOULDER.left : -SHOULDER.left });
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, d = Math.hypot(dx, dy, dz), long = (ARM * tall) / 1.75;
  if (d <= long) return { at: to, short: 0, from };
  const k = long / d;
  return { at: { x: from.x + dx * k, y: from.y + dy * k, z: from.z + dz * k }, short: d - long, from };
}
