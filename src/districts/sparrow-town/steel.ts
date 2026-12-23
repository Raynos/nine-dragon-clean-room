// What the steel gangs of Sparrow Town work with, drawn in the street's own metres: x along the street to the south, y over its floor, z out to the
// drop (dressing.ts turns all of it at once). Beams with their rivets, planks on ropes, tins of coals, lamps on cords. The tools come from the catalogue (props.ts).
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { can, p, plain, turned } from '../../look/things/make';

export const IRON: Paint = p('metal-flaking', [.62, .56, .52], { grime: .8, wet: .25 }), RED: Paint = p('metal-flaking', [1.15, .42, .28], { grime: .6, wet: .3 }), DARK: Paint = p('metal-flaking', [.36, .35, .36], { grime: .8, wet: .3 }), PLANK: Paint = p('wood-planks', [.86, .7, .52], { grime: .7, wet: .15 }), ROPE: Paint = p('wood-planks', [1.1, .88, .56], { grime: .5 });

const TIN: Paint = plain([.42, .42, .4], { metal: 1, wet: .5 });
/** the colour of fire, for lamps */ export const FIRE = [1, .46, .16] as const;

/** A beam of two flanges and a web between two points on one level, `high` m tall. Heads of rivets along both flanges, every `every` m; 0: none */
export function beam(s: Shape, a: V3, b: V3, high = .36, wide = .22, paint: Paint = RED, every = 0): void {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), t = Math.max(.018, high * .07);
  s.at(a, Math.atan2(-dz, dx) * 180 / Math.PI, () => {
    s.box([0, -t, -wide / 2], [l, 0, wide / 2], paint, { bevel: .006 }); s.box([0, -high, -wide / 2], [l, -high + t, wide / 2], paint, { bevel: .006 }); s.box([0, -high + t, -t / 2], [l, -t, t / 2], paint);
    if (every) for (let x = every / 2; x < l; x += every) for (const z of [-1, 1]) { s.box([x - .02, 0, z * wide * .3 - .02], [x + .02, .018, z * wide * .3 + .02], paint, { bevel: .009 }); s.box([x - .02, -high * .5 - .02, z * (t / 2) - .016], [x + .02, -high * .5 + .02, z * (t / 2) + .016], paint, { bevel: .008 }); }
  });
}
/** a post of four angles with flat bars crossed between them */
export function post(s: Shape, x: number, z: number, from: number, to: number, wide = .34, paint: Paint = RED): void {
  const w = wide / 2; for (const i of [-1, 1]) for (const k of [-1, 1]) s.box([x + i * w - .035, from, z + k * w - .035], [x + i * w + .035, to, z + k * w + .035], paint, { bevel: .005 });
  for (let y = from, n = 0; y + wide < to; y += wide * 1.4, n++) { const y1 = Math.min(to, y + wide * 1.4); for (const k of [-1, 1]) { const d = n % 2 ? 1 : -1; s.tube([[x - d * w, y, z + k * w], [x + d * w, y1, z + k * w]], .014, paint, 4); s.tube([[x + k * w, y, z - d * w], [x + k * w, y1, z + d * w]], .014, paint, 4); } }
}
/** a rod or a rope straight up */ export const rod = (s: Shape, x: number, z: number, from: number, to: number, r = .018, paint: Paint = DARK): void => s.tube([[x, from, z], [x, to, z]], r, paint, 5);
/** three planks side by side on two beams, `long` along the street */
export function planks(s: Shape, x: number, y: number, z: number, long: number, deep: number): void { const n = Math.max(2, Math.round(deep / .28)); for (let i = 0; i < n; i++) { const w = deep / n, k = .8 + (i * 37 % 10) / 30, o = (i % 3 - 1) * .06; s.box([x - long / 2 + o, y - .045, z - deep / 2 + i * w + .008], [x + long / 2 + o, y, z - deep / 2 + (i + 1) * w - .008], { ...PLANK, tint: [.86 * k, .7 * k, .52 * k] }, { bevel: .006 }); } }

/** a tin with a candle's end or a few coals in it: what one eats by */
export function tin(s: Shape, at: V3, power = 9): void { can(s, at, .055, .1, TIN, 9); s.box([at[0] - .02, at[1] + .1, at[2] - .02], [at[0] + .02, at[1] + .15, at[2] + .02], { scan: 'plain', tint: [1, .6, .2], glow: .95 }, { bevel: .015 }); s.lamp({ at: [at[0], at[1] + .3, at[2]], colour: [1, .58, .24], power, reach: 5, kind: 'lamp' }); }
/** a lamp on a cord under the ceiling: burns only while the city sends power (`Shape.dead`) */
export function hangs(s: Shape, x: number, y: number, z: number, top: number, power = 85): void {
  s.tube([[x, y + .2, z], [x, top, z]], .01, DARK, 4); turned(s, [x, y, z], [[.24, 0], [.2, .07], [.06, .17], [.03, .24]], p('metal-green', [.9, 1, .9], { grime: .5 }), 14); s.tube([[x, y - .03, z], [x, y + .05, z]], .055, { scan: 'plain', tint: [1, .82, .55], glow: s.dead ? 0 : .95 }, 9, true);
  s.lamp({ at: [x, y - .28, z], colour: [1, .74, .44], power, reach: 14, kind: 'lamp' });
}
