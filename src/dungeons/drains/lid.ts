// The lid over a way down into the Drains: an iron frame let into the street, two leaves with ribs across, a ring in each. Flat enough to be walked over,
// and without a lamp of its own: it lies where somebody else's light falls.
import type { Paint, Shape, V3 } from '../../look/parts/shape';

const IRON: Paint = { scan: 'metal-flaking', tint: [0.62, 0.5, 0.42], wet: 0.8, grime: 0.7 }, DARK: Paint = { ...IRON, tint: [0.3, 0.26, 0.23] };
/** half its side, and the highest of it over the street, m */
export const HALF = 0.8, OVER = 0.035;
export function lid(s: Shape, at: V3, turn: number): void {
  s.at(at, turn, () => {
    const h = HALF, f = h - 0.09; for (const x of [-1, 1]) { s.box([x < 0 ? -h : f, 0, -h], [x < 0 ? -f : h, 0.03, h], IRON, { bevel: 0.008 }); s.box([-f, 0, x < 0 ? -h : f], [f, 0.03, x < 0 ? -f : h], IRON, { bevel: 0.008 }); }
    for (const x of [-1, 1]) {
      const a = x < 0 ? -f + 0.01 : 0.008, b = x < 0 ? -0.008 : f - 0.01, m = (a + b) / 2; s.box([a, 0, -f + 0.01], [b, 0.02, f - 0.01], DARK);
      for (let z = -f + 0.12; z < f - 0.08; z += 0.13) if (Math.abs(z) > 0.12) s.box([a + 0.05, 0.02, z - 0.018], [b - 0.05, 0.03, z + 0.018], IRON, { bevel: 0.006 });
      s.tube(Array.from({ length: 13 }, (_, i): V3 => [m + Math.cos(i / 6 * Math.PI) * 0.075, 0.025, Math.sin(i / 6 * Math.PI) * 0.075]), 0.01, IRON, 6);
    }
  });
}
