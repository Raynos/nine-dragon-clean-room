// More things that only a room of the kit has (own.ts): a bath, nest boxes with pigeons, rows of candles.
import type { V3 } from '../../look/parts/shape';
import { BARE, BRASS, RED_WOOD, WOOD, between, dye, dyed, plain, turned, type RGB } from '../../look/things/make';
import type { Look } from '../../look/things/thing';

const own = (name: string, size: readonly [number, number, number], draw: Look['draw']): Look => ({ kind: 'own', name, taste: [], use: 'none', size, draw });

/** a tub of staves with water in it, long enough to lie in */
export const tub = (wide = 1, long = 1.7, high = 0.62): Look => own('bath of staves', [wide, long, high], (s) => {
  const N = 26, w = wide / 2, l = long / 2, at = (k: number, by: number, y: number): V3 => { const a = (k / N) * Math.PI * 2; return [Math.cos(a) * w * by, y, Math.sin(a) * l * by]; }, water = plain([0.05, 0.16, 0.15], { wet: 1 }), full = high - 0.13;
  for (let k = 0; k < N; k++) {
    const c = dye(BARE, k % 3 ? 0.62 : 0.5); s.quad(at(k + 1, 0.93, 0), at(k, 0.93, 0), at(k, 1, high), at(k + 1, 1, high), c); s.quad(at(k, 0.9, 0.1), at(k + 1, 0.9, 0.1), at(k + 1, 0.93, high), at(k, 0.93, high), c); s.quad(at(k + 1, 1, high), at(k, 1, high), at(k, 0.93, high), at(k + 1, 0.93, high), c);
    s.tri(s.point([0, full, 0], [0, 1, 0], 0, 0, water), s.point(at(k + 1, 0.92, full), [0, 1, 0], 1, 0, water), s.point(at(k, 0.92, full), [0, 1, 0], 1, 1, water));
  }
  for (const y of [0.12, high - 0.16]) s.tube(Array.from({ length: N + 1 }, (_, k) => at(k, 0.945 + y * 0.09, y)), 0.012, BRASS, 5);
});

/** nest boxes with pigeons in them, three rows */
export const nests = (wide: number): Look => own('nest boxes', [wide, 0.38, 1.5], (s, r: () => number) => {
  const n = Math.round(wide / 0.4), w = wide / 2, cw = wide / n, ch = 0.46; s.box([-w, 0, -0.19], [w, 1.5, -0.17], WOOD, { skip: 'z' });
  for (let i = 0; i <= n; i++) s.box([-w + i * cw - 0.012, 0, -0.18], [-w + i * cw + 0.012, 1.5, 0.17], dye(BARE, 0.55)); for (let j = 0; j <= 3; j++) s.box([-w, 0.04 + j * ch, -0.18], [w, 0.062 + j * ch, 0.19], dye(BARE, 0.5));
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    const x = -w + (i + 0.5) * cw, y = 0.062 + j * ch; for (let k = 0; k < 5; k++) s.tube([[x - 0.13, y + 0.012, -0.05 + k * 0.03], [x + 0.13, y + 0.018 + r() * 0.02, -0.02 + r() * 0.1]], 0.004, dyed([0.42, 0.32, 0.13]), 4); if (r() < 0.25) continue;
    const g = between(r, 0.16, 0.34), c = dyed(r() < 0.2 ? [0.6, 0.58, 0.54] : [g, g * 1.04, g * 1.16]), neck = dyed([0.06, 0.2, 0.16], { wet: 0.5 }), side = r() < 0.5 ? -1 : 1;
    s.at([x, y + 0.03, 0.02], side * between(r, 25, 95), () => {
      turned(s, [0, 0, 0], [[0, 0], [0.05, 0.012], [0.068, 0.05], [0.056, 0.088], [0.03, 0.115], [0, 0.12]], c, 14); s.box([-0.03, 0.045, -0.17], [0.03, 0.062, -0.04], dye(c, 0.7), { bevel: 0.006 });
      turned(s, [0, 0.085, 0.04], [[0, 0], [0.034, 0.01], [0.028, 0.045], [0.026, 0.06]], neck, 12); turned(s, [0, 0.135, 0.046], [[0, 0], [0.024, 0.01], [0.027, 0.026], [0.018, 0.044], [0, 0.05]], c, 12); s.tube([[0, 0.158, 0.07], [0, 0.152, 0.095]], 0.0045, dyed([0.4, 0.3, 0.2]), 5, true);
    });
  }
});

/** candles in a row on a board, some burnt far down, all of them lit */
export const candles = (wide: number, wax: RGB = [0.42, 0.03, 0.02]): Look => own('row of candles', [wide, 0.2, 0.4], (s, r: () => number) => {
  const w = wide / 2; s.box([-w, 0, -0.1], [w, 0.025, 0.1], RED_WOOD, { bevel: 0.006 });
  for (let x = -w + 0.07; x < w - 0.04; x += 0.115) { const h = between(r, 0.06, 0.26), z = between(r, -0.04, 0.04); s.tube([[x, 0.025, z], [x, 0.025 + h, z]], 0.018, dyed(wax, { wet: 0.5 }), 10, true); s.tube([[x, 0.03 + h, z], [x, 0.05 + h, z], [x, 0.075 + h, z]], 0.007, plain([1, 0.66, 0.26], { glow: 1 }), 6, true); }
});

/** a wide window over the city at night: towers in three rows, each paler and bluer than the one before it, with somebody's light in one window of four */
export const skyline = (wide = 2, high = 1.45, sky: RGB = [0.5, 0.66, 1]): Look => own('window over the city', [wide, 0.1, high], (s, r: () => number) => {
  const w = wide / 2, lit: readonly RGB[] = [[1, 0.72, 0.36], [1, 0.84, 0.6], [0.62, 0.86, 1], [1, 0.5, 0.3]], at = (x0: number, y0: number, x1: number, y1: number, z: number, c: RGB, glow: number): void => { const a = Math.max(-w, x0), b = Math.min(w, x1), t = Math.min(high, y1); if (b > a && t > y0) s.quad([a, y0, z], [b, y0, z], [b, t, z], [a, t, z], plain(c, { glow })); };
  for (let i = 0; i < 8; i++) { const k = 1 - i / 8; at(-w, (i / 8) * high, w, ((i + 1) / 8) * high, -0.049, [sky[0] * (0.05 + k * k * 0.3), sky[1] * (0.05 + k * k * 0.22), sky[2] * (0.09 + k * 0.16)], 0.3); }
  for (let row = 0; row < 3; row++) {
    const z = -0.046 + row * 0.006, dim = [0.1, 0.05, 0.022][row]!, cell = [0.021, 0.03, 0.046][row]!;
    for (let x = -w - r() * 0.15; x < w; ) {
      const wideOf = between(r, 0.14, 0.3) * (1 + row * 0.35), top = high * between(r, 0.42, 0.9) * (1 - row * 0.2), x1 = x + wideOf; at(x, 0, x1, top, z, [sky[0] * dim, sky[1] * dim, sky[2] * dim * 1.3], 0.25);
      for (let u = x + cell * 0.5; u < x1 - cell * 0.7; u += cell) for (let y = 0.02; y < top - cell; y += cell * 1.25) if (r() < 0.24 && u > -w && u + cell * 0.55 < w) { const c = lit[Math.floor(r() * lit.length)]!, k = between(r, 0.3, 0.9) * (0.5 + row * 0.25); at(u, y, u + cell * 0.55, y + cell * 0.7, z + 0.002, [c[0] * k, c[1] * k, c[2] * k], 0.6); }
      if (row === 1 && r() < 0.4) { const c: RGB = r() < 0.5 ? [1, 0.12, 0.1] : [0.1, 0.9, 0.8]; at(x + wideOf * 0.4, top * 0.45, x + wideOf * 0.55, top * 0.9, z + 0.003, c, 0.8); } x = x1 + between(r, 0, 0.09);
    }
  }
  for (const x of [-w, w - 0.05]) s.box([x, 0, -0.03], [x + 0.05, high, 0.045], WOOD, { bevel: 0.006 }); for (const y of [0, high - 0.05]) s.box([-w, y, -0.03], [w, y + 0.05, 0.045], WOOD, { bevel: 0.006 }); s.box([-0.014, 0, -0.03], [0.014, high, 0.02], WOOD, { bevel: 0.005 }); s.box([-w, high * 0.72, -0.03], [w, high * 0.72 + 0.026, 0.018], WOOD, { bevel: 0.005 }); s.box([-w - 0.05, -0.03, -0.05], [w + 0.05, 0.005, 0.05], WOOD, { bevel: 0.006 });
});
