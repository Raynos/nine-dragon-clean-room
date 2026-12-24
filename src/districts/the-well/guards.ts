// Nobody is killed by a jump at a rail: over every rail with the deep behind it stands an unseen edge (core/physics.ts, `edge`), which holds him on foot and
// lets rope, umbrella, lens and shots through. The street's inner edge, the deck from the south, the terrace, and the crooked bridge.
import type { Solid } from '../../core/place';
import { STANDS as LOW_BRIDGE } from '../low-bridge/where';
import { hash2 } from '../../core/rng';
import { DECK } from './deck';
import type { Set4 } from './own';
import { P, type V3 } from '../../look/hall/paints';
import { BELOW } from './below';
import { CROOKED, RAD, RING, TERRACE, round } from './where';

/** m over the floor: as high as a jump off the rail's top can take him */
const HIGH = 6.5, RAIL = 1.1;
/** upright, `half` long to each side, the drop on the side `yaw` (degrees) looks to */
const edge = (x: number, z: number, yaw: number, half: number, low: number, top: number): Solid => ({ tone: 'wall', x, y: (low + top) / 2, z, hx: half, hy: (top - low) / 2, hz: 0.06, rot: { x: 0, y: Math.sin((yaw * RAD) / 2), z: 0, w: Math.cos((yaw * RAD) / 2) }, edge: 1 });
const off = (a: number, b: number): number => ((((a - b) % 360) + 540) % 360) - 180;
/** `open`: where the ring's rail has a gap, by angle and half its width (street.ts) */
export function guards(s: Set4, open: readonly (readonly [deg: number, half: number])[]): void {
  const n = 128, r = RING.edge + 0.1, T = TERRACE;
  for (let k = 0; k < n; k++) { const mid = ((k + 0.5) * 360) / n; if (open.some(([d, w]) => Math.abs(off(mid, d)) < w)) continue; const [x, z] = round(mid, r); s.solids.push(edge(x, z, mid + 180, 0.84, RAIL, Math.abs(off(mid, T.deg)) < 14 ? T.y - 0.2 : HIGH)); }
  for (const q of [-1, 1]) s.solids.push(edge(DECK.x + q * (DECK.half - 0.12), (DECK.from + DECK.to) / 2, q * 90, (DECK.to - DECK.from) / 2 + 0.1, RAIL, HIGH));
  // the terrace: its inner side, the gap for the loads too, and its two ends as far as they stand out over the edge
  const a = T.deg * RAD, at = (along: number, R: number): readonly [number, number] => [Math.sin(a) * R + Math.cos(a) * along, Math.cos(a) * R - Math.sin(a) * along], [ix, iz] = at(0, T.in + 0.05); s.solids.push(edge(ix, iz, T.deg + 180, T.half, T.y, T.y + HIGH));
  for (const q of [-1, 1]) { const [x, z] = at(q * (T.half - 0.05), (T.in + RING.edge) / 2); s.solids.push(edge(x, z, T.deg + q * 90, (RING.edge - T.in) / 2, T.y + RAIL, T.y + HIGH)); }
  // the landing of the stair that is barred: over the city's two rails, and over the bars themselves
  s.solids.push(edge(-30.3, 0.4, 90, 1.9, RAIL, HIGH), edge(-31.6, -1.33, 180, 1.4, RAIL, HIGH)); if (!LOW_BRIDGE) { const [x, z] = round(-86.2, 31.6); s.solids.push(edge(x, z, 3.8, 1.5, 2.2, HIGH)); }
  for (const { y, deg, half: wide, r: R } of BELOW) { const [x, z] = round(deg, R); s.solids.push(edge(x, z, deg + 180, wide, y + RAIL, y + HIGH)); }
  crooked(s);
}
/** Where the gangway to Mrs Yiu's platform (lift.ts) leaves the crooked bridge, a gate as wide as this stands in the rope: `shut: true` puts
 *  gate, bars and edge there at once. `at`: the gate's foot, `turn`: it looks to the bridge */
export const GANGWAY = { shut: false as boolean, half: 1.2, high: 2.3, at: [-6 + 0.806, 12 - 0.806] as const, turn: -45 } as const;
/** The city gives the crooked bridge no rail. Here porters tied one: posts of odd lengths, two ropes that sag between them, a rag here and there */
function crooked(s: Set4): void {
  const { shape } = s, wide = 1.14, pts = CROOKED, dirs = pts.slice(1).map(([x, z], i) => { const [a, b] = pts[i]!, l = Math.hypot(x - a, z - b); return [(x - a) / l, (z - b) / l] as const; });
  for (const side of [-1, 1]) {
    // its corners, where the two sides' lines meet; the far end stops at the wall of boards
    const line = pts.map(([x, z], i): readonly [number, number] => { const a = dirs[i - 1] ?? dirs[i]!, b = dirs[i] ?? a, n = [-(a[1] + b[1]), a[0] + b[0]] as const, k = (side * wide * 2) / (n[0] * n[0] + n[1] * n[1]); return [x + n[0] * k, z + n[1] * k]; });
    const runs = line.slice(1).flatMap((b, i) => {
      const a = line[i]!, [u, v] = dirs[i]!, g = (GANGWAY.at[0] - a[0]) * u + (GANGWAY.at[1] - a[1]) * v, aside = Math.abs((GANGWAY.at[0] - a[0]) * v - (GANGWAY.at[1] - a[1]) * u), at = (d: number): readonly [number, number] => [a[0] + u * d, a[1] + v * d];
      return aside < 0.2 && g > 2 && g < Math.hypot(b[0] - a[0], b[1] - a[1]) - 2 ? [{ a, b: at(g - GANGWAY.half - 0.05), i, last: true }, { a: at(g + GANGWAY.half + 0.05), b, i, last: false }] : [{ a, b, i, last: i + 2 === line.length }];
    });
    for (const { a: [ax, az], b: [bx, bz], i, last } of runs) {
      const long = Math.hypot(bx - ax, bz - az), n = Math.round(long / 1.9), yaw = Math.atan2(bx - ax, bz - az) / RAD, mx = (ax + bx) / 2, mz = (az + bz) / 2, p = (k: number, y: number): V3 => [ax + ((bx - ax) * k) / n, y, az + ((bz - az) * k) / n];
      for (let k = 0; k <= n; k++) { if (k === n && !last) continue; const [x, , z] = p(k, 0), h = 1.12 + hash2(k + i * 9, side + 4) * 0.22; shape.tube([[x, -0.4, z], [x, h, z]], 0.04, P.wood, 6); }
      for (let k = 0; k < n; k++) for (const y of [1.06, 0.55]) shape.tube([p(k, y), p(k + 0.3, y - 0.07), p(k + 0.7, y - 0.07), p(k + 1, y)], 0.016, { ...P.wood, tint: [0.75, 0.55, 0.32] }, 5);
      for (let k = 0; k < n; k++) if (hash2(k + i * 7, side + 9) < 0.16) shape.at(p(k + 0.5, 0.52), yaw + 90, () => { for (const [q, w] of [[-0.09, 0.05], [0, 0.07], [0.1, 0.045]] as const) shape.box([q - w / 2, 0.02 + hash2(k + q * 50, i) * 0.26, -0.008], [q + w / 2, 0.5, 0.008], { ...P.cloth, tint: hash2(k, 3) < 0.5 ? [0.45, 0.1, 0.06] : [0.12, 0.2, 0.24] }); });
      const a = (yaw * RAD) / 2; s.solids.push({ tone: 'wall', x: mx, y: 0.55, z: mz, hx: 0.05, hy: 0.55, hz: long / 2, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } } as Solid, edge(mx, mz, yaw - side * 90, long / 2 + 0.15, RAIL, HIGH));
    }
  }
  if (GANGWAY.shut) { const [x, z] = GANGWAY.at, a = (GANGWAY.turn * RAD) / 2; s.solids.push({ tone: 'wall', x, y: GANGWAY.high / 2, z, hx: GANGWAY.half, hy: GANGWAY.high / 2, hz: 0.07, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } } as Solid, edge(x, z, GANGWAY.turn + 180, GANGWAY.half + 0.1, GANGWAY.high, HIGH)); }
}
