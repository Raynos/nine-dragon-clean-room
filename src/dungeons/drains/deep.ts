// The Drains behind and before the main drain (its measures: where.ts): the stair from the street, the cistern, the overflow with its niches, the chief's hall with his wheel, and the short way back.
import type { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { BACK, BASIN, BLOCK, BLOCKS, CISTERN, DEEP, DRY, EAST, FLOW, FLOWS, GATE, HALL, HALLS, HEAD, HIS, HIGH, IN, NICHE, NICHES, OUT, PILLARS, SHORT, SILL, STAIR, STEP, STEP_IN, TOP, WALL, WHEEL, Z, type Hall, type Lane, type Way } from './where';

const BRICK: Paint = { scan: 'paving-blocks', tint: [0.5, 0.34, 0.25], wet: 0.9, grime: 0.9 }, FLOOR: Paint = { scan: 'paving-granite', tint: [0.4, 0.4, 0.38], wet: 0.95, grime: 0.8 }, SLIME: Paint = { scan: 'plaster-mossy', tint: [0.27, 0.37, 0.15], wet: 0.95, grime: 0.45 }, BED: Paint = { ...P.stone, tint: [0.2, 0.22, 0.22], wet: 1 }, CAST: Paint = { scan: 'concrete-cast', tint: [0.62, 0.62, 0.56], wet: 0.7, grime: 1 };
const IRON: Paint = { ...P.iron, tint: [0.28, 0.23, 0.19] }, RUST: Paint = { scan: 'metal-flaking', tint: [0.9, 0.46, 0.3], wet: 0.7, grime: 0.6 }, GREEN: Paint = { scan: 'metal-flaking', tint: [0.3, 0.55, 0.42], wet: 0.7, grime: 0.6 }, STILL: Paint = { scan: 'plain', tint: [0.014, 0.02, 0.021], wet: 1, grime: 0 }, WARM = [1, 0.62, 0.3] as const, COLD = [0.55, 0.72, 1] as const, T = 0.5;
type Side = 'n' | 's' | 'e' | 'w';
/** a wall of a room, T thick and outside it, with doorways: `foot` the sill of each (0 left out) */
function wall(s: Set4, r: Hall, side: Side, ways: readonly (Way & { foot?: number })[] = []): void {
  const along = side === 'n' || side === 's', [lo, hi] = along ? [r.x0, r.x1] : [r.z0, r.z1], y0 = r.floor - T, box = (a: number, b: number, lowest: number, top: number): void => {
    if (b - a < 0.01 || top - lowest < 0.01) return; if (along) s.box(a, b, lowest, top, side === 'n' ? r.z1 : r.z0 - T, side === 'n' ? r.z1 + T : r.z0, BRICK); else s.box(side === 'e' ? r.x1 : r.x0 - T, side === 'e' ? r.x1 + T : r.x0, lowest, top, a, b, BRICK);
  };
  let at = lo - (along ? T : 0); const end = hi + (along ? T : 0); for (const w of [...ways].sort((p, q) => p.a - q.a)) { box(at, w.a, y0, r.ceil); box(w.a, w.b, y0, (w.foot ?? 0) - 0.02, ); box(w.a, w.b, (w.foot ?? 0) + w.high, r.ceil); at = w.b; } box(at, end, y0, r.ceil);
}
const roof = (s: Set4, r: Hall): void => s.box(r.x0 - T, r.x1 + T, r.ceil, r.ceil + T, r.z0 - T, r.z1 + T, BRICK);
/** a short way through the rock between two rooms: floor, both walls, roof */
function tube(s: Set4, x0: number, x1: number, z0: number, z1: number, high: number, open: Side[], y = 0): void {
  s.floor(x0, x1, y, z0, z1, FLOOR); s.box(x0 - 0.3, x1 + 0.3, y + high, y + high + 0.4, z0, z1, BRICK);
  if (!open.includes('w')) s.box(x0 - 0.3, x0, y - T, y + high, z0, z1, BRICK); if (!open.includes('e')) s.box(x1, x1 + 0.3, y - T, y + high, z0, z1, BRICK); if (!open.includes('s')) s.box(x0 - 0.3, x1 + 0.3, y - T, y + high, z0 - 0.3, z0, BRICK); if (!open.includes('n')) s.box(x0 - 0.3, x1 + 0.3, y - T, y + high, z1, z1 + 0.3, BRICK);
}
/** the cages of a lane's red lamps, on the walls; the glass itself is water.ts's */
export function cages(s: Set4, lane: Lane, x: number, way: 1 | -1 = 1, z = 0): void { for (const [a, b] of lane.reds) { const px = x + way * a, pz = z + way * b; s.shape.tube([[px, 3.02, pz], [px, 3.26, pz]], 0.05, IRON, 6, true); for (const k of [0, 1, 2]) { const c = Math.cos(k * 2.094) * 0.105, d = Math.sin(k * 2.094) * 0.105; s.shape.tube([[px + c, 2.88, pz + d], [px + c, 3.12, pz + d]], 0.008, IRON, 5); } } }
const wheel = (s: Set4, x: number, y: number, z: number, r: number): void => { s.shape.tube(Array.from({ length: 21 }, (_, i): [number, number, number] => [x + Math.cos(i / 10 * Math.PI) * r, y + Math.sin(i / 10 * Math.PI) * r, z]), 0.055, RUST, 8); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; s.shape.tube([[x - Math.cos(a) * r, y - Math.sin(a) * r, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z]], 0.035, RUST, 6); } };

/** The stair: 32 steps under the street, a roof that comes down with them, a handrail of pipe. Its head lies open in the street */
export function stair(s: Set4): void {
  const { n, rise, run, half: w } = STAIR, foot = Z.back, open = HEAD + 3.05, /* (on the steps' edges he stands 0.4 m over their middle: with less room he knocked his head and stuck) */ lid = TOP - 0.08; s.stair(-w, w, 0, foot, -1, n, rise, run, FLOOR);
  for (let i = 0; i < n; i += 4) {
    const z1 = foot - i * run, z0 = foot - (i + 4) * run, low = i * rise, inside = z1 > open + 0.01, high = Math.min(lid, (i + 4) * rise + 2.6);
    for (const e of [-1, 1]) s.box(e < 0 ? -w - 0.35 : w, e < 0 ? -w : w + 0.35, low - 0.6, inside ? high : TOP - 0.02, z0, z1, BRICK); if (inside) s.box(-w - 0.35, w + 0.35, high, /* (as thick as the next one lies higher, or the sky shows between the two) */ Math.min(TOP - 0.02, high + 4 * rise + 0.06), Math.max(z0, open), z1, BRICK);
  }
  s.box(-w - 0.35, w + 0.35, TOP - 1.2, TOP - 0.02, HEAD - 0.3, HEAD, BRICK);
  s.shape.tube([[w - 0.09, 0.95, foot], [w - 0.09, TOP + 0.9, HEAD]], 0.03, IRON, 6); for (let i = 1; i < n; i += 5) s.shape.tube([[w - 0.09, i * rise, foot - i * run], [w - 0.09, i * rise + 0.95, foot - i * run]], 0.02, IRON, 5);
  s.lamp([-w + 0.12, 4.6, foot - 3.6], WARM, 12, 8);
}
function cistern(s: Set4): void {
  const c = CISTERN, b = BASIN, { shape } = s; tube(s, OUT.a, OUT.b, Z.end + 0.5, c.z0 - T, OUT.high, ['n', 's']);
  for (const [x0, x1, z0, z1] of [[c.x0, c.x1, c.z0, b.z0], [c.x0, c.x1, b.z1, c.z1], [c.x0, b.x0, b.z0, b.z1], [b.x1, c.x1, b.z0, b.z1]] as const) s.floor(x0, x1, 0, z0, z1, FLOOR, 1.1);
  s.floor(b.x0, b.x1, DEEP, b.z0, b.z1, BED); const e = 0.55; for (const [x0, x1, z0, z1] of [[b.x0, b.x1, b.z0, b.z0 + e], [b.x0, b.x1, b.z1 - e, b.z1], [b.x0, b.x0 + e, b.z0 + e, b.z1 - e], [b.x1 - e, b.x1, b.z0 + e, b.z1 - e]] as const) s.floor(x0, x1, STEP, z0, z1, SLIME, 0.3);
  shape.quad([b.x0, DEEP + 0.16, b.z1], [b.x1, DEEP + 0.16, b.z1], [b.x1, DEEP + 0.16, b.z0], [b.x0, DEEP + 0.16, b.z0], STILL, { normal: [0, 1, 0] });
  wall(s, c, 's', [OUT]); wall(s, c, 'n'); wall(s, c, 'w'); wall(s, c, 'e', [EAST]); roof(s, c);
  for (const [x, z] of PILLARS) { s.box(x - 0.6, x + 0.6, DEEP, c.ceil, z - 0.6, z + 0.6, BRICK, { bevel: 0.05 }); shape.box([x - 0.68, DEEP, z - 0.68], [x + 0.68, 0.1, z + 0.68], SLIME, { bevel: 0.05 }); for (const [a, d] of [[1, 0], [0, 1]] as const) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) shape.box([x + k * a * (0.6 + i * 0.45) - 0.24, c.ceil - 1.7 + i * 0.42, z + k * d * (0.6 + i * 0.45) - 0.24], [x + k * a * (0.6 + i * 0.45) + 0.24, c.ceil, z + k * d * (0.6 + i * 0.45) + 0.24], BRICK); }
  for (const x of [-4.9, 14.9]) { shape.tube([[x, 5.3, c.z0], [x, 5.3, c.z1]], 0.24, RUST, 12); for (let z = c.z0 + 2; z < c.z1; z += 4) shape.tube([[x, 5.3, z], [x, c.ceil, z]], 0.03, IRON, 5); } shape.tube([[c.x0, 4.6, 63.8], [c.x1, 4.6, 63.8]], 0.16, GREEN, 10); shape.tube([[13.9, 0, 64.4], [13.9, 4.6, 64.4], [13.9, 4.6, 63.8]], 0.16, GREEN, 10);
  // two grates: the evening falls into the basin; a boat's worth of things that the water brought
  for (const [x, z] of [[5, 55], [-4.2, 47]] as const) { const y = c.ceil - 0.012, a = 0.8; shape.quad([x - a, y, z - a], [x + a, y, z - a], [x + a, y, z + a], [x - a, y, z + a], { scan: 'plain', tint: [0.5, 0.68, 1], glow: 0.55 }); for (let k = -5; k <= 5; k++) shape.box([x + k * 0.16 - 0.018, c.ceil - 0.09, z - a], [x + k * 0.16 + 0.018, c.ceil - 0.03, z + a], IRON); shape.lamp({ at: [x, c.ceil - 1, z], colour: COLD, power: 60, reach: 13, kind: 'lamp' }); }
  s.box(-5.6, -4.4, 0, 0.9, 62.4, 64.2, P.wood ?? CAST, { bevel: 0.02 }); s.box(-5.5, -4.7, 0.9, 1.5, 62.6, 63.5, P.wood ?? CAST, { bevel: 0.02 }); s.box(14.2, 15.4, 0, 0.8, 46, 47.4, P.wood ?? CAST, { bevel: 0.02 });
  for (const [x, z] of [[-5.6, 50], [-5.6, 58], [15.6, 50], [3.5, 64.6], [10, 45.4], [15.6, 62.4]] as const) s.lamp([x, 2.8, z], WARM, 17, 11);
}
function flow(s: Set4): void {
  const f = FLOW, { shape } = s; s.floor(CISTERN.x1, f.x0 - 0.55, 0, EAST.a, EAST.b, FLOOR, 1.1); s.floor(f.x0 - 0.55, f.x0, STEP, EAST.a, EAST.b, FLOOR, 0.8); s.box(CISTERN.x1 + T, f.x0, EAST.high, EAST.high + 0.4, EAST.a - 0.3, EAST.b + 0.3, BRICK); for (const [a, b] of [[EAST.a - 0.3, EAST.a], [EAST.b, EAST.b + 0.3]] as const) s.box(CISTERN.x1 + T, f.x0, DEEP - T, EAST.high, a, b, BRICK);
  s.floor(f.x0, f.x1, DEEP, SILL, f.z1, BED); s.floor(f.x0, f.x1, 0, f.z0, SILL, FLOOR, 0.22); s.floor(f.x0, f.x1, DEEP, f.z0, SILL, BED); s.floor(f.x0, f.x1, STEP, SILL, SILL + 0.55, FLOOR, 0.3);
  const holes = (side: 1 | -1): (Way & { foot: number })[] => [...NICHES.filter((n) => n.side === side).map((n) => ({ a: n.z0, b: n.z1, high: 2.4, foot: 0 })), ...(side < 0 ? [{ a: EAST.a, b: EAST.b, high: EAST.high, foot: STEP }] : [])];
  wall(s, f, 'w', holes(-1)); wall(s, f, 'e', holes(1)); wall(s, f, 'n'); roof(s, f);
  // the niches: a step up out of the bed, a lamp in each
  for (const { side, z0, z1 } of NICHES) { const a = side < 0 ? f.x0 - NICHE : f.x1, b = side < 0 ? f.x0 : f.x1 + NICHE, step = side < 0 ? [f.x0, f.x0 + 0.5] as const : [f.x1 - 0.5, f.x1] as const; s.floor(a, b, 0, z0, z1, FLOOR, 1.1); s.floor(step[0], step[1], STEP, z0, z1, SLIME, 0.3); s.box(side < 0 ? a - 0.3 : b, side < 0 ? a : b + 0.3, -T, 2.4, z0 - 0.3, z1 + 0.3, BRICK); for (const [p, q] of [[z0 - 0.3, z0], [z1, z1 + 0.3]] as const) s.box(a, b, -T, 2.4, p, q, BRICK); s.box(a - 0.3, b + 0.3, 2.4, 2.8, z0 - 0.3, z1 + 0.3, BRICK); s.lamp([side < 0 ? a + 0.14 : b - 0.14, 1.9, (z0 + z1) / 2], WARM, 15, 9); }
  for (let z = SILL + 1; z < f.z1; z += 3) { shape.box([f.x0, f.ceil - 0.35, z], [f.x1, f.ceil, z + 0.4], BRICK); } shape.tube([[f.x0 + 0.3, 3.05, f.z0], [f.x0 + 0.3, 3.05, f.z1]], 0.13, IRON, 10); for (const z of [f.z1 - 0.06, SILL + 0.06]) for (let x = f.x0 + 0.2; x < f.x1; x += 0.36) shape.tube([[x, DEEP, z], [x, z > 50 ? 1.3 : -0.05, z]], 0.03, IRON, 6);
  s.lamp([f.x1 - 0.14, 2.6, 36.9], WARM, 13, 8); cages(s, FLOWS, 21.7);
}
function hall(s: Set4): void {
  const h = HALL, { shape } = s, steps = (x0: number, x1: number, z0: number, z1: number, open: { n?: boolean; s?: boolean; e?: boolean; w?: boolean }): void => { for (const [k, y] of [[1.1, -0.34], [0.55, -0.07]] as const) s.floor(x0 - (open.w ? k : 0), x1 + (open.e ? k : 0), y, z0 - (open.s ? k : 0), z1 + (open.n ? k : 0), CAST, y - DEEP + 0.1); s.floor(x0, x1, DRY, z0, z1, CAST, DRY - DEEP + 0.1, { bevel: 0.03 }); };
  s.floor(h.x0, h.x1, DEEP, h.z0, h.z1, BED); wall(s, h, 'n', [{ ...IN, foot: DRY }]); wall(s, h, 's'); wall(s, h, 'e'); wall(s, h, 'w', [{ ...GATE, foot: 0 }]); roof(s, h);
  s.floor(IN.a, IN.b, DRY, h.z1, FLOW.z0, FLOOR, 0.8); s.box(FLOW.x0, IN.a, -T, IN.high + DRY, h.z1 + T, FLOW.z0, BRICK); s.box(IN.b, FLOW.x1, -T, IN.high + DRY, h.z1 + T, FLOW.z0, BRICK); s.box(FLOW.x0, FLOW.x1, IN.high + DRY, FLOW.ceil, h.z1 + T, FLOW.z0, BRICK);
  for (const [x, z] of BLOCKS) { steps(x - BLOCK, x + BLOCK, z - BLOCK, z + BLOCK, { n: true, s: true, e: true, w: true }); }
  steps(STEP_IN.x0, STEP_IN.x1, STEP_IN.z0, h.z1, { s: true, e: true, w: true }); steps(HIS.x0, HIS.x1, h.z0, HIS.z1, { n: true, e: true, w: true }); steps(h.x0, h.x0 + 1.4, GATE.a - 0.4, GATE.b + 0.4, { n: true, s: true, e: true });
  // the wheel, its shaft in the wall, and the two mains that feed the hall; pumps that stand still along both sides
  wheel(s, WHEEL.x, 1.75, WHEEL.z, 0.95); shape.tube([[WHEEL.x, 1.75, h.z0], [WHEEL.x, 1.75, WHEEL.z + 0.08]], 0.1, IRON, 8, true); for (const x of [18.6, 27.4]) { shape.tube([[x, DRY, h.z0 + 0.7], [x, 5.2, h.z0 + 0.7], [x, 5.2, h.z0]], 0.42, RUST, 14); for (const y of [1.2, 3.1]) shape.tube([[x, y - 0.09, h.z0 + 0.7], [x, y + 0.09, h.z0 + 0.7]], 0.54, IRON, 14, true); s.box(x - 0.42, x + 0.42, DRY, 3, h.z0, h.z0 + 1.1, RUST, { unseen: true }); }
  for (const [x, e] of [[h.x0 + 1, 1], [h.x1 - 1, -1]] as const) for (const z of [20, 25.6]) { s.box(x - 0.9, x + 0.9, DEEP, 0.1, z - 1.3, z + 1.3, CAST, { bevel: 0.04 }); s.box(x - 0.6, x + 0.6, 0.1, 1.5, z - 0.9, z + 0.9, GREEN, { bevel: 0.12 }); shape.tube([[x, 1.5, z], [x, 4.6, z], [x - e, 4.6, z]], 0.24, GREEN, 12); shape.tube([[x + e * 0.62, 0.8, z - 0.5], [x + e * 0.62, 0.8, z + 0.5]], 0.42, IRON, 14, true); }
  for (const x of [15.4, 23, 30.6]) for (let z = h.z0 + 3; z < h.z1; z += 5) shape.box([x - 0.2, h.ceil - 0.5, z - 2.5], [x + 0.2, h.ceil, z + 2.5], RUST); for (let z = h.z0 + 3; z < h.z1; z += 5) shape.box([h.x0, h.ceil - 0.8, z - 0.18], [h.x1, h.ceil - 0.3, z + 0.18], RUST);
  { const x = 23, z = 22.6, y = h.ceil - 0.012, a = 1.1; shape.quad([x - a, y, z - a], [x + a, y, z - a], [x + a, y, z + a], [x - a, y, z + a], { scan: 'plain', tint: [0.5, 0.68, 1], glow: 0.6 }); shape.lamp({ at: [x, h.ceil - 1, z], colour: COLD, power: 95, reach: 17, kind: 'lamp' }); for (let k = -6; k <= 6; k++) shape.box([x + k * 0.18 - 0.02, h.ceil - 0.1, z - a], [x + k * 0.18 + 0.02, h.ceil - 0.03, z + a], IRON); }
  for (const [x, z] of [[12.2, 16], [12.2, 30], [33.8, 16], [33.8, 30], [20.4, 10.3], [25.6, 10.3], [18, 33.8], [28, 33.8]] as const) s.lamp([x, 3, z], WARM, 20, 12);
  cages(s, HALLS, 23, -1, 22);
}
/** behind the gate: the crew's store with the chest, and the way along the hall and out by the stair's foot */
function back(s: Set4): void {
  const b = BACK; tube(s, b.x1, HALL.x0 - T, GATE.a, GATE.b, GATE.high, ['e', 'w']); tube(s, b.x0, b.x1, SHORT.a, 15.4, GATE.high + 0.2, ['e', 'w']);
  // (its walls, with the two ways in)
  const y0 = -T, y1 = GATE.high + 0.2; for (const [p, q] of [[SHORT.a, GATE.a], [GATE.b, 15.4]] as const) s.box(b.x1, b.x1 + 0.3, y0, y1, p, q, BRICK); s.box(b.x0 - 0.3, b.x0, y0, y1, SHORT.b, 15.4, BRICK); tube(s, WALL + T, b.x0, SHORT.a, SHORT.b, SHORT.high, ['e', 'w']);
  s.box(b.x0, b.x0 + 0.7, 0, 1.1, 4, 6, P.wood ?? CAST, { bevel: 0.02 }); s.box(b.x0, b.x0 + 0.6, 0, 1.8, 13.4, 14.1, P.wood ?? CAST, { bevel: 0.02 }); s.lamp([b.x1 - 0.14, 2.05, 13.9], WARM, 13, 8); s.lamp([b.x1 - 0.14, 2.05, 5], WARM, 11, 8); s.lamp([b.x0 + 0.14, 2.05, -1], WARM, 9, 7);
}
export function deeper(s: Set4): void { stair(s); cistern(s); flow(s); hall(s); back(s); }
/** the bars of the two gates that open when the chief is beaten: from, to and which way they stand */
export const GATES = [{ x: HALL.x0 - 0.25, a: GATE.a, b: GATE.b, high: GATE.high }, { x: WALL + 0.25, a: SHORT.a, b: SHORT.b, high: SHORT.high }] as const;
export const OVER = HIGH;
