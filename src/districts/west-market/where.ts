// West Market's cliff street in the city's own metres: the 8 m wide ledge road at 250.1 m along the west wall, rock on its west side,
// the gorge on its east side. A place is `s` metres north of the bridge from the start square and `q` metres out from the road's
// middle, east plus, west minus.
type V3 = [number, number, number];

/** the paving of the road, on the floor the city has there (it lay 5 cm over it, and his soles were gone), and the rock shelf between it and the cliff, one kerb lower */
export const ROAD = 250.1, SHELF = 250;
/** half the road's width */
export const HALF = 4;
/** the middle of the road, from south to north: the middles of the city's own floor pieces */
const LINE: readonly (readonly [x: number, z: number])[] = [[-226.6, 250.4], [-226.3, 245.7], [-225.8, 237.5], [-225.4, 229.2], [-225.1, 220.9], [-224.7, 212.6], [-224.3, 204.4], [-223.9, 196.1], [-223.3, 187.8], [-222.6, 179.5], [-221.7, 171.2], [-220.7, 162.8], [-219.6, 154.3], [-218.4, 146.7], [-216.9, 137.9], [-214.9, 128.6], [-212.9, 120], [-210.6, 111.1], [-208.2, 101.9], [-205.8, 92.4], [-203.4, 82.8], [-200.9, 72.8], [-198.3, 62.7], [-195.9, 52.9], [-193.2, 43.5], [-190.1, 34.4], [-186.7, 25.6]];
const RUN = LINE.reduce<number[]>((all, p, i) => [...all, i ? all[i - 1]! + Math.hypot(p[0] - LINE[i - 1]![0], p[1] - LINE[i - 1]![1]) : 0], []);
/** where the bridge from the square meets it: s is 0 here */
const LANDS = RUN[LINE.findIndex(([, z]) => z === 137.9)]!;

/** the road at `s`: its middle, and the way north along it */
export function road(s: number): { x: number; z: number; ax: number; az: number } {
  const d = Math.min(RUN.at(-1)! - .01, Math.max(0, s + LANDS)), i = RUN.findIndex((r) => r > d) - 1, a = LINE[i]!, b = LINE[i + 1]!, t = (d - RUN[i]!) / (RUN[i + 1]! - RUN[i]!);
  // (it bends at the pieces' middles: the way is mixed from both sides of a bend, so that what stands along it turns slowly)
  const way = (k: number): [number, number] => { const p = LINE[Math.max(0, k)]!, q = LINE[Math.min(LINE.length - 1, k + 1)]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  const own = way(i), other = way(t < .5 ? i - 1 : i + 1), k = Math.abs(t - .5), v = i && i < LINE.length - 2 ? [own[0] * (1 - k) + other[0] * k, own[1] * (1 - k) + other[1] * k] : own, l = Math.hypot(v[0]!, v[1]!);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, ax: v[0]! / l, az: v[1]! / l };
}
/** A place on it: `up` over the road's paving, or over the shelf where it lies west of the kerb */
export function spot(s: number, q: number, up = 0): V3 { const r = road(s); return [r.x - r.az * q, (q < -HALF ? SHELF : ROAD) + up, r.z + r.ax * q]; }
/** degrees by which a thing is turned that looks east, over the gorge; those at the railing look west: + 180 */
export const east = (s: number): number => { const r = road(s); return Math.atan2(-r.az, r.ax) * 180 / Math.PI; };
/** s of a place with this z on the road's middle, for what the city gives in x and z */
export function sOf(z: number): number { let a = -112, b = 118; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (road(m).z > z) a = m; else b = m; } return (a + b) / 2; }
/** how far out a point of the city lies */
export function outOf(x: number, z: number): { s: number; q: number } { let s = sOf(z); for (let i = 0; i < 4; i++) { const r = road(s); s += (x - r.x) * r.ax + (z - r.z) * r.az; } const r = road(s); return { s, q: -(x - r.x) * r.az + (z - r.z) * r.ax }; }
/** the hoist tower stands where the bridge points */
export const HOIST = { s: 3.6, q: -10.3 } as const;
/** the radio mender's room on the tea lodging's roof: the middle of its floor, metres over the shelf */
/** Shut: door, window and hatch are boarded up, nobody is at home and nothing lies there. False opens it, once somebody has been through it by keys */
export const SHUT: boolean = false;
export const MENDER = { s: 76.85, q: -13.75, up: 9.6 } as const;
/** a place in that room: `x` metres north of its middle, `z` out to the gorge */
export function inRoom(x: number, z: number, up = 0): V3 { const t = east(MENDER.s) * Math.PI / 180, [cx, , cz] = spot(MENDER.s, MENDER.q); return [cx + Math.cos(t) * x + Math.sin(t) * z, SHELF + MENDER.up + up, cz - Math.sin(t) * x + Math.cos(t) * z]; }
/** the end of the bridge: its middle in the city, and the way he comes from the square */
export const GATE = { at: [-211.2, ROAD - .13, 138.95] as V3, turn: 77.4 } as const;
