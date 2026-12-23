// The empty room behind a front of the White Wards, and whoever sleeps in one of its beds. The beds themselves are out of the art set (props.ts).
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { W } from './paint';
import { aside } from './where';

const white = { scan: 'plain', tint: [1, 1, 1] } as const;

/** the room behind a front: tiles, a lamp of two tubes, a back wall `deep` metres in. `glow` takes the tubes */
export function bare(s: Shape, glow: Shape, o: { deep: number; high?: number; lit?: number; warm?: boolean }): void {
  const h = o.high ?? 3.36, a = aside(-0.3), b = aside(-o.deep), z0 = -0.3, z1 = -o.deep, y = 0.025;
  glow.tube([[-0.78, h - 0.05, z1 * 0.86], [0.78, h - 0.05, z1 * 0.86]], 0.018, white, 6, true);
  s.quad([-a, y, z0], [a, y, z0], [b, y, z1], [-b, y, z1], W.floor); s.quad([-b, h, z1], [b, h, z1], [a, h, z0], [-a, h, z0], W.under);
  const wall = (p: V3, q: V3): void => { const at = (v: V3, k: number): V3 => [v[0], k, v[2]]; s.quad(at(p, y), at(q, y), at(q, 1.3), at(p, 1.3), W.jade, { v0: 0 }); s.quad(at(p, 1.36), at(q, 1.36), at(q, h), at(p, h), W.tile, { v0: 1.36 }); s.quad(at(p, 1.3), at(q, 1.3), at(q, 1.36), at(p, 1.36), W.line); };
  // (each from its left end to its right, as one sees it from inside)
  wall([-a, 0, z0], [-b, 0, z1]); wall([-b, 0, z1], [b, 0, z1]); wall([b, 0, z1], [a, 0, z0]);
  for (const z of [z1 * 0.26, z1 * 0.6]) { s.box([-0.85, h - 0.09, z - 0.07], [0.85, h - 0.03, z + 0.07], W.enamel, { bevel: 0.01 }); glow.tube([[-0.78, h - 0.115, z], [0.78, h - 0.115, z]], 0.02, white, 6, true); s.lamp({ at: [0, h - 0.4, z], colour: o.warm ? [1, 0.8, 0.58] : [0.84, 0.95, 1], power: 9 * (o.lit ?? 1), reach: 7, kind: 'room', inside: true }); }
}
/** not one of them the green of the walls, or a bed looks empty from the street */
const BLANKETS = [[0.5, 0.17, 0.2], [0.62, 0.42, 0.14], [0.2, 0.3, 0.52]] as const;
/** Somebody asleep in a bed of the art set, turned to the wall: what the blanket shows, and the back of a head. Head at -x, the mattress' top at .68 */
export function sleeper(s: Shape, seed = 0): void {
  const y = 0.68, blanket: Paint = { ...W.blanket, tint: BLANKETS[seed % BLANKETS.length]! }, hair: Paint = { scan: 'plain', tint: seed % 3 ? [0.035, 0.03, 0.028] : [0.42, 0.41, 0.39], wet: 0.15 };
  s.box([-0.96, y - 0.02, -0.28], [-0.56, y + 0.09, 0.28], W.sheet, { bevel: 0.05 }); s.tube([[-0.8, y + 0.17, -0.02], [-0.66, y + 0.17, 0.0]], 0.1, hair, 14, true); s.box([-0.88, y + 0.08, -0.1], [-0.6, y + 0.27, 0.1], hair, { bevel: 0.09 });
  s.box([-0.5, y - 0.02, -0.25], [0.12, y + 0.25, 0.22], blanket, { bevel: 0.11 }); s.box([0.05, y - 0.02, -0.2], [0.9, y + 0.17, 0.24], blanket, { bevel: 0.08 }); s.box([-0.52, y - 0.2, -0.485], [0.98, y + 0.035, 0.485], blanket, { bevel: 0.035 }); s.box([-0.6, y - 0.14, -0.49], [-0.42, y + 0.045, 0.49], W.sheet, { bevel: 0.03 });
}
