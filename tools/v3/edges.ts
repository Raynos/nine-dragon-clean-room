// B11. Keep the endpoints from the gap survey, even when the new geometry
// leaves no gap for the search to find. A turn is in radians from the normal.
import type { Vec } from '../../src/core/hook';
import { M } from '../../src/metrics';
import type { Scene } from './edges-city';
import { apart, Walk } from './edges-walk';
export { apart, show } from './edges-walk';

type Pair = [x: number, z: number];
export function opening(name: string, y: number, [ax, az]: Pair, [bx, bz]: Pair, back = 1.1) {
  const wide = Math.hypot(bx - ax, bz - az);
  return { name, mid: { x: (ax + bx) / 2, y, z: (az + bz) / 2 }, wide, ux: (bx - ax) / wide, uz: (bz - az) / wide, back };
}
export type Opening = ReturnType<typeof opening>;
export function approach({ mid, ux, uz, wide, back }: Opening, side: number, along = 0, turn = 0) {
  const ox = side * uz, oz = -side * ux, c = Math.cos(turn), s = Math.sin(turn);
  const from = { x: mid.x + along * ux * wide - ox * back, y: mid.y, z: mid.z + along * uz * wide - oz * back };
  return { from, dx: ox * c - oz * s, dz: ox * s + oz * c };
}
export type Aim = ReturnType<typeof approach>;
export type Action = 'run' | 'dodge' | 'sprint' | 'shove' | 'jump' | 'double' | 'coast' | 'two' | 'high';

/** The approach must start on the real floor. A void or the *top* of the new
 * handrail is no run-up. Tests pin the number of usable run-ups separately. */
export function under({ place }: Scene, from: Vec) {
  const down = place.phys.cast(from.x, from.y + .9, from.z, 0, -1, 0, 1.6)?.t;
  return down === undefined || down < .6 ? undefined : { ...from, y: from.y + .95 - down };
}

/** Try one direction without the overshoot reset that used to hide long
 * falls. 'double' is the old dash and two presses. The first press can be
 * eaten by the dash, so 'two' and 'high' try actual consecutive jumps too. */
export function replay(scene: Scene, { from, dx, dz }: Aim, action: Action, roams = true, returnFrom?: (w: Walk) => void) {
  const at = under(scene, from);
  if (!at) return;
  const w = new Walk(scene, at, roams), { h, pad } = w;
  w.look.yaw = Math.atan2(dx, dz) + Math.PI;
  let stood = at, lip = at, fall = 0, leapt = 0;
  const jumping = ['jump', 'double', 'coast', 'two', 'high'].includes(action);
  try {
    for (let n = 0; n < 16 / M.tick && w.safe; n++) {
      if (n === (jumping ? 5 : 9) && (!h.grounded || apart(h.pos, at) > .2)) return;
      const steer = jumping ? n > 4 && fall <= 6 && (action !== 'coast' || !leapt)
        : n > 8 && action !== 'shove' && (action !== 'dodge' || n < 16);
      if (action === 'sprint' && n === 9) pad.press('sprint');
      if (action === 'shove' && n >= 9 && (n - 9) * M.tick < .16) h.drive(dx * 10, dz * 10);
      if (action === 'dodge' && n === 10 || action === 'double' && n === 5) pad.press('dodge');
      if (action === 'dodge' && n === 15) pad.release('dodge');
      if (jumping) {
        const left = 2.5 - (h.pos.x - at.x) * dx - (h.pos.z - at.z) * dz;
        if (!leapt && n > 6 && (left < .15 || n * M.tick > .8)) { pad.press('jump'); leapt = n; }
        else if (leapt && (n === leapt + (action === 'high' ? 11 : 4) || n === leapt + 22)) pad.release('jump');
        else if (leapt && (action === 'double' || action === 'two' || action === 'high') && n === leapt + 18) pad.press('jump');
      }
      w.step(steer ? dx : 0, steer ? dz : 0);
      if (h.grounded) stood = { ...h.pos };
      if (stood.y - h.pos.y > fall) { fall = stood.y - h.pos.y; lip = stood; }
      if (n * M.tick > 2.2 && h.heldFast) break;
    }
    // Continue from the actual catch before taking the capsule away.
    returnFrom?.(w);
    return { from: at, fall, lip, end: { ...h.pos }, state: h.st, grounded: h.grounded,
      auto: w.auto, dead: h.dead, safe: w.safe, events: w.events, trace: w.trace, jumps: h.jumps };
  } finally {
    w.end();
  }
}
