// A two-way exchange needs a target for the person speaking as well
// as for the people listening. Solo calls keep the simulation's target.
import type { Live } from './crowd';
import type { Hero } from '../hero/hero';

export function partner(a: Live, speaker: Live | null, party: readonly Live[]): Live | null {
  if (!speaker || a.stare) return null;
  if (speaker !== a) return party.includes(a) ? speaker : null;
  let nearest = Infinity,
    listener: Live | null = null;
  for (const b of party) {
    if (b === a) continue;
    const dx = b.pos.x - a.pos.x,
      dz = b.pos.z - a.pos.z;
    const d = Math.hypot(dx, dz);
    if (d >= nearest || dx * Math.sin(a.facing) + dz * Math.cos(a.facing) < -d * 0.2) continue;
    nearest = d;
    listener = b;
  }
  return listener;
}

/** The previous pose already has both eyes in world coordinates. Avoid
 * reading a pooled body's last owner on its first frame. */
export function eyesOf(a: Live, h: Hero | null) {
  if (h) {
    const left = h.bones[h.rig.id.eyeL].matrixWorld.elements;
    const right = h.bones[h.rig.id.eyeR].matrixWorld.elements;
    const x = (left[12] + right[12]) * 0.5,
      y = (left[13] + right[13]) * 0.5,
      z = (left[14] + right[14]) * 0.5;
    if (Math.abs(x - a.pos.x) < 0.74 && Math.abs(z - a.pos.z) < 0.74 && y > a.pos.y + 0.42 && y < a.pos.y + 2.1) return { x, y, z };
  }
  return { x: a.pos.x, y: a.pos.y + (a.job === 'sit' ? (a.seat ?? 0.46) + 0.69 : a.who.kind === 'child' ? 1.08 : 1.5), z: a.pos.z };
}
