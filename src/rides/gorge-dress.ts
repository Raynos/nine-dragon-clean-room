// What the near houses of the gorge need so that they aren't boxes: a band at every floor, balconies, pipes and air boxes on the sides one
// sees from the line, and something that carries whatever hangs. More boxes of the same kind, so the same draw (cable-gorge.ts).
import { Rng } from '../core/rng';
import { clothe, type Spot } from '../look/towers/clothe';
import type { Block } from './cable-gorge';

type P3 = readonly [number, number, number];
/** a storey, as the paint has it (gorge-paint.ts): its floors lie at whole times this, m */
const FLOOR = 3;
const GREY: P3 = [0.34, 0.33, 0.32], DARK: P3 = [0.17, 0.16, 0.16], PAINTED: readonly P3[] = [[0.2, 0.34, 0.29], [0.42, 0.13, 0.09], [0.44, 0.38, 0.28], [0.22, 0.3, 0.4], [0.36, 0.35, 0.33]];

/** `kit`: with what the tower kit hangs on them; 'bare': something else brings that (gorge-fronts.ts). `line`: the points the car goes past; `reach`: how far from them things are still dressed (m) */
export function dress(blocks: readonly Block[], line: readonly P3[], reach = 45, seed = 'dress', kit: boolean | 'bare' = false, spots?: Spot[]): Block[] {
  const rng = new Rng(seed), r = (a: number, b: number): number => a + (b - a) * rng.next(), out: Block[] = [];
  const local = (b: Block, x: number, z: number): [number, number] => { const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), dx = x - b.x, dz = z - b.z; return [dx * c + dz * s, dz * c - dx * s]; };
  const world = (b: Block, u: number, w: number): [number, number] => { const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0); return [b.x + u * c - w * s, b.z + u * s + w * c]; };
  const over = (v: number, h: number): number => Math.max(0, Math.abs(v) - h);
  const far = (b: Block): { d: number; at: P3 } => { let d = Infinity, at = line[0]; for (const p of line) { const [u, w] = local(b, p[0], p[2]), q = Math.hypot(over(u, b.hx), over(p[1] - b.y, b.hy), over(w, b.hz)); if (q < d) { d = q; at = p; } } return { d, at }; };
  const put = (b: Block, u: number, y: number, w: number, hx: number, hy: number, hz: number, hue: P3): void => { const [x, z] = world(b, u, w); out.push({ x, y, z, hx, hy, hz, yaw: b.yaw ?? 0, kind: 0, hue }); };
  for (const b of blocks) {
    if (b.kind === 2) continue;
    const { d, at } = far(b); if (d > reach) continue;
    const low = b.y - b.hy, top = b.y + b.hy;
    // does it hang? Then a corbel under it, and legs down to what stands below, unless it leans on a neighbour
    if (d < reach && b.hx > 0.8 && b.hz > 0.8) {
      let ground = -Infinity, leans = false;
      for (const o of blocks) { if (o === b || Math.abs(o.x - b.x) > 60 || Math.abs(o.z - b.z) > 60) continue; const [u, w] = local(o, b.x, b.z), under = Math.abs(u) < o.hx + 0.3 && Math.abs(w) < o.hz + 0.3, oTop = o.y + o.hy; if (o.y - o.hy < low - 0.5) { if (under) ground = Math.max(ground, Math.min(oTop, low)); else if (oTop > low + 1 && Math.abs(u) < o.hx + Math.max(b.hx, b.hz) + 0.4 && Math.abs(w) < o.hz + Math.max(b.hx, b.hz) + 0.4) leans = true; } }
      const gap = low - ground;
      if (gap > 0.6) {
        put(b, 0, low - 0.3, 0, b.hx * 0.86, 0.3, b.hz * 0.86, GREY); put(b, 0, low - 0.85, 0, b.hx * 0.62, 0.25, b.hz * 0.62, DARK);
        const [lu, lw] = local(b, at[0], at[2]), way = Math.hypot(over(lu, b.hx), over(lw, b.hz)) < 9 && at[1] < low;
        if (!leans && !way) { const long = Math.min(gap, 90); for (const e of [-1, 1]) for (const f of [-1, 1]) put(b, e * b.hx * 0.62, low - long / 2, f * b.hz * 0.62, 0.4, long / 2, 0.4, GREY); for (let y = low - 7; y > low - long + 2; y -= 7) for (const f of [-1, 1]) { put(b, 0, y, f * b.hz * 0.62, b.hx * 0.62, 0.18, 0.18, DARK); put(b, f * b.hx * 0.62, y, 0, 0.18, 0.18, b.hz * 0.62, DARK); } }
      }
    }
    if ((b.kind ?? 1) !== 1 || b.hy < 1.4) continue;
    const from = Math.max(low + 0.2, at[1] - 34), to = Math.min(top - 0.1, at[1] + 34), first = Math.ceil(from / FLOOR), last = Math.floor(to / FLOOR), paint = PAINTED[Math.floor(rng.next() * PAINTED.length)];
    for (let k = first; k <= last; k++) put(b, 0, k * FLOOR, 0, b.hx + 0.11, 0.13, b.hz + 0.11, GREY);
    put(b, 0, top + 0.1, 0, b.hx + 0.2, 0.22, b.hz + 0.2, GREY);
    if (to - from < 2 || kit) continue;
    const [u0, w0] = local(b, at[0], at[2]);
    for (const [e, onX] of [[1, true], [-1, true], [1, false], [-1, false]] as const) {
      const half = onX ? b.hz : b.hx, edge = onX ? b.hx : b.hz; if ((onX ? u0 : w0) * e < edge + 1 || half < 1.6) continue;
      // `a` along the side, `o` out from it
      const side = (a: number, y: number, o: number, ha: number, hy: number, ho: number, hue: P3): void => { const t = e * (edge + o); if (onX) put(b, t, y, a, ho, hy, ha, hue); else put(b, a, y, t, ha, hy, ho, hue); };
      for (let a = -half + r(0.8, 1.6); a < half - 0.9; a += r(2.2, 3.6)) {
        const what = rng.next();
        if (what < 0.38) for (let k = first; k < last; k++) { if (rng.next() < 0.28) continue; const y = k * FLOOR; side(a, y + 0.1, 0.55, 1.05, 0.08, 0.55, GREY); side(a, y + 0.62, 1.06, 1.05, 0.4, 0.04, rng.next() < 0.3 ? PAINTED[Math.floor(rng.next() * PAINTED.length)] : paint); for (const s of [-1, 1]) side(a + s * 1.02, y + 0.62, 0.55, 0.035, 0.4, 0.5, paint); if (rng.next() < 0.35) side(a, y + 2.25, 0.6, 1.1, 0.05, 0.62, paint); }
        else if (what < 0.62) { side(a, (from + to) / 2, 0.16, 0.08, (to - from) / 2, 0.08, DARK); if (rng.next() < 0.5) side(a + 0.26, (from + to) / 2, 0.14, 0.05, (to - from) / 2, 0.05, PAINTED[1]); }
        else for (let k = first; k < last; k++) if (rng.next() < 0.45) { side(a, k * FLOOR + 0.52, 0.32, 0.42, 0.28, 0.26, [0.5, 0.49, 0.45]); side(a, k * FLOOR + 0.2, 0.3, 0.36, 0.03, 0.28, DARK); }
      }
    }
  }
  // what hangs on them and stands on their roofs is the same for every tower of the game; the car, its hanger and its ropes stay free
  return kit === true ? out.concat(clothe(blocks, line, { near: reach, reach: 190, clear: 7, under: 8, over: 8, seed, spots }) as Block[]) : out;
}
