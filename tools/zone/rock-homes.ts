// Where people have broken windows and doors into the bare rock, reckoned from the rock's own mesh by the rules its shader draws them by (pages/city/look.ts; src/fronts/rock.ts, rockDie). Of all that the shader
// draws only those get a form near by that have room for one: nothing solid before them, and the rock flat enough behind their seat.
// Nothing of it is solid, and nothing of it is a way of the game's. rock-homes.mjs starts it.
import places from '../../pages/city/places.json';
import { BACK, HALF, PLACE, ROUND, rockDie, type Hole, type RockHome } from '../../src/fronts/rock';
import { builtCity, type Packed } from '../../src/page/city-file';
import { Ways } from '../../src/ways/bundle';

type V = [number, number, number];
interface Solid { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { x: number; y: number; z: number; w: number } | null }
interface Face { a: V; u: V; v: V; n: V }
/** m, a cell of the three grids */
const G = 4;
const key = (x: number, y: number, z: number): string => `${Math.floor(x / G)},${Math.floor(y / G)},${Math.floor(z / G)}`;
const dot = (p: V, q: V): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
/** things by the cells they lie in */
class Grid<T> {
  private readonly all = new Map<string, T[]>();
  put(lo: V, hi: V, it: T): void { for (let x = Math.floor(lo[0] / G); x <= hi[0] / G; x++) for (let y = Math.floor(lo[1] / G); y <= hi[1] / G; y++) for (let z = Math.floor(lo[2] / G); z <= hi[2] / G; z++) { const k = `${x},${y},${z}`, l = this.all.get(k); if (l) l.push(it); else this.all.set(k, [it]); } }
  at(x: number, y: number, z: number): readonly T[] { return this.all.get(key(x, y, z)) ?? []; }
  /** those of the cells round a point, `up` and `down` of them higher and lower */
  round([x, y, z]: V, down = 1, up = 1): T[] { const out: T[] = []; for (let i = -1; i <= 1; i++) for (let j = -down; j <= up; j++) for (let k = -1; k <= 1; k++) out.push(...this.at(x + i * G, y + j * G, z + k * G)); return out; }
}
export interface Said { found: number; kept: number; no: Record<string, number>; doors: number }

export function rockHomes(file: Packed, ways: ArrayBuffer): { homes: RockHome[]; said: Said } {
  const city = builtCity(file, places as unknown as Parameters<typeof builtCity>[1]), solids = new Grid<Solid>(), rock = new Grid<Face>(), floors = new Grid<V>(), found: { p: V; n: V; own: number; is: Hole }[] = [];
  for (const b of city.geo.solids as readonly Solid[]) { const e = Math.hypot(b.hx, b.hy, b.hz); if (e < 60) solids.put([b.x - e, b.y - e, b.z - e], [b.x + e, b.y + e, b.z + e], b); }
  const filled = ([X, Y, Z]: V): boolean => solids.at(X, Y, Z).some((s) => {
    const x = X - s.x, y = Y - s.y, z = Z - s.z, q = s.rot ?? { x: 0, y: 0, z: 0, w: 1 }, tx = 2 * (y * q.z - z * q.y), ty = 2 * (z * q.x - x * q.z), tz = 2 * (x * q.y - y * q.x);
    return Math.abs(x + q.w * tx + ty * q.z - tz * q.y) < s.hx && Math.abs(y + q.w * ty + tz * q.x - tx * q.z) < s.hy && Math.abs(z + q.w * tz + tx * q.y - ty * q.x) < s.hz;
  });
  city.land.mesh((t) => {
    const [a, b, c] = t as unknown as [V, V, V], u = b.map((v, i) => v - a[i]!) as V, v = c.map((q, i) => q - a[i]!) as V, n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], A = Math.hypot(...n); if (A < 1e-7) return;
    for (const i of [0, 1, 2] as const) n[i] /= A;
    const lo = [0, 1, 2].map((i) => Math.min(a[i]!, b[i]!, c[i]!)) as V, hi = [0, 1, 2].map((i) => Math.max(a[i]!, b[i]!, c[i]!)) as V; rock.put(lo, hi, { a, u, v, n }); if (Math.abs(n[1]) >= .45) return;
    // (`s`: the axis along which the shader counts its places on this face; `o`: the other one)
    const s = Math.abs(n[0]) > Math.abs(n[2]) ? 2 : 0, o = s ? 0 : 2, D = u[s] * v[1] - v[s] * u[1]; if (Math.abs(D) < 1e-9) return;
    for (let cx = Math.floor(lo[s] / PLACE.wide); cx <= hi[s] / PLACE.wide; cx++) for (let cy = Math.floor(lo[1] / PLACE.high); cy <= hi[1] / PLACE.high; cy++) {
      const q = rockDie(cx, cy); if (!q) continue; const al = cx * PLACE.wide + q.x - a[s], up = cy * PLACE.high + q.y - a[1], i = (al * v[1] - v[s] * up) / D, k = (u[s] * up - al * u[1]) / D; if (i < 0 || k < 0 || i + k >= 1) continue;
      const p: V = [0, 0, 0]; p[s] = al + a[s]; p[1] = up + a[1]; p[o] = a[o] + u[o] * i + v[o] * k; found.push({ p, n, own: q.own, is: q.is });
    }
  });
  /** how far before (+) or behind (-) an upright plane the rock lies at `P`; null: there is none within 1.2 m */
  const off = (P: V, d: V): number | null => {
    let best: number | null = null; const seen = new Set<Face>();
    for (let s = -1; s <= 1; s += .5) for (const q of rock.at(P[0] + d[0] * s, P[1], P[2] + d[2] * s)) {
      if (seen.has(q)) continue; seen.add(q); const { a, u, v, n } = q, k = n[0] * d[0] + n[2] * d[2]; if (Math.abs(k) < 1e-4) continue; const t = ((a[0] - P[0]) * n[0] + (a[1] - P[1]) * n[1] + (a[2] - P[2]) * n[2]) / k; if (Math.abs(t) > 1.2) continue;
      const w: V = [P[0] + d[0] * t - a[0], P[1] - a[1], P[2] + d[2] * t - a[2]], uu = dot(u, u), vv = dot(v, v), uv = dot(u, v), wu = dot(w, u), wv = dot(w, v), D = uu * vv - uv * uv, i = (wu * vv - wv * uv) / D, m = (wv * uu - wu * uv) / D;
      if (i < -1e-3 || m < -1e-3 || i + m > 1.001) continue; if (best === null || t > best) best = t;
    }
    return best;
  };
  const W = new Ways(ways);
  for (const id of W.ids) {
    const T = W.tile(id)!, S = Math.round(Math.sqrt(T.first.length - 1)), [i, j, k] = id.split(',').map(Number) as V, step = 64 / S;
    for (let c = 0; c < S * S; c++) for (let f = T.first[c]!; f < T.first[c + 1]!; f++) { const q: V = [i * 64 - 256 + ((c % S) + .5) * step, j * 64 + T.cm[f]! / 100, k * 64 - 256 + (Math.floor(c / S) + .5) * step]; floors.put(q, q, q); }
  }

  const no: Record<string, number> = {}, not = (why: string): void => { no[why] = (no[why] ?? 0) + 1; }, homes: RockHome[] = [];
  for (const { p, n, own, is } of found) {
    const high = HALF[is][1] * 2, l = Math.hypot(n[0], n[2]), d: V = [n[0] / l, 0, n[2] / l], r: V = [d[2], 0, -d[0]], wide = HALF[is][0] * 2 / Math.max(Math.abs(d[0]), Math.abs(d[2])), at = (x: number, y: number, z: number): V => [p[0] + r[0] * x + d[0] * z, p[1] + y, p[2] + r[2] * x + d[2] * z];
    const corners = [[0, 0], [-.45, -.45], [.45, -.45], [-.45, .45], [.45, .45]] as const; if (corners.some(([x, y]) => [.12, .3].some((z) => filled(at(x * wide, y * high, z))))) { not('something stands before it'); continue; }
    const inner = ([[0, 0], [-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5], [0, .5], [0, -.5]] as const).map(([x, y]) => off(at(x * wide, y * high, 0), d)), ring = (side: number, up: number): (number | null)[] => [-1, 1].flatMap((x) => [-1, 0, 1].map((y) => off(at(x * (wide / 2 + side), y * (high / 2 + up), 0), d))), outer = ring(ROUND, ROUND);
    if ([...inner, ...outer].some((v) => v === null)) { not('it reaches over an edge'); continue; } const most = Math.max(...inner as number[]), least = Math.min(...inner as number[], ...outer as number[]);
    if (most > .055) { not('the rock would come through the pane'); continue; } if (Math.max(...outer as number[]) > .17) { not('the rock would cover its seat'); continue; } if (least < .02 - BACK) { not('its seat would stand off the rock'); continue; }
    const tight = ring(.55, .4).some((v) => v === null || v < -.19 || v > .22); let way = false, air = true;
    for (const q of floors.round(p, 2)) { const w: V = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], o = dot(w, d), s = Math.abs(dot(w, r)); if (o < -.4 || o > 1.6 || s > 1.6) continue; if (w[1] > -2.6 && w[1] < 1) way = true; if (w[1] > -4.5 && w[1] < 1.2) air = false; }
    if (air && [-.9, 0, .9].some((x) => [-1.2, -.6, 0, .7].some((y) => [.4, .8].some((z) => filled(at(x, y, z)))))) air = false;
    homes.push({ at: p, turn: Math.atan2(d[0], d[2]) * 180 / Math.PI, own, is, wide, way, air, tight });
  }

  return { homes, said: { found: found.length, kept: homes.length, no, doors: homes.filter((h) => h.is === 'door').length } };
}
