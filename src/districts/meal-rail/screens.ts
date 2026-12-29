// Washers dry narrow lengths of binding at the windy turn. The metal mesh behind them is
// continuous. It keeps a runner on the stair above the blind ledge at 194 m.
import type { V3 } from '../../look/parts/shape';
import { BRASS } from '../../look/things/make';
import { BLUE, FLAME, type Frame, IRON, JADE, MILK, SILK } from './kit';
import { BED, bend, HIGH, STAIR } from './site';

/** An open weave supported by uprights, bolted above the solid toe and hand rail. */
function screen(f: Frame, a: V3, b: V3, pieces: number, cloth: boolean): void {
  const [x, y, z] = a, end = b[1], w = Math.hypot(b[0] - x, b[2] - z);
  const delta = end - y, deg = -Math.atan2(b[2] - z, b[0] - x) * 180 / Math.PI;
  const point = (k: number, h: number, out = 0): V3 => [w * k, delta * k + h, out];
  const { s } = f;
  s.at(a, deg, () => {
    for (const h of [1.17, 1.64, 2.17, 2.68, 3.08]) s.tube([point(0, h), point(1, h)], h === 3.08 ? .043 : .017, IRON, 5);
    for (let i = 0; i <= pieces; i++) {
      const k = i / pieces;
      s.tube([point(k, .53), point(k, 3.14)], .042, JADE, 6, true);
      s.tube([point(k, 2.94), point(k, 3.03)], .058, BRASS, 6);
      if (i >= pieces) break;
      const l = (i + 1) / pieces;
      for (let j = 0; j < 3; j++) {
        const r = (i + j / 3) / pieces, t = (i + (j + 1) / 3) / pieces;
        s.tube([point(r, 1.11), point(t, 2.17), point(r, 3.06)], .009, JADE, 3);
        s.tube([point(t, 1.11), point(r, 2.17), point(t, 3.06)], .009, JADE, 3);
      }
      if (!cloth && i % 3 !== 0) continue;
      const u = k + .096 / pieces, v = l - (cloth ? .23 : .53) / pieces;
      const low = 1.29 + (i * 7 % 5) * .166, wind = cloth ? -.187 : .115;
      const q = point(u, 2.67, .034), r = point(v, 2.67, .034), t = point(v, low, wind), e = point(u, low - .05, wind);
      const dye = i % 4 === 3 ? SILK : i % 2 ? BLUE : MILK;
      s.quad(q, r, t, e, dye); s.quad(e, t, r, q, dye);
      for (const k of [u, v]) s.tube([point(k, 2.58, .049), point(k, 2.73, .032)], .022, FLAME, 4);
    }
  });
}

export function drying(f: Frame, net: number): void {
  const middle = (HIGH + net) / 2, outside = STAIR.far + 2.1;
  screen(f, [59.04, middle, STAIR.near], [59.04, middle, outside], 4, true);
  screen(f, [59.04, middle, outside], [61.3, middle, outside], 2, false);
  screen(f, [61.3, middle, outside], [69.34, net, outside], 7, false);
  const a = bend(12.46, -3.857), b = bend(19.35, -3.857);
  f.body([(a.x + b.x) / 2, HIGH + 2.035, (a.z + b.z) / 2], [19.35 - 12.46, 2.17, .083], BED.turn);
  screen(f, [a.x, HIGH, a.z], [b.x, HIGH, b.z], 6, true);
}
