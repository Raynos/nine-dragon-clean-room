// The street itself: wet paving over the city's slabs, the white line somebody painted along the edge so that one finds it in the dark, the railing,
// the two decks of wood over the river, and the washing that still hangs there.
import type { Solid } from '../../core/place';
import type { Green } from '../../look/green/green';
import { line } from '../../look/green/washing';
import { rail } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { ARCHES, BACK, BAYS, CEILING, CRATE, DECKS, EDGE, FLOOR, FRONTS, GATES, PIER, PROUD, RAILS, WATER, between, city, sections, turnOf } from './where';

const p = (scan: string, tint: V3, wet: number, grime: number): Paint => ({ scan, tint, wet, grime });
const STONE = p('paving-granite', [0.66, 0.68, 0.74], 0.95, 0.5), SLAB = p('concrete-stained', [0.64, 0.7, 0.8], 0.6, 1), WOOD = p('wood-planks', [1.25, 1.05, 0.85], 0.55, 0.6), BEAM = p('wood-dark', [0.9, 0.75, 0.6], 0.4, 0.8), WHITE: Paint = { scan: 'concrete-plain', tint: [2, 1.98, 1.9], wet: 0.3, grime: 0.15 }, UNDER = p('concrete-dark', [0.85, 0.85, 0.85], 0.5, 1);
const up = ([x, y, z]: V3, by: number): V3 => [x, y + by, z], mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const flat = (s: Shape, a: V3, b: V3, c: V3, d: V3, paint: Paint): void => { const w = Math.hypot(b[0] - a[0], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[2] - a[2]); s.quad(a, b, c, d, paint, { normal: [0, 1, 0], uv: [[0, 0], [w, 0], [w, h], [0, h]] }); };

/** the lines across the street: at each pier's two corners and at the bay's end */
const across = (): { edge: V3; back: V3 }[] => Object.keys(ARCHES).map(Number).filter((n) => n >= 5).flatMap((n) => [{ edge: city(n, -PIER, EDGE), back: city(n, -PIER, BACK) }, ...(n < 13 ? [{ edge: city(n, 6, EDGE), back: city(n, 6, BACK) }] : [{ edge: city(n, PIER, EDGE), back: city(n, PIER, BACK) }])]);
export function ground(s: Shape, wet: Shape): void {
  const all = across();
  for (let i = 0; i + 1 < all.length; i++) {
    const a = all[i]!, b = all[i + 1]!; flat(wet, up(a.edge, 0.012), up(b.edge, 0.012), up(b.back, 0.012), up(a.back, 0.012), STONE);
    s.quad(up(a.edge, 0.012), up(a.edge, -0.6), up(b.edge, -0.6), up(b.edge, 0.012), SLAB); // the slab's face over the river
    s.quad(up(b.edge, CEILING - FLOOR), up(a.edge, CEILING - FLOOR), up(a.back, CEILING - FLOOR), up(b.back, CEILING - FLOOR), UNDER, { normal: [0, -1, 0] }); s.quad(up(b.edge, CEILING - FLOOR + 0.6), up(a.edge, CEILING - FLOOR + 0.6), up(a.edge, CEILING - FLOOR), up(b.edge, CEILING - FLOOR), SLAB);
  }
  // the watchman's line: worn through where most people walked
  const strip = (a: V3, b: V3, wide: number, seed: number): void => { const { mid, long, turn } = between(a, b); let x = -long / 2, k = 0; while (x < long / 2 - 0.05) { const l = Math.min(long / 2 - x, 0.5 + ((seed * 7 + k * 5) % 9) * 0.16); s.at(mid, turn, () => s.box([x, 0, -wide], [x + l - ((seed + k) % 4 ? 0.02 : 0.14), 0.02, 0], WHITE, { skip: 'y' })); x += l; k++; } };
  all.slice(0, -1).forEach((a, i) => { if (!DECKS.some((d) => sections(d).some((q) => Math.hypot((q.a[0] + q.b[0]) / 2 - (a.edge[0] + all[i + 1]!.edge[0]) / 2, (q.a[2] + q.b[2]) / 2 - (a.edge[2] + all[i + 1]!.edge[2]) / 2) < 1.6))) strip(a.edge, all[i + 1]!.edge, 0.14, i); });
  DECKS.forEach((d) => sections(d).forEach((q, i) => strip(up(q.d, 0.01), up(q.c, 0.01), 0.14, i + 20)));
}
/** boards laid across, on beams, on struts that go down to the piers of the row below */
export function decks(s: Shape): void {
  for (const deck of DECKS) sections(deck).forEach(({ a, b, c, d }, i) => {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 0.19));
    for (let k = 0; k < n; k++) { const k0 = k / n, k1 = (k + 1) / n - 0.012 / long, h = 0.01 + ((k * 7 + i * 3) % 5) * 0.0025, tone = 0.8 + ((k * 11 + i * 5) % 7) * 0.07, w: Paint = { ...WOOD, tint: [1.25 * tone, 1.05 * tone, 0.85 * tone] }; const q = [mix(d, c, k0), mix(d, c, k1), mix(a, b, k1), mix(a, b, k0)].map((v) => up(v, h)) as [V3, V3, V3, V3]; s.quad(q[0], q[1], q[2], q[3], { ...w, turn: true }, { normal: [0, 1, 0] }); }
    s.quad(up(d, -0.05), up(d, 0.01), up(a, 0.01), up(a, -0.05), BEAM); for (const k of [0.04, 0.5, 0.96]) { const x = mix(a, b, 0.5), y = mix(d, c, 0.5); void x; void y; s.tube([up(mix(a, d, k), -0.12), up(mix(b, c, k), -0.12)], 0.09, BEAM, 6, true); }
    s.quad(up(c, -0.03), up(d, -0.03), up(d, 0.012), up(c, 0.012), BEAM); s.quad(up(a, -0.03), up(b, -0.03), up(c, -0.03), up(d, -0.03), BEAM, { normal: [0, -1, 0] });
    for (const [t, q] of [[mix(a, b, 0.2), mix(d, c, 0.2)], [mix(a, b, 0.8), mix(d, c, 0.8)]] as const) if (long > 2) { s.tube([up(mix(t, q, 0.85), -0.15), up(mix(t, q, 0), -3.2)], 0.08, BEAM, 6); s.tube([up(q, -0.15), up(t, -0.2)], 0.08, BEAM, 6); }
    if (long > 3) for (const k of [0.1, 0.9]) s.tube([up(mix(d, c, k), -0.1), [mix(d, c, k)[0], WATER - 1.5, mix(d, c, k)[2]]], 0.11, BEAM, 8);
  });
}
/** the railings: iron along the street, and round both decks */
export function railings(s: Shape): V3[][] {
  const lines: V3[][] = RAILS.map(([[n, x], [m, y]]) => [city(n, x, EDGE - 0.06), ...(m > n ? [city(n, 6, EDGE - 0.06)].filter(() => x < 6) : []), city(m, y, EDGE - 0.06)]);
  for (const deck of DECKS) { const q = sections(deck), first = q[0]!, last = q[q.length - 1]!; lines.push([first.a, mix(first.d, first.a, 0.02), ...q.slice(1).map((v) => mix(v.d, v.a, 0.02)), mix(last.c, last.b, 0.02), last.b]); }
  for (const l of lines) rail(s, l, { high: 1.05, every: 1.6, paint: { scan: 'metal-flaking', tint: [1.7, 0.75, 0.55], wet: 0.9, grime: 0.3 } }); return lines;
}
/** the box beside the trader's table, with the cold lamp on it (left.ts) */
export function crate(s: Shape): void {
  const [n, x, z] = CRATE, wood = (k: number): Paint => ({ ...WOOD, tint: [0.95 - k * 0.12, 0.7 - k * 0.1, 0.48 - k * 0.08] });
  s.at(city(n, x, z, 0.012), turnOf(n) + 8, () => { for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { s.box([-0.24, 0.02 + i * 0.13, q * 0.17 - 0.01], [0.24, 0.135 + i * 0.13, q * 0.17 + 0.01], wood(i), { bevel: 0.004 }); s.box([q * 0.23 - 0.01, 0.02 + i * 0.13, -0.16], [q * 0.23 + 0.01, 0.135 + i * 0.13, 0.16], wood(i), { bevel: 0.004 }); } for (let i = 0; i < 3; i++) s.box([-0.25, 0.385, -0.18 + i * 0.125], [0.25, 0.4, -0.065 + i * 0.125], wood(i % 2), { bevel: 0.004 }); });
}
/** where work hangs: a board on two legs at the end of the second deck, with papers on it. (What is asked for stands on the screen: nothing can be read here) */
export function notices(s: Shape): void {
  s.at(city(11, 0.9, 3.05, 0), turnOf(11) + 180, () => {
    for (const x of [-0.62, 0.62]) s.box([x - 0.035, 0, -0.035], [x + 0.035, 1.95, 0.035], BEAM, { bevel: 0.006 }); for (let i = 0; i < 4; i++) s.box([-0.72, 0.98 + i * 0.22, 0.03], [0.72, 1.19 + i * 0.22, 0.055], { ...WOOD, tint: [0.8 - (i % 2) * 0.14, 0.62 - (i % 2) * 0.1, 0.45 - (i % 2) * 0.08] }, { bevel: 0.004 });
    ([[-0.46, 1.42, 0.26, 0.36, 4], [-0.12, 1.36, 0.3, 0.42, -3], [0.24, 1.5, 0.22, 0.3, 6], [0.5, 1.34, 0.24, 0.34, -5], [0.2, 1.14, 0.26, 0.2, 2]] as const).forEach(([x, y, w, h, lean], i) => { const a = lean * Math.PI / 180, q = (u: number, v: number, out: number): V3 => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a), 0.06 + i * 0.001 + out]; s.quad(q(-w / 2, -h / 2, 0.02), q(w / 2, -h / 2, 0.008), q(w / 2, h / 2, 0), q(-w / 2, h / 2, 0), { scan: 'concrete-plain', tint: [1.5 - i * 0.1, 1.32 - i * 0.1, 1 - i * 0.1], grime: 0.3 }, { normal: [0, 0, 1] }); });
  });
}
/** the locked gates: bars in a frame, a rail across, a chain with its lock */
export function gates(s: Shape): void {
  const bar: Paint = { scan: 'metal-flaking', tint: [1.1, 0.6, 0.5], wet: 0.8, grime: 0.4 }, high = 2.9;
  for (const [[n, x, z], [m, u, w]] of GATES) {
    const { mid, long, turn } = between(city(n, x, z), city(m, u, w)), h = long / 2; s.at(mid, turn, () => {
      const leaves = Math.max(1, Math.round(long / 2.2)); for (let i = 0; i <= leaves; i++) { const k = -h + (long * i) / leaves; s.box([k - 0.05, 0, -0.05], [k + 0.05, high + 0.1, 0.05], bar); }
      for (const y of [0.12, 1.25, high - 0.08]) s.box([-h, y, -0.025], [h, y + 0.07, 0.025], bar); const all = Math.round(long / 0.13); for (let i = 1; i < all; i++) { const k = -h + (long * i) / all; s.tube([[k, 0.14, 0], [k, high + 0.12 + (i % 2) * 0.06, 0]], 0.012, bar, 5); }
      const lock = long > 3 ? 0 : h - 0.16; for (const y of [1.12, 1.2, 1.38]) for (const q of [-1, 1]) s.tube([[lock - 0.12, y, q * 0.05], [lock, y - 0.05, q * 0.075], [lock + 0.12, y, q * 0.05]], 0.011, bar, 5);
      for (const q of [-1, 1]) s.box([lock - 0.045, 0.94, q * 0.07 - 0.02], [lock + 0.045, 1.06, q * 0.07 + 0.02], { scan: 'plain', tint: [0.5, 0.33, 0.1], metal: 0.8, wet: 0.7 }, { bevel: 0.01 });
    });
  }
}
/** lines from pier to pier and over the decks, with what was hung out that evening */
export function washing(c: Green, s: Shape): void {
  BAYS.forEach((n, i) => { if (i % 3 === 2) return; line(c, s, city(n, PIER, -0.6, 4.4), city(n + 1, -PIER, -0.9, 4.5), { seed: 30 + i, near: 1, smooth: 0.7 }); });
  // (over the trader's yard one line farther in and higher, over his head and his sign)
  line(c, s, city(10, PIER, -2.3, 3.8), city(11, -PIER, -2.1, 3.7), { seed: 41, near: 1, smooth: 0.7 });
  const pole = (n: number, x: number, z: number): V3 => { const foot = city(n, x, z), top = up(foot, 3.7); s.tube([foot, top], 0.045, BEAM, 7); s.tube([up(foot, 3.45), up(city(n, x, z - 0.4), 3.45)], 0.02, BEAM, 5); return up(foot, 3.6); };
  // (none hangs on the first of these: a sheet there stood before the lens like a wall when he came by the stop, and now somebody cooks there)
  const d = pole(10, 1, 4.2), e = pole(10, 5.8, 4.2), f = pole(11, 1.5, 4.2);
  line(c, s, d, e, { seed: 5, near: 1, smooth: 0.8 }); line(c, s, e, f, { seed: 6, near: 1, only: 'whites', smooth: 0.9 });
  const g = pole(5, 4.5, 3), h = pole(6, 1, 3), j = pole(6, 5.6, 3), k = pole(7, 3.4, 3); line(c, s, g, h, { seed: 7, near: 1, smooth: 0.8 }); line(c, s, h, j, { seed: 8, near: 1, only: 'whites', smooth: 0.9 }); line(c, s, j, k, { seed: 9, near: 1, smooth: 0.8 });
}

/** m */ const HOLDS = 12;
interface Yawed { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
const yawed = (at: V3, turn: number, [hx, hy, hz]: V3): Yawed => ({ x: at[0], y: at[1], z: at[2], hx, hy, hz, yaw: turn * Math.PI / 180 });
/** the fronts stand out from the city's piers, the decks and rails are ours: all of it as boxes, for his feet and for the light */
export function solidsOf(): { ground: Solid[]; light: Yawed[] } {
  const high = CEILING - FLOOR, fronts = FRONTS.map((f) => yawed([f.at[0] - Math.sin(f.turn * Math.PI / 180) * PROUD / 2, FLOOR + high / 2, f.at[2] - Math.cos(f.turn * Math.PI / 180) * PROUD / 2], f.turn, [f.wide / 2, high / 2, PROUD / 2]));
  const boards = DECKS.flatMap((d) => sections(d).map(({ a, b, c, d: e }) => { const o = between(e, c), i = between(a, b), mid = mix(i.mid, o.mid, 0.5), deep = Math.hypot(o.mid[0] - i.mid[0], o.mid[2] - i.mid[2]); return yawed(up(mid, -0.15), between(mix(a, e, 0.5), mix(b, c, 0.5)).turn, [Math.max(i.long, o.long) / 2 + 0.03, 0.15, deep / 2 + 0.05]); }));
  // (the city's slabs end with the bay, and between there and the next pier the paving had nothing under it: he fell through into the storey below)
  const deep = (EDGE - BACK) / 2, strip = (n: number, x: number): Yawed => yawed(city(n, x, (EDGE + BACK) / 2, -0.15), turnOf(n), [1.1, 0.15, deep + 0.05]), ends = Object.keys(ARCHES).map(Number).filter((n) => n >= 5).flatMap((n) => [strip(n, -PIER - 0.9), ...(n < 13 ? [strip(n, 6.9)] : [])]);
  const lines: V3[][] = []; { const none = { tube() {}, box() {} } as unknown as Shape; lines.push(...railings(none)); }
  // (12 m high, over the railing unseen: it holds whoever jumps at it running, and its top is out of his reach, or he would hang there by nothing. The gates as well)
  const wall = (a: V3, b: V3): Yawed => { const { mid, long, turn } = between(a, b); return yawed(up(mid, HOLDS / 2), turn, [long / 2 + 0.03, HOLDS / 2, 0.05]); };
  const rails = [...lines.flatMap((l) => l.slice(1).map((b, i) => wall(l[i]!, b))), ...GATES.map(([[n, x, z], [m, u, w]]) => wall(city(n, x, z), city(m, u, w)))];
  const solid = (tone: 'wall' | 'floor') => ({ yaw, ...q }: Yawed): Solid => ({ ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, tone });
  return { ground: [...fronts.map(solid('wall')), ...rails.map(solid('wall')), ...boards.map(solid('floor')), ...ends.map(solid('floor'))], light: [...fronts, ...boards] };
}
