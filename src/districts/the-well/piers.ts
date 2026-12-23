// The Well: the tower's own short walls between the bays of the ring, 1.8 m high and 8.5 m long, and the shrine on the end of one of them. They are
// tiled to the hip and boarded on top, and everybody keeps something up there.
import { hash2 } from '../../core/rng';
import { RED, lantern, neonSign, plant } from '../../look/parts/parts';
import type { Set4 } from '../../one/m4/build';
import { P, type Paint } from '../../one/m4/paints';
import { RING, round } from './where';

/** where the shrine stands: not at -45, where the way past the leg's foot is only 1.1 m wide */
export const SHRINE = -22.5;
/** a shrine on a wall's end: whoever goes up on a rope leaves an orange there first */
export function nook(s: Set4): void {
  const { shape } = s, deg = SHRINE, [x, z] = round(deg, RING.front - 0.02); shape.at([x, 0, z], deg + 180, () => {
    shape.box([-0.7, 0, 0], [0.7, 2.7, 0.06], { ...P.red, tint: [1.3, 0.34, 0.26] }); shape.box([-0.85, 2.7, -0.3], [0.85, 2.8, 0.55], P.tiles);
    shape.at([0, 1.95, 0.08], 0, () => neonSign(shape, '龍', { size: 0.5, colour: RED, power: 6 }));
    shape.box([-0.6, 0.86, 0.06], [0.6, 0.92, 0.42], P.wood); for (const q of [-0.5, 0.5]) shape.box([q - 0.03, 0, 0.3], [q + 0.03, 0.86, 0.38], P.wood);
    for (const q of [-0.36, 0.02, 0.34]) shape.tube([[q, 0.92, 0.25], [q, 1.02, 0.25]], 0.055, { scan: 'plain', tint: [0.75, 0.3, 0.04], wet: 0.3 }, 10, true);
    for (const q of [-0.62, 0.62]) shape.at([q, 2.35, 0.36], 0, () => lantern(shape, { size: 0.17 }));
  });
}

const PIERS = [11.25, 0, -11.25, -22.5, -45, -56.25, -67.5, -78.75, -90, -101.25] as const;
export function piers(s: Set4): void {
  const { shape } = s, tone: Paint = { ...P.teal, tint: [0.46, 0.62, 0.58] }, w = 0.615, l = 4.265;
  for (const [i, deg] of PIERS.entries()) {
    const [x, z] = round(deg, 42.92), r = (k: number): number => hash2(i + 210, k);
    shape.at([x, 0, z], deg, () => {
      for (const q of [-1, 1]) {
        const u = q * w, v = u + q * 0.03; shape.box([Math.min(u, v), 0, -l], [Math.max(u, v), 1.15, l], tone); shape.box([Math.min(u, v + q * 0.015), 1.15, -l], [Math.max(u, v + q * 0.015), 1.21, l], P.red);
        shape.at([v + q * 0.004, 0, 0], q * 90, () => { for (let k = 0; k < 4; k++) if (r(k + q) < 0.6) shape.bill(Math.floor(r(k + 9 + q) * 12), [-3.6 + k * 1.9 + r(k + 20) * 0.6, 0.35 + r(k + 30) * 0.35, 0.006], 0.62); });
      }
      shape.box([-w - 0.03, 0, -l - 0.03], [w + 0.03, 1.15, -l], tone); shape.box([-w - 0.05, 1.15, -l - 0.05], [w + 0.05, 1.21, -l], P.red); shape.box([-w - 0.1, 1.79, -l - 0.1], [w + 0.1, 1.85, l], P.planks, { bevel: 0.012 });
      // (the bridge's own wall and the chandler's stay bare on top)
      if (deg === 0 || (deg > -23 && deg < -11)) return;
      for (let k = 0; k < 5; k++) {
        const d = -l + 0.7 + k * 1.75 + r(k + 40) * 0.4, what = r(k + 50);
        shape.at([(r(k + 60) - 0.5) * 0.4, 1.85, d], r(k + 70) * 180, () => {
          if (what < 0.3) plant(shape, { size: 0.45, seed: k + i });
          else if (what < 0.62) { shape.box([-0.28, 0, -0.2], [0.28, 0.3, 0.2], P.planks, { bevel: 0.012 }); if (what < 0.48) shape.box([-0.2, 0.3, -0.16], [0.24, 0.52, 0.17], { ...P.planks, tint: [0.8, 0.56, 0.34] }, { bevel: 0.012 }); }
          else if (what < 0.82) for (const q of [-0.2, 0.14]) shape.tube([[q, 0, 0], [q, 0.34, 0]], 0.13, { ...P.tiles, tint: [0.72, 0.44, 0.28] }, 12, true);
        });
      }
    });
  }
}
