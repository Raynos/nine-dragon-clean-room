// Forty homes in the piers and the rock behind them, left in one night: doors shut, nothing broken, nothing lit. Each has a room below and one above.
import { hash2 } from '../../core/rng';
import { doorway } from '../../look/doors/doors';
import { cage, creeper, leanTo } from '../../look/doors/hanging';
import { pipes, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { DOOR, FRONTS, LOWER, PROUD, UPPER, opened, windows, type Front, type Row } from './where';

const p = (scan: string, tint: V3, wet = 0.2, grime = 0.7): Paint => ({ scan, tint, wet, grime });
/** old blue paint over lime, peeling: under a warm lamp it goes to a dark blue-grey and stands back, so that the pale floor, the doors and the faces are what one sees */
const LIME: readonly Paint[] = [p('plaster-teal', [0.5, 0.5, 0.86]), p('plaster-mossy', [0.42, 0.5, 0.86]), p('plaster-pink', [0.62, 0.54, 0.7]), p('plaster-teal', [0.42, 0.44, 0.76])];
const LOW: readonly Paint[] = [p('tile-worn', [1.1, 1.35, 1.3], 0.7), p('tile-white', [1.1, 1.1, 1], 0.7), p('tile-brown', [1.4, 1, 0.8], 0.7)];
const HIGH = p('concrete-stained', [0.55, 0.64, 0.82], 0.4, 1), BLACK: Paint = { scan: 'plain', tint: [0.012, 0.012, 0.014], wet: 0.2 }, IRON = p('metal-flaking', [0.7, 0.66, 0.62], 0.5);

/** `looted`: the back doors are torn out of their frames, the holes boarded up, and one looks between the boards into an empty room */
function front(s: Shape, f: Front, seed: number, { high: TOP }: Row = LOWER, looted = false): void {
  const HIGH_AT = Math.min(5.5, TOP - 0.3);
  const r = (k: number): number => hash2(seed + 40, k), w = f.wide / 2, holes: Hole[] = [], /* (the wall behind the trader stands back in the dark, and so does the door beside his yard: he is the warm place there) */ dim = looted ? 1 : seed === 22 ? 0.5 : seed === 24 ? 0.3 : 1, faint = (q: Paint): Paint => (dim === 1 ? q : { ...q, tint: [q.tint![0] * dim * 0.92, q.tint![1] * dim, q.tint![2] * dim * 1.06] }), lime = faint(LIME[Math.floor(r(1) * LIME.length)]!), low = seed === 24 ? faint(LOW[Math.floor(r(2) * LOW.length)]!) : LOW[Math.floor(r(2) * LOW.length)]!;
  for (const d of f.doors) { if (!opened(d.n)) holes.push([d.x - DOOR.wide / 2, 0, d.x + DOOR.wide / 2, DOOR.high]); for (const q of windows(d)) holes.push([q.x - q.wide / 2, q.y, q.x + q.wide / 2, q.y + q.tall]); }
  const upTo = (a: number, b: number): Hole[] => holes.map((h): Hole => [h[0], Math.max(a, h[1]), h[2], Math.min(b, h[3])]).filter((h) => h[3] - h[1] > 0.01);
  wallWith(s, [-w, 0, w, 0.95], upTo(0, 0.95), low, PROUD - 0.01); wallWith(s, [-w, 0.95, w, HIGH_AT], upTo(0.95, HIGH_AT), lime, PROUD - 0.01); wallWith(s, [-w, HIGH_AT, w, TOP], [], HIGH, PROUD - 0.01);
  s.box([-w, 0.93, 0], [w, 0.985, 0.025], p('tile-brown', [0.7, 0.6, 0.5]), { skip: 'z' }); s.box([-w, HIGH_AT - 0.1, 0], [w, HIGH_AT + 0.06, 0.07], HIGH, { bevel: 0.015, skip: 'z' });
  const torn = (d: Front['doors'][number]): boolean => looted && f.doors.length > 1 && d.n % 5 !== 2; s.at([0, 0, -PROUD + 0.012], 0, () => wallWith(s, [-w, 0, w, HIGH_AT], f.doors.filter(torn).map((d): Hole => [d.x - DOOR.wide / 2, 0, d.x + DOOR.wide / 2, DOOR.high]), BLACK, 0.01));
  for (const d of f.doors) {
    const [beside, above] = windows(d) as [ReturnType<typeof windows>[0], ReturnType<typeof windows>[0]];
    if (torn(d)) s.at([d.x, 0, 0], 0, () => gutted(s, d.n)); else if (!opened(d.n)) s.at([d.x, 0, 0], 0, () => doorway(s, { seed: d.n, open: false, lamp: false, wide: DOOR.wide, high: DOOR.high, thick: PROUD, clear: f.wide < 3.6, plan: { number: d.n, hood: d.n % 3 ? 'none' : 'slab', frame: d.n % 8 === 5 ? 'timber' : undefined, bar: d.n % 5 === 0 ? 'chain' : 'gate', ...(d.n === 31 ? { frame: 'steel', leaf: 'plate', mend: 'tin', step: 'stone', paint: [0.03, 0.035, 0.045], under: [0.05, 0.04, 0.035] } : {}) } as never }));
    for (const q of [beside, above]) window(s, { at: [q.x - q.wide / 2, q.y], wide: q.wide, tall: q.tall, lit: 0, room: d.n % 4, tint: [[1.5, 1.6, 1.4], [1.1, 1.6, 1.5], [1.9, 1.6, 1.2]][d.n % 3] as unknown as V3 });
    if (r(d.n + 20) < 0.4) s.at([above.x, above.y - 0.1, 0], 0, () => cage(s, { seed: d.n, wide: above.wide + 0.15, tall: above.tall + 0.15 }));
    else s.at([above.x, above.y + above.tall + 0.35, 0], 0, () => leanTo(s, { seed: d.n, wide: above.wide + 0.4, out: 0.45 }));
    // the meter, dead, and its cable up into the dark
    const x = d.x - d.side * (DOOR.wide / 2 + 0.26); if (Math.abs(x) < w - 0.15 && !opened(d.n)) { s.box([x - 0.11, 1.35, 0], [x + 0.11, 1.68, 0.1], IRON, { bevel: 0.012, skip: 'z' }); s.tube([[x, 1.68, 0.04], [x, HIGH_AT + 0.4, 0.04]], 0.014, IRON, 5); }
  }
  s.at([w - 0.12, 0, 0.02], 0, () => pipes(s, { from: 0, to: TOP, count: 2, radius: 0.045 })); if (r(9) < 0.5) creeper(s, dice(seed + 9), -w + 0.2, w - 0.4, HIGH_AT, 0.05, 1.1);
}
/** A flat picture on a wall out of corners in its own metres, round its middle */
export function patch(s: Shape, x: number, y: number, z: number, line: readonly (readonly [number, number])[], paint: Paint): void {
  line.forEach(([a, b], i) => { const [c, d] = line[(i + 1) % line.length]!; s.quad([x, y, z], [x + a, y + b, z], [x + c, y + d, z], [x + c, y + d, z], paint, { normal: [0, 0, 1], uv: [[x, y], [x + a, y + b], [x + c, y + d], [x + c, y + d]] }); });
}
/** What the yard was before the lights went out: somebody painted a tub, its suds and a shirt over the windows by which they washed. It peels, and the wall round it too */
export function mural(s: Shape): void {
  const f = FRONTS[(10 - 5) * 4 + 2]!, X = 0.05, Y = 2.86, RED = p('concrete-plain', [0.62, 0.17, 0.11], 0.25, 0.9), DARK = p('concrete-plain', [0.4, 0.1, 0.07], 0.25, 0.9), CREAM = p('concrete-plain', [1.15, 0.86, 0.5], 0.25, 0.8), BARE = p('concrete-stained', [0.62, 0.6, 0.55], 0.3, 0.8);
  const round = (r: number, n: number, seed: number, rough: number): [number, number][] => Array.from({ length: n }, (_, i): [number, number] => { const a = (i / n) * Math.PI * 2, q = r * (1 - rough * hash2(seed, i)); return [Math.cos(a) * q, Math.sin(a) * q]; });
  s.at(f.at, f.turn, () => {
    // (lime and paint gone, down to the plaster)
    [[-1.15, 3.1, 0.2], [-0.85, 2.45, 0.12], [-1.5, 3.6, 0.26], [0.95, 2.42, 0.17], [1.2, 3.25, 0.22], [0.8, 3.7, 0.13], [-0.35, 3.85, 0.18], [1.75, 3.75, 0.15], [-0.62, 3.42, 0.09], [0.45, 4.1, 0.2], [-1.9, 3.15, 0.12], [2, 3.05, 0.1]].forEach(([x, y, r], i) => patch(s, x!, y!, 0.004, round(r!, 14, i + 70, 0.32).map(([a, b]) => [a * (i % 2 ? 0.7 : 1), b * (i % 2 ? 1.3 : 0.9)]), BARE));
    // (and many small chips where hands and frames have knocked: round the doors, under the windows and along the tiles)
    const chip = (x: number, y: number, k: number): void => patch(s, x, y, 0.0036 + (k % 5) * 0.0002, round(0.04 + hash2(k, 31) ** 2 * 0.17, 13, k + 200, 0.32).map(([a, b]) => [a * (0.7 + hash2(k, 32) * 0.7), b * (0.7 + hash2(k, 33) * 0.7)]), k % 3 ? p('concrete-stained', [0.34, 0.35, 0.39], 0.3, 0.8) : p('concrete-stained', [0.6, 0.52, 0.4], 0.3, 0.8));
    f.doors.forEach((d, i) => { for (let k = 0; k < 9; k++) { const q = k % 2 ? 1 : -1; chip(d.x + q * (DOOR.wide / 2 + 0.3 + hash2(k, i + 40) * 0.16), 1.05 + hash2(k, i + 41) * 1.5, i * 40 + k); } const w = windows(d)[1]!; for (let k = 0; k < 6; k++) chip(w.x + (hash2(k, i + 50) - 0.5) * (w.wide + 0.3), w.y - 0.15 - hash2(k, i + 51) * 0.35, i * 40 + 10 + k); });
    patch(s, X, Y - 0.24, 0.007, [[-0.4, -0.2], [0.4, -0.2], [0.5, 0.2], [-0.5, 0.2]], RED); patch(s, X, Y - 0.02, 0.008, [[-0.55, -0.045], [0.55, -0.045], [0.57, 0.045], [-0.57, 0.045]], DARK); for (const y of [-0.3, -0.19]) patch(s, X, Y + y, 0.009, [[-0.44, -0.012], [0.44, -0.012], [0.45, 0.012], [-0.45, 0.012]], DARK);
    [[-0.36, 0.1, 0.13], [-0.13, 0.16, 0.17], [0.13, 0.13, 0.15], [0.36, 0.09, 0.11], [0, 0.34, 0.1], [-0.27, 0.36, 0.07], [0.2, 0.42, 0.055], [-0.5, 0.33, 0.045]].forEach(([x, y, r], i) => patch(s, X + x!, Y + y!, 0.0095 + i * 0.0004, round(r!, 14, i, 0.04), i % 3 === 1 ? { ...CREAM, tint: [0.95, 0.74, 0.46] } : CREAM));
    // the shirt flies off to the right, and two strokes after it
    const lean = -0.35, turn = ([a, b]: readonly [number, number]): [number, number] => [a * Math.cos(lean) - b * Math.sin(lean), a * Math.sin(lean) + b * Math.cos(lean)]; patch(s, X + 0.78, Y + 0.56, 0.008, ([[-0.13, -0.2], [0.13, -0.2], [0.13, 0.06], [0.23, 0.0], [0.28, 0.1], [0.12, 0.21], [0.05, 0.17], [-0.05, 0.17], [-0.12, 0.21], [-0.28, 0.1], [-0.23, 0.0], [-0.13, 0.06]] as const).map(turn), CREAM);
    for (const [r, a0, a1] of [[0.62, 0.25, 0.9], [0.5, -0.5, 0.05]] as const) for (let i = 0; i < 6; i++) { const at = (k: number, q: number): V3 => { const a = a0 + ((a1 - a0) * k) / 6; return [X + 0.3 + Math.cos(a) * q, Y + 0.1 + Math.sin(a) * q, 0.008]; }; s.quad(at(i, r - 0.014), at(i, r + 0.014), at(i + 1, r + 0.014), at(i + 1, r - 0.014), CREAM, { normal: [0, 0, 1] }); }
    // and where it has come off
    [[-0.3, -0.28, 0.09], [0.22, -0.12, 0.07], [0.42, -0.34, 0.06], [-0.08, 0.13, 0.045], [0.8, 0.5, 0.05], [-0.45, -0.02, 0.05]].forEach(([x, y, r], i) => patch(s, X + x!, Y + y!, 0.0135, round(r!, 7, i + 90, 0.6), i % 2 ? BARE : LIME[0]!));
  });
}
export function homes(s: Shape): void { FRONTS.forEach((f, i) => s.at(f.at, f.turn, () => front(s, f, i))); }
/** a hole where a door was: a bare room behind it, 1.7 m deep, splinters of the frame, and boards nailed across it by somebody who came too late */
function gutted(s: Shape, n: number): void {
  const w = DOOR.wide / 2, h = DOOR.high, z = -PROUD - 1.7, r = (k: number): number => hash2(n + 300, k), lime = LIME[n % LIME.length]!, wood = (k: number): Paint => p('wood-planks', [0.95 - (k % 3) * 0.14, 0.78 - (k % 3) * 0.12, 0.6 - (k % 3) * 0.1], 0.3, 0.6);
  s.quad([-w - 0.5, 0, z], [w + 0.5, 0, z], [w + 0.5, h + 0.3, z], [-w - 0.5, h + 0.3, z], lime); s.quad([-w - 0.5, 0, -PROUD], [-w - 0.5, 0, z], [-w - 0.5, h + 0.3, z], [-w - 0.5, h + 0.3, -PROUD], lime); s.quad([w + 0.5, 0, z], [w + 0.5, 0, -PROUD], [w + 0.5, h + 0.3, -PROUD], [w + 0.5, h + 0.3, z], lime);
  s.quad([-w - 0.5, 0.005, -PROUD], [w + 0.5, 0.005, -PROUD], [w + 0.5, 0.005, z], [-w - 0.5, 0.005, z], p('concrete-dark', [0.8, 0.8, 0.8], 0.4, 1), { normal: [0, 1, 0] }); s.quad([-w - 0.5, h + 0.3, z], [w + 0.5, h + 0.3, z], [w + 0.5, h + 0.3, -PROUD], [-w - 0.5, h + 0.3, -PROUD], BLACK, { normal: [0, -1, 0] });
  for (const q of [-1, 1]) { const top = 0.7 + r(q + 3) * 1.4; s.box([q * w - 0.05, 0, -0.12], [q * w + 0.05, top, 0.03], wood(1), { bevel: 0.006 }); s.quad([q * w - 0.05, top, 0.031], [q * w + 0.05, top, 0.031], [q * w + 0.02 * q, top + 0.24, 0.031], [q * w + 0.02 * q, top + 0.24, 0.031], wood(1)); }
  for (let i = 0; i < 4; i++) { const y = 0.42 + i * 0.47 + (r(i + 10) - 0.5) * 0.12, a = (r(i + 20) - 0.5) * 0.34, l = w + 0.16 + r(i + 30) * 0.12, dy = Math.sin(a) * l, dx = Math.cos(a) * l, hy = 0.075, o = 0.035 + i * 0.004; const c = (u: number, v: number, z1: number): V3 => [u * dx, y + u * dy + v * hy, z1]; s.quad(c(-1, -1, o), c(1, -1, o), c(1, 1, o), c(-1, 1, o), wood(i)); s.quad(c(-1, -1, 0), c(1, -1, 0), c(1, -1, o), c(-1, -1, o), wood(i), { normal: [0, -1, 0] }); s.quad(c(-1, 1, o), c(1, 1, o), c(1, 1, 0), c(-1, 1, 0), wood(i), { normal: [0, 1, 0] }); }
}
/** and the forty over them: their numbers run on */
export function upstairs(s: Shape): void { FRONTS.forEach((f, i) => s.at([f.at[0], f.at[1] + UPPER.up, f.at[2]], f.turn, () => front(s, { ...f, doors: f.doors.map((d) => ({ ...d, n: d.n + 40 })) }, i + 50, UPPER, true))); }
