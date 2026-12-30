// The square's own lookout over the gorge. Its five treads, the turned-in handrails and the
// low stop by the car are solid. The same line holds somebody who jumps over the rails (rim.ts).
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { NECK } from './plan';

const STONE: Paint = { scan: 'paving-slabs', tint: [1, 1.1, 1.42], wet: .3, grime: .28 };
const IRON: Paint = { scan: 'metal-green', tint: [.35, .5, .45], wet: .8, grime: .6 };
const BRASS: Paint = { scan: 'metal-sheet', tint: [1.22, .7, .24], wet: .45, grime: .32 };
const IVORY: Paint = { scan: 'plain', tint: [1, .84, .58], wet: .25, grime: .15 };
const AMBER: Paint = { scan: 'plain', tint: [1, .64, .24], glow: .38 };
const nose = NECK.at(-1)!;
const side = (k: 0 | 1): V3[] => {
  const offset = k ? -.1 : .1;
  return [...NECK.map((t): V3 => [t[k] + offset, t[4], t[3]]), [nose[k] + offset, nose[4], nose[2] + .1]];
};
/** In walking order, keeping the gorge to the left. One diagonal on each tread,
 *  so glancing off a side still takes him towards the car. */
export const RAIL = [...side(0), ...side(1).reverse()];

export function boardingStops(): Solid[] {
  const slabs = NECK.map(([x0, x1, z0, z1, y]): Solid => ({
    tone: 'floor', x: (x0 + x1) / 2, y: y - .28, z: (z0 + z1) / 2,
    hx: (x1 - x0) / 2, hy: .28, hz: (z1 - z0) / 2,
  }));
  const rails = RAIL.slice(1).map(([x, y, z], i): Solid => {
    const [a, h, b] = RAIL[i]!, turn = Math.atan2(b - z, x - a) / 2;
    const low = Math.min(y, h), high = Math.max(y, h) + (i === NECK.length ? .75 : 1.05);
    return { tone: 'wall', x: (a + x) / 2, y: (low + high) / 2, z: (b + z) / 2,
      hx: Math.hypot(x - a, z - b) / 2 + .035, hy: (high - low) / 2, hz: .06,
      ...(i === NECK.length ? { edge: -1 as const } : {}),
      rot: { x: 0, y: Math.sin(turn), z: 0, w: Math.cos(turn) } };
  });
  return [...slabs, ...rails];
}

export function neck(b: Block): void {
  const s = b.walls;
  for (const [x0, x1, z0, z1, y] of NECK) {
    s.box([x0, y - .56, z0], [x1, y + .015, z1], STONE, { bevel: .02 });
    // A steel crossbeam beneath each wider tread seats on the old supports.
    s.box([x0 + .06, y - .77, z0 + .11], [x1 - .06, y - .54, z0 + .27], IRON);
    s.box([x0 + .26, y + .015, z0 + .05], [x1 - .26, y + .035, z0 + .21], BRASS);
    for (const t of [.075, .154]) s.box([x0 + .3, y + .035, z0 + t], [x1 - .3, y + .041, z0 + t + .03], IVORY);
  }
  for (const [x, y, z] of RAIL) {
    s.box([x - .085, y, z - .085], [x + .085, y + .15, z + .085], IRON, { skip: 'y', bevel: .014 });
    s.tube([[x, y + .14, z], [x, y + 1.05, z]], .042, IRON, 6);
    s.tube([[x, y + .89, z], [x, y + .96, z]], .048, BRASS, 6);
  }
  for (const k of [0, 1] as const) {
    const rail = side(k);
    for (const [up, paint, radius] of [[.46, IRON, .024], [.78, AMBER, .025], [1.05, BRASS, .04]] as const)
      s.tube(rail.map(([x, y, z]): V3 => [x, y + up, z]), radius, paint, 7, true);
  }
  const [left, right, front, , top] = nose;
  // The centre catch sinks into the edge as he boards (rides/entrance.ts).
  const x0 = (left + right) / 2;
  for (const [a, c] of [[left, x0 - .87], [x0 + .87, right]]) {
    s.box([a, top, front], [c, top + .29, front + .2], IRON, { bevel: .03 });
    s.box([a, top + .29, front], [c, top + .33, front + .2], BRASS);
    s.tube([[a + .07, top + .76, front + .1], [c - .07, top + .76, front + .1]], .025, AMBER, 7);
    const u = a === left ? c - .066 : a + .066;
    s.box([u - .07, top, front + .02], [u + .07, top + .85, front + .18], IRON, { bevel: .018 });
    s.box([u - .057, top + .85, front + .03], [u + .057, top + .88, front + .17], AMBER);
  }
  // Up arrow at the mouth. The plate and its mounting sit behind the right iron.
  const [x, y, z] = RAIL.at(-1)!;
  s.at([x, y, z], 0, () => {
    s.tube([[0, 1, 0], [0, 2.08, 0]], .042, IRON, 6);
    s.box([-.04, 1.3, -.05], [.53, 2.1, .05], BRASS, { bevel: .03 });
    s.box([-.01, 1.33, .05], [.5, 2.07, .07], IRON);
    s.tube([[.245, 1.43, .08], [.245, 1.93, .08]], .032, AMBER, 6);
    s.tube([[.075, 1.74, .08], [.245, 1.93, .08], [.415, 1.74, .08]], .032, AMBER, 6, true);
  });
  // The lamp at the car, on a crooked iron outside the passenger's path.
  const head = -10.17;
  s.tube([[left + .1, top + 1, front + .1], [left + .1, 251.68, front + .1], [head, 251.68, front + .12]], .035, IRON, 8);
  s.tube([[head, 251.5, front + .12], [head, 251.655, front + .12]], .092, { scan: 'plain', tint: [1, .74, .42], glow: .58 }, 12, true);
  s.tube([[head, 251.64, front + .12], [head, 251.71, front + .12]], .14, IRON, 10, true);
  s.tube([[head, 251.477, front + .12], [head, 251.5, front + .12]], .096, BRASS, 10, true);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = head + Math.sin(a) * .094, z = front + .12 + Math.cos(a) * .094;
    s.tube([[x, 251.49, z], [x, 251.64, z]], .006, IRON, 5);
  }
  s.lamp({ at: [head, 251.48, front + .24], colour: [1, .62, .3], power: 23, reach: 7, kind: 'lamp' });
}
