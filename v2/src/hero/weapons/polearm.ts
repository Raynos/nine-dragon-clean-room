// The grip socket's +Y runs along the haft, +Z is the cutting edge. The
// crescent is ground down from a raised spine, with a separate silver bevel.
import { Fittings } from '../../cityscape/fixtures';
import { S, V3 as v } from '../../look/geo';

const butt = -0.673;
export const GUANDAO_TIP = 1.764;
const BRONZE = 0xc49150,
  INK = 0x122328,
  GOLD = 0xffca73,
  OXIDE = 0x416959,
  RED = 0xad251d;

// Station, back, belly, ridge thickness. A hooked tooth stands off the back
// of the blade below the fuller. Only the very last facet tapers to a point.
const face = [
  [1.127, -0.019, 0.021, 0.018],
  [1.163, -0.052, 0.046, 0.022],
  [1.188, -0.087, 0.076, 0.021],
  [1.204, -0.049, 0.104, 0.021],
  [1.245, -0.058, 0.129, 0.021],
  [1.284, -0.093, 0.142, 0.02],
  [1.302, -0.067, 0.149, 0.019],
  [1.338, -0.046, 0.154, 0.018],
  [1.401, -0.037, 0.156, 0.017],
  [1.473, -0.023, 0.15, 0.016],
  [1.543, -0.004, 0.137, 0.015],
  [1.604, 0.014, 0.115, 0.013],
  [1.671, 0.039, 0.095, 0.009],
  [1.722, 0.055, 0.081, 0.005],
  [GUANDAO_TIP, 0.072, 0.073, 0.0005],
] as const;

export function guandao() {
  const g = new Fittings();
  for (const sign of [-1, 1]) {
    const bevel = (station: (typeof face)[number], t: number, scale: number) => {
      const [y, a, b, h] = station;
      return v(sign * h * scale, y, a + (b - a) * t);
    };
    const bands = [
      [0, 0, 0.14, 0.91, 0x6f8582],
      [0.14, 0.91, 0.24, 1, 0x273842],
      [0.24, 1, 0.47, 0.81, 0x466374],
      [0.47, 0.81, 0.71, 0.64, 0x7e939d],
      [0.71, 0.64, 0.938, 0.124, 0xdce8ec],
      [0.938, 0.124, 1, 0, 0xfcffff],
    ];
    for (let i = 1; i < face.length; i++) {
      const a = face[i - 1],
        b = face[i];
      for (const [lo, h0, hi, h1, tint] of bands) {
        const p = bevel(a, lo, h0),
          q = bevel(b, lo, h0),
          r = bevel(b, hi, h1),
          s = bevel(a, hi, h1);
        // The polished edge has a little of the white sky even under a roof.
        g.hex(tint).surf(lo < 0.71 ? S.bareMetal : S.lacquer);
        if (sign > 0) g.quad(p, q, r, s);
        else g.quad(s, r, q, p);
      }
    }
    const flute = face.slice(3, 13).map(k => bevel(k, 0.275, 1.014));
    g.hex(INK).surf(S.bareMetal).tube(flute, 0.0034, 5);
    g.hex(GOLD)
      .surf(S.gold)
      .tube(
        face.slice(3, 12).map(k => bevel(k, 0.316, 0.982)),
        0.0019,
        5
      );
    for (let i = 0; i < 3; i++) {
      const x = sign * (0.021 - i * 0.0014),
        y = 1.246 + i * 0.05;
      g.hex(BRONZE).surf(S.gold).drum(0.011, 0.011, 0.004, 10, x, y, 0.055, 'x');
      g.hex(INK).surf(S.lacquer).drum(0.006, 0.006, 0.007, 8, x, y, 0.055, 'x');
    }
    // A curling gilt thread down either side of the ferrule.
    const curl = [
      v(0.01, 1.107, -0.04),
      v(0.022, 1.149, -0.071),
      v(0.023, 1.176, -0.046),
      v(0.023, 1.176, -0.021),
      v(0.023, 1.198, 0.01),
      v(0.023, 1.188, 0.044),
      v(0.02, 1.153, 0.034),
    ];
    g.hex(BRONZE)
      .surf(S.gold)
      .tube(
        curl.map(p => p.setX(sign * p.x)),
        0.0045,
        6
      );
  }

  g.hex(0x3b1813)
    .surf(S.timber)
    .cyl(0.0185, 0.02, 1.747, 14, 0, butt + 0.059, 0);
  for (const [y, r, h] of [
    [-0.598, 0.025, 0.066],
    [-0.466, 0.023, 0.011],
    [0.083, 0.024, 0.014],
    [0.62, 0.023, 0.012],
    [0.842, 0.022, 0.012],
    [0.899, 0.024, 0.048],
    [1.005, 0.031, 0.07],
  ]) {
    g.hex(BRONZE)
      .surf(S.gold)
      .drum(r * 0.86, r, h, 14, 0, y);
    for (const a of [-1, 1]) g.hex(GOLD).drum(r + 0.001, r + 0.001, 0.004, 14, 0, y + h * 0.49 * a);
  }
  // A wrapped fighting grip with a spiralling exposed seam.
  for (const [start, n] of [
    [-0.48, 19],
    [0.609, 8],
    [0.908, 6],
  ]) {
    g.hex(INK)
      .surf(S.cloth)
      .cyl(0.021, 0.021, n * 0.027, 12, 0, start, 0);
    for (let j = 0; j < n; j++) {
      g.at(0, start + j * 0.027 + 0.009, 0, 0, 0.27)
        .hex(j % 4 === 2 ? 0x4e392d : 0x32261f)
        .surf(S.lacquer)
        .drum(0.022, 0.023, 0.019, 10)
        .pop();
    }
  }
  // A bronze dragon-mouth stop, its rings backed by dark verdigris.
  g.hex(OXIDE).surf(S.bareMetal).drum(0.028, 0.048, 0.113, 14, 0, 1.073);
  for (const [y, r, h] of [
    [1.042, 0.041, 0.012],
    [1.09, 0.048, 0.014],
    [1.12, 0.07, 0.018],
    [1.131, 0.049, 0.009],
  ]) {
    g.hex(BRONZE)
      .surf(S.gold)
      .drum(r * 0.93, r, h, 16, 0, y);
  }
  g.hex(0x7d5b37).surf(S.gold).cyl(0.004, 0.024, 0.08, 10, 0, butt, 0);
  // Horsehair bound with a scarlet cord below the guard.
  g.hex(RED).surf(S.cloth).drum(0.036, 0.033, 0.045, 12, 0, 0.988);
  for (let i = 0; i < 9; i++) {
    const t = (i - 4) / 4,
      d = 0.91 - 0.03 * Math.sin(11 * i);
    g.hex([RED, 0xf55127, 0x791a13][i % 3])
      .surf(S.cloth)
      .tube(
        [
          v(0.026 * t, 1.006, -0.018),
          v(0.034 * t, 0.974, -0.056),
          v(0.038 * t, d, -0.091),
          v(0.043 * t - 0.013, d - 0.051, -0.123 + 0.025 * t),
          v(0.047 * t, d - 0.12, -0.174 + 0.02 * t),
        ],
        0.006 - (i % 3) * 0.0006,
        5
      );
  }
  return g.build();
}
