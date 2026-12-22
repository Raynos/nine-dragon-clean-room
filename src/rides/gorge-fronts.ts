// The plan's own houses along the last 380 m of the cable line, with every room hung out, cage, balcony, towel, tin roof and sign that the
// city's drawing has there and that one can see from the car, the largest first (tools/join/fronts.py says how they're laid out). So the
// gorge shows the same houses as the plan and the city's page. Boxes for the towers' one draw (look/towers), and signs for the gorge's own.
import { touch, type Piece } from '../look/towers/clothe';
import list from './gorge-fronts.json';

export interface PlanSign { x: number; y: number; z: number; w: number; h: number; hue: number; yaw: number }
const SIGN = 9;
/** `most`: only so many, the largest as seen from the line */
export interface Plan { blocks: Piece[]; signs: PlanSign[] }
export function fronts(most = Infinity): Plan {
  // (the pieces that carry come first in the list, `solid` of them; all others are built on to them)
  const raw = Uint8Array.from(atob(list.boxes), (c) => c.charCodeAt(0)), v = new DataView(raw.buffer), blocks: Piece[] = [], signs: PlanSign[] = [];
  for (let i = 0, n = 0; i + 18 <= raw.length && n < most; i += 18, n++) {
    const at = (k: number): number => v.getInt16(i + k * 2, true) / 20, added = n >= list.solid, half = (k: number): number => Math.max(0.012, v.getUint16(i + k * 2, true) / 200), round = raw[i + 14] > 127, kind = raw[i + 14] & 127, c = v.getUint16(i + 16, true), hue = [(c >> 11) / 31, ((c >> 5) & 63) / 63, (c & 31) / 31] as const, yaw = v.getInt16(i + 12, true) / 10 * Math.PI / 180, b = { x: at(0), y: at(1), z: at(2), hx: half(3), hy: half(4), hz: half(5) };
    // (a sign: its thin side says which way it looks)
    if (kind === SIGN && b.hy > 0.6) signs.push({ x: b.x, y: b.y, z: b.z, w: Math.max(b.hx, b.hz) * 2, h: b.hy * 2, hue: hue.reduce((n, q) => n * 256 + Math.round(q * 255), 0), yaw: b.hx > b.hz ? yaw : yaw + Math.PI / 2 });
    // (a cloth is no block: what the plan measures as one, 3 m each way, is a market's canopy)
    else if (kind === 6 && Math.min(b.hx, b.hy, b.hz) > 0.5) blocks.push({ ...b, y: b.y + b.hy, hy: 0.05, yaw, kind: 6, hue: [hue[0] * 0.55, hue[1] * 0.55, hue[2] * 0.55], added: false }, { ...b, hx: 0.05, hz: 0.05, yaw, kind: 0, hue: [0.15, 0.14, 0.14], added: false });
    else blocks.push({ ...b, yaw, kind: (kind === SIGN ? 7 : kind) as Piece['kind'], hue, round, added });
  }
  // no tree stands alone against the sky: its crown goes, and the trunk that held it (hedges come instead, where there are lawns: cable-gorge.ts)
  const crowns = blocks.filter((b) => b.round && b.kind === 10), thin = (b: Piece): boolean => !!b.added && b.kind !== 10 && b.hy > 0.9 && Math.max(b.hx, b.hz) < 0.45, gone = new Set<Piece>(crowns), W = 8, near = new Map<number, Piece[]>();
  for (const b of blocks) if (thin(b)) { const id = Math.floor(b.x / W) * 4099 + Math.floor(b.z / W), l = near.get(id); if (l) l.push(b); else near.set(id, [b]); }
  for (const c of crowns) if (Math.max(c.hx, c.hz) > 0.8) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const b of near.get((Math.floor(c.x / W) + i) * 4099 + Math.floor(c.z / W) + k) ?? []) if (b.y + b.hy < c.y + c.hy && touch(b, c, 0.2)) gone.add(b);
  const lost = [...gone]; for (const b of blocks) if (b.added && Math.max(b.hx, b.hy, b.hz) < 0.3 && lost.some((t) => touch(b, t, 0.3))) gone.add(b);
  return { blocks: blocks.filter((b) => !gone.has(b)), signs };
}
