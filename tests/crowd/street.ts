// One grey street to put a crowd in: 145 m of it, thirteen across and ten floors up, with open floors on both sides, walkways
// and bridges. Nobody's look: plain boxes, so that all there is to see and to pay for is the people. Data only.
import { Rng } from '../../src/core/rng';
import type { Shape } from '../../src/crowd/shapes';
import type { RGB } from '../../src/town/clothes';
import { dyeOf } from '../../src/town/clothes';
import type { Job } from '../../src/town/jobs';
import type { StreetVoiceId } from '../../src/town/lines';
import type { Resident, Spot, Walk } from '../../src/town/plan';

/** half its width, its length, how high a floor is and how many there are (m) */
export const HALF = 6.5, LONG = 145, FLOOR = 3.2, FLOORS = 10;
export interface Box { x: number; y: number; z: number; w: number; h: number; d: number }
const BRIDGES = [[14, 2], [33, 5], [47, 3], [68, 7], [84, 2], [101, 6], [118, 4], [134, 8]] as const, DEEP = 3, EVERY = 2.2;

export function boxes(): Box[] {
  const all: Box[] = [{ x: 0, y: -0.25, z: LONG / 2 - 10, w: HALF * 2 + 8, h: 0.5, d: LONG + 40 }];
  for (const s of [-1, 1]) {
    all.push({ x: s * (HALF + DEEP + 0.2), y: (FLOORS + 1) * FLOOR / 2, z: LONG / 2, w: 0.4, h: (FLOORS + 1) * FLOOR, d: LONG });
    for (let f = 1; f <= FLOORS + 1; f++) all.push({ x: s * (HALF + DEEP / 2 - (f % 4 === 1 ? 0.6 : 0)), y: f * FLOOR - 0.12, z: LONG / 2, w: DEEP + (f % 4 === 1 ? 1.2 : 0), h: 0.24, d: LONG });
    for (let z = 0; z <= LONG; z += EVERY) all.push({ x: s * (HALF + 0.15), y: (FLOORS + 1) * FLOOR / 2, z, w: 0.3, h: (FLOORS + 1) * FLOOR, d: 0.34 });
    // the shops' tables, and the benches between them
    for (const z of tables(s)) all.push({ x: s * 5.2, y: 0.45, z, w: 0.7, h: 0.9, d: 1.6 });
    for (const z of benches(s)) all.push({ x: s * 5.75, y: 0.22, z, w: 0.42, h: 0.44, d: 1.9 });
  }
  for (const [z, f] of BRIDGES) all.push({ x: 0, y: f * FLOOR - 0.12, z, w: HALF * 2, h: 0.24, d: 2.2 });
  return all;
}
const tables = (s: number): number[] => Array.from({ length: 10 }, (_, n) => 6 + n * 14 + (s > 0 ? 5 : 0)).filter((z) => z < LONG - 2);
const benches = (s: number): number[] => Array.from({ length: 10 }, (_, n) => 11 + n * 14 + (s > 0 ? 4 : 0)).filter((z) => z < LONG - 2);

/** everybody in the windows, on the walkways and the bridges */
export function shapes(most: number): Shape[] {
  const r = new Rng(77), all: Shape[] = [];
  const one = (x: number, y: number, z: number, facing: number, span: number, light = 0.8): void => { const d = dyeOf(r.int(1, 99999), 'shop'); all.push({ x, y, z, facing, span, pace: span ? r.range(0.9, 1.5) : 0, phase: r.next(), size: r.range(0.92, 1.05), coat: d.coat as RGB, legs: d.legs as RGB, light }); };
  for (const [z, f] of BRIDGES) for (let n = 0; n < 14; n++) one(-HALF, f * FLOOR, z + r.range(-0.85, 0.85), Math.PI / 2, HALF * 2);
  for (const s of [-1, 1]) for (let f = 1; f <= FLOORS; f += 4) for (let n = 0; n < 50; n++) one(s * (HALF - r.range(0.3, 0.8)), f * FLOOR, r.range(0, LONG - 30), 0, r.range(12, 30));
  const windows: [number, number, number][] = [];
  for (const s of [-1, 1]) for (let f = 1; f <= FLOORS; f++) for (let z = EVERY / 2; z < LONG; z += EVERY) windows.push([s, f, z]);
  for (let n = windows.length - 1; n > 0; n--) { const k = r.int(0, n); [windows[n], windows[k]] = [windows[k], windows[n]]; }
  // (a second one beside the first, where there are more people than windows)
  for (let n = 0; all.length < most; n++) { const [s, f, z] = windows[n % windows.length]; one(s * (HALF + r.range(0.5, 1.4)), f * FLOOR, z + r.range(-0.7, 0.7), s > 0 ? -Math.PI / 2 + r.range(-0.6, 0.6) : Math.PI / 2 + r.range(-0.6, 0.6), 0, r.range(0.25, 0.5)); }
  return all.slice(0, most);
}

const VOICES: readonly (StreetVoiceId | 'child')[] = ['shop', 'porter', 'granny', 'tiles', 'skewer', 'child', 'shop', 'porter', 'bun', 'granny', 'child', 'skewer'];
const line = (...p: [number, number][]): Walk => {
  const pts = new Float32Array(p.length * 4);
  let s = 0;
  p.forEach(([x, z], i) => { if (i) s += Math.hypot(x - p[i - 1][0], z - p[i - 1][1]); pts.set([x, 0, z, s], i * 4); });
  return { pts, length: s };
};
/** everybody in the street itself: up on one side of it and down on the other, three together talking, at a table, on a bench */
export function people(most: number): Resident[] {
  const r = new Rng(5), all: Resident[] = [];
  const add = (role: Resident['role'], v: StreetVoiceId | 'child', stops: Resident['stops'], walks: Walk[] = [], pace = 1.2, carries?: Job): void => {
    all.push({ id: `one ${all.length}`, role, voice: v === 'child' ? null : v, ...(v === 'child' && { kind: 'child' as const }), seed: 100 + all.length * 37, pace, stops, walks, ...(carries && { carries }) });
  };
  const spot = (x: number, z: number, face: number, kind: Spot['kind'] = 'stand', job?: Job): Spot => ({ x, y: 0, z, face, kind, dry: true, ...(job && { job }), ...(kind === 'sit' && { seat: 0.46 }) });
  const stay = (s: Spot): Resident['stops'] => [{ spot: s, secs: 1e6 }];
  for (const s of [-1, 1]) {
    for (const z of tables(s)) { const v = r.pick(['skewer', 'bun', 'tiles'] as const); add('vendor', v, stay(spot(s * 5.95, z, -s * Math.PI / 2, 'vendor', v === 'tiles' ? 'sell' : 'cook'))); add('watcher', r.pick(VOICES), stay(spot(s * 4.45, z + r.range(-0.5, 0.5), s * Math.PI / 2, 'customer'))); }
    for (const z of benches(s)) for (const k of [-0.5, 0.45]) if (r.chance(0.8)) add('sitter', r.pick(['granny', 'tiles', 'shop'] as const), stay(spot(s * 5.7, z + k, -s * Math.PI / 2, 'sit', 'sit')));
  }
  for (let n = 0; n < 20; n++) {
    const x = (n % 2 ? 1 : -1) * r.range(2.9, 3.4), z = 8 + n * 6.7 + r.range(-1, 1), a = r.range(0, 6);
    for (let k = 0; k < 3; k++) { const b = a + (k * Math.PI * 2) / 3; add('watcher', r.pick(VOICES), stay({ ...spot(x + Math.sin(b) * 0.62, z + Math.cos(b) * 0.62, b + Math.PI), see: { x, y: 1.5, z } })); }
  }
  while (all.length < most) {
    // up the left, over, and down the right
    const out = r.range(0.35, 2.3), home = r.range(0.35, 2.3), a = r.range(0, LONG - 32), b = Math.min(LONG - 1, a + r.range(22, 60)), v = r.pick(VOICES), old = v === 'granny', pace = old ? r.range(0.65, 0.85) : r.range(1, 1.45);
    const stops = [[-out, a, 0], [-out, b, 0], [home, b - 1, Math.PI], [home, a + 1, Math.PI]].map(([x, z, f]) => ({ spot: spot(x, z, f), secs: r.range(0.5, 5) }));
    add('stroller', v, stops, [line([-out, a], [-out, b]), line([-out, b], [home, b - 1]), line([home, b - 1], [home, a + 1]), line([home, a + 1], [-out, a])], pace, v === 'porter' && r.chance(0.4) ? 'carry' : undefined);
  }
  return all.slice(0, most);
}
