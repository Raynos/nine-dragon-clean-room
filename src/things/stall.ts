// A street stall: a table under a sheet on four poles, with one trade's goods, in the light of its own lamp, which shines through the cloth. Or shut: a sheet tied over the goods, and dark.
// And a booth, the same with three walls of canvas. How a form is made and kept to its box: forms.ts.
import { Shape, type V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { between, dyed, pick, type RGB } from '../look/things/make';
import { Cloth } from './cloth';
import { bar, PIPE, PLANK, smooth, WOOD, type Form, type Level } from './forms';
import { dressBack, spot } from './back';
import { laysOut, type Shown } from './goods';

/** `l`, `w`, `h` and `foot` are the counter's, `off`: so far along z it stands from the middle; `roof`: how long, how deep and how high over the counter's middle its cloth is; `fringe`: how far its edges hang; `flat`: no ridge */
export interface Stall { l: number; w: number; h: number; foot: number; roof: V3; fringe: number; flat?: boolean; off?: number; /** a cloth hangs behind its goods, from the roof's edge to the counter */ back?: boolean; /** goods hang behind the counter without a cloth, on a bar between its poles */ hung?: boolean; /** a thin cloth, straight down close behind them */ thin?: boolean; striped?: boolean | 'some'; /** m its counter's cloth ends over the ground. The city's street stalls hang .35 m over the street and .23 over the kerb, so their feet go down to the street and the cloth ends over the kerb */ hem?: number }
/** how much of a bulb's light falls so far from it: all of it within half a metre, then less and less, as light does */
const glow = (a: V3, b: V3): number => { const d = ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) / 0.2; return 1 / (1 + d * d / (1 + d)); };
const ROOF = (l: number, h: number, w: number): V3 => [l * 1.2, w * 1.3, h / 2 + 0.3];
const CRATES: readonly RGB[] = [[0.35, 0.02, 0.018], [0.014, 0.09, 0.3], [0.014, 0.18, 0.085]];

/** `sells`: left out, it is shut */
export function stall(o: Stall, seed: number, level: Level, sells?: Shown): Form {
  const off = o.off ?? 0, r = dice(seed * 23 + 4), cloth = new Cloth(), goods = new Cloth(), frame = new Shape(), { l, w, foot } = o, [L, W, high] = o.roof, table = foot + o.h, half = l / 2, deep = w / 2, n = level === 0 ? 5 : 3, sag = between(r, 0.06, 0.12), way = r() * 6, peak = o.flat ? 0.1 : between(r, 0.05, 0.14), rough = level < 2 ? 1 : 0;
  // the sheet: a ridge along its middle, hollows between the poles, its edges hanging on the two long sides. The lamp hangs under the middle: there it glows most
  const roof = (u: number, v: number): V3 => { const k = Math.abs(2 * v - 1); return [(u - 0.5) * L, high + peak * (1 - k) - 0.05 * k - sag * Math.sin(Math.PI * u) * (0.35 + 0.65 * k) * (rough ? 1 : 0.5) + rough * 0.012 * Math.sin(u * 17 + v * 9 + way), (v - 0.5) * W]; };
  const own = dice(seed * 31 + 9), x = level === 2 ? 0 : between(own, -0.25, 0.25) * l, top = high - 0.02, /* (close under the cloth, and small: the lens goes in there too) */ drop = level === 2 ? 0.2 : between(own, 0.15, 0.24), bulb: V3 = [x, top - drop, 0], lamp = (u: number, v: number): number => glow(bulb, roof(u, v));
  cloth.lit = { striped: o.striped };
  cloth.sheet([14, 6, 2][level]!, [10, 4, 2][level]!, (u, v) => { const k = Math.abs(2 * v - 1); return { at: roof(u, v), u: u * L, v: v * W, shade: 0.85 + 0.15 * k, wet: smooth(0.6, 1, k) * 0.7 + (u < 0.12 || u > 0.88 ? 0.3 : 0), loose: Math.sin(Math.PI * u) * 0.3, lamp: lamp(u, v) }; });
  for (const v of [0, 1]) cloth.sheet([16, 7, 1][level]!, level === 0 ? 2 : 1, (a, s) => {
    const u = v ? a : 1 - a, e = roof(u, v), lobe = Math.abs(Math.sin(u * 11 + way + v * 2)), drop = rough ? 0.65 + 0.5 * lobe : 0.9; return { at: [e[0], e[1] - o.fringe * s * drop, e[2] + rough * 0.025 * Math.sin(u * 29 + way) * s], u: u * L, v: W + s * o.fringe, shade: 0.82, wet: 0.4 + 0.6 * s, loose: s, /* (its hem is all that one sees of the lamp from above) */ lamp: sells ? 0.05 + 0.95 * s ** 3 : 0 };
  });
  // on the counter's long sides a cloth to the ground, in a darker dye than the roof's
  cloth.lit = { hue: [0.55, 0.5, 0.5] };
  for (const z of [-1, 1]) cloth.sheet([18, 6, 1][level]!, level === 0 ? 3 : 1, (a, s) => {
    const u = z > 0 ? a : 1 - a, fold = Math.sin(u * l * 15 + way); return { at: [(u - 0.5) * (l + 0.06), table + 0.015 - s * (o.h - 0.06 - (o.hem ?? 0) - rough * 0.05 * Math.sin(u * 7 + way)), off + z * (deep + 0.055 + rough * 0.022 * fold * s)], u: u * l, v: s * o.h, shade: 0.78 + 0.16 * fold ** 2, wet: smooth(0.6, 1, s) * 0.8, loose: s * 0.4, lamp: sells ? 0.4 * (1 - s) ** 2 : 0 };
  });
  if (o.back) {
    cloth.lit = { inner: true, clean: 0.45, hue: [0.95, 0.78, 0.58] }; /* (whoever sells stands between it and the counter) */ const z0 = W / 2 - 0.03, z1 = W / 2 + 0.28, y0 = high - 0.08, y1 = foot + 0.12;
    cloth.sheet([14, 6, 4][level]!, [8, 4, 2][level]!, (u, s) => { const e = (u - 0.5) * (l + 0.3), fold = rough * 0.03 * Math.sin(u * 23 + way), at: V3 = [e, y0 + (y1 - y0) * s, z0 + (z1 - z0) * s + fold * s]; return { at, u: u * l, v: s * (y0 - y1), shade: 0.78 + 0.2 * Math.sin(u * 23 + way) ** 2, wet: 0.2, loose: s * 0.2, lamp: sells ? spot(at[0] - x, at[1] - bulb[1] + 0.25, l) : 0 }; });
  }
  if (o.thin) {
    cloth.lit = { inner: true, clean: 0.45, hue: [0.95, 0.78, 0.58] }; const z = W / 2 - 0.02, y0 = high - 0.08, y1 = foot + 0.12;
    cloth.sheet([12, 5, 3][level]!, [6, 3, 2][level]!, (u, s) => { const e = (u - 0.5) * (L - 0.16), at: V3 = [e, y0 + (y1 - y0) * s, z + rough * 0.01 * Math.sin(u * 23 + way) * s]; return { at, u: u * l, v: s * (y0 - y1), shade: 0.78 + 0.2 * Math.sin(u * 23 + way) ** 2, wet: 0.2, loose: s * 0.1, lamp: sells ? spot(at[0] - x, at[1] - bulb[1] + 0.25, l) : 0 }; });
  }
  if (level < 2) {
    for (const z of [-1, 1]) {
      bar(frame, [-L / 2, high - 0.06, z * (W / 2 - 0.05)], [L / 2, high - 0.06, z * (W / 2 - 0.05)], 0.014, WOOD, n);
      for (const x of [-1, 1]) { bar(frame, [x * (L / 2 - 0.1) + between(r, -0.03, 0.03), foot, z * (W / 2 - 0.07)], [x * (L / 2 - 0.1), high - 0.05, z * (W / 2 - 0.07)], 0.017, r() < 0.5 ? PIPE : WOOD, n); frame.box([x * (half - 0.06) - 0.02, foot, off + z * (deep - 0.06) - 0.02], [x * (half - 0.06) + 0.02, table, off + z * (deep - 0.06) + 0.02], WOOD, { skip: 'yY' }); }
    }
    frame.box([-half - 0.05, table, off - deep - 0.05], [half + 0.05, table + 0.03, off + deep + 0.05], PLANK, level ? { skip: 'y' } : { bevel: 0.008 });
  }
  if (!sells) {
    goods.lit = { hue: [0.5, 0.55, 0.6] }; const [nu, nv] = [[14, 10], [6, 4], [3, 3]][level]! as [number, number];
    goods.sheet(nu, nv, (u, v) => { const over = smooth(0.8, 1, Math.max(Math.abs(2 * u - 1), Math.abs(2 * v - 1))); return { at: [(u - 0.5) * (l + 0.16), table + 0.06 + (0.2 + 0.05 * Math.sin(u * 13 + way) * Math.cos(v * 6 + way)) * (1 - over) - over * 0.16, off + (v - 0.5) * (w + 0.16)], u: u * l, v: v * w, wet: 0.5, shade: 0.8 }; });
    return { cloth, goods, frame };
  }
  laysOut(goods, sells, { l, w, table: table + 0.03, high: high - 0.1, bright: o.flat ? 0.73 : 1 }, seed, level); goods.moves(off);
  if (o.hung && level < 2) bar(frame, [-L / 2 + 0.1, high - 0.2, W / 2 - 0.07], [L / 2 - 0.1, high - 0.2, W / 2 - 0.07], 0.012, WOOD, n);
  if ((o.back || o.hung) && level < 2) dressBack(goods, sells, { l: l + 0.2, rod: [high - 0.2, W / 2 - 0.09], shelf: [table + 0.2, off + deep - 0.12, 0.2] }, seed, level as 0 | 1);
  const by = pick(r, [-1, 1]) * (half - 0.3), paint = dyed(pick(r, CRATES), { wet: 0.4, grime: 0.8 });
  goods.lit = { is: 'goods', bulb: 1 }; goods.box([x - 0.035, top - drop - 0.08, -0.035], [x + 0.035, top - drop, 0.035]);
  if (level < 2) { goods.lit = { is: 'goods', plain: true, hue: [0.03, 0.03, 0.03] }; goods.box([x - 0.005, top - drop, -0.005], [x + 0.005, top, 0.005]); for (let k = 0; k < 2; k++) frame.box([by - 0.2, foot + k * 0.2, off + deep + 0.1], [by + 0.2, foot + 0.18 + k * 0.2, off + deep + 0.36], paint, level ? { skip: 'y' } : { bevel: 0.012 }); }
  if (level === 0) { goods.lit = { is: 'goods', plain: true, hue: [0.14, 0.12, 0.1] }; goods.box([x - 0.085, top - drop + 0.005, -0.085], [x + 0.085, top - drop + 0.02, 0.085], 1, 0.4); }
  return { cloth, goods, frame };
}

/** In the city's file 45 of the 78 tents are red, all of those on the square under the stair among them. Those wear one of six cloths instead, by their number: no two side by side the same (tests/things/tents.test.ts) */
const REDS = [0xb43636, 0xb45136], TENTS = [0xd89936, 0x489999, 0xb45136, 0x639963, 0xbdbdab, 0x997e36] as const;
export const tentDye = (no: number, roof: number): number => (REDS.includes(roof) ? TENTS[(Math.imul(no, 0x45d9f3b) >>> 16) % TENTS.length]! : roof);
/** Its middle is the box's: three walls of canvas, a counter to the street, a sheet over it that is larger than it. One bumps into the whole box, so the counter stands on its front edge (-z) and the canvas on its other sides */
export function booth(l: number, h: number, w: number, seed: number, level: Level, sells?: Shown): Form {
  const f = stall({ l: l - 0.2, w: 0.8, h: 0.85, foot: -h / 2, roof: ROOF(l, h, w), fringe: 0.32, off: -w / 2 + 0.45, striped: 'some' }, seed, level, sells), walls = f.cloth!, way = seed * 1.7, rough = level < 2 ? 1 : 0; walls.lit = { inner: true, clean: 0.45, hue: [0.95, 0.78, 0.58] };
  /** (rolled up: its cloth ends at a third of its height, with a roll along its hem) */ const UP = 0.36, wall = (a: V3, b: V3, up = false): void => {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = (b[2] - a[2]) / long, nz = -(b[0] - a[0]) / long;
    walls.sheet([16, 6, 4][level]!, [8, 4, 2][level]!, (u, v) => { const s = v * (up ? UP : 1), fold = rough * 0.035 * Math.sin(u * 21 + way) * s; return { at: [a[0] + (b[0] - a[0]) * u + fold * nx, h / 2 + 0.1 - s * (h + 0.05), a[2] + (b[2] - a[2]) * u + fold * nz], u: u * long, v: s * h, shade: 0.72 + 0.2 * Math.sin(u * 21 + way) ** 2, wet: smooth(0.7, 1, s), loose: s * 0.3, /* (its sides have less of it, and are dark towards the street) */ lamp: sells ? (a[2] === b[2] ? spot(a[0] + (b[0] - a[0]) * u, s * (h + 0.05) - 0.6, l) : 0.42 * spot((a[2] + (b[2] - a[2]) * u - w / 4) * 1.6, s * (h + 0.05) - 0.6, l)) : 0 }; });
    if (up) { walls.lit = { clean: 0.45, hue: [0.95, 0.78, 0.58] }; const y = h / 2 + 0.1 - UP * (h + 0.05), n = level ? 4 : 8; walls.sheet(1, n, (u, v) => ({ at: [a[0] + Math.cos(v * 6.283) * 0.07, y + Math.sin(v * 6.283) * 0.07, a[2] + (b[2] - a[2]) * u], u: u * long, v: v * 0.44, shade: 0.7 + 0.25 * Math.sin(v * 6.283) })); }
  };
  if (sells && level < 2) dressBack(f.goods!, sells, { l: l - (sells === 'greens' ? 0.08 : 0.2), rod: [h / 2 - 0.28, w / 2 - 0.1], shelf: [-h / 2 + 1.2, w / 2 - 0.22, 0.32], big: 1.55 }, seed, level as 0 | 1);
  wall([-l / 2, 0, w / 2], [l / 2, 0, w / 2]); wall([-l / 2, 0, -w / 2], [-l / 2, 0, w / 2]); wall([l / 2, 0, w / 2], [l / 2, 0, -w / 2], !!sells);
  // under the side that is rolled up, a board with more of what it sells, in the lamp's light: that is what one sees of it from the stairs
  if (sells) { const g = f.goods!, r = dice(seed * 71 + 13), x = l / 2 - 0.27, y = -h / 2 + 0.8, z0 = -w / 2 + 0.95, z1 = w / 2 - 0.16; g.lit = { is: 'goods', plain: true, hue: [0.15, 0.095, 0.055], lamp: 0.6 }; g.box([x - 0.25, y - 0.05, z0], [x + 0.25, y, z1]); if (!level) for (const z of [z0 + 0.04, z1 - 0.04]) g.box([x + 0.17, -h / 2, z - 0.02], [x + 0.21, y - 0.05, z + 0.02]); const n = level === 0 ? 7 : level === 1 ? 3 : 2, m = level === 0 ? 3 : level === 1 ? 2 : 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = between(r, 0.7, 1.35), q = (z1 - z0) / n; g.lit = { is: 'goods', lamp: 0.95, hue: [k, k * between(r, 0.8, 1.2), k * between(r, 0.7, 1.15)] }; g.lump([x + (j - (m - 1) / 2) * 0.17, y + 0.01, z0 + (i + 0.5) * q], [0.24 / m, between(r, 0.07, 0.15), q * 0.46], 0.95, r() * 3, 0.15); } }
  return f;
}
