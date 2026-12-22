// Rooms seen through doors: a portal walk in plan. How many rooms, and how many things, does the picture need from inside?
import { makeFloor, type Floor, type Gap } from './gen';
import { town } from './bench';
const q = (l: number[], p: number) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))];
type Door = { to: number; ax: number; line: number; a: number; b: number };
export function doorsOf(f: Floor): Door[][] { const out: Door[][] = f.rooms.map(() => []), at = (x: number, z: number) => (x < 0 || z < 0 || x >= f.nx || z >= f.nz ? -1 : f.grid[z * f.nx + x]); for (const g of f.gaps as Gap[]) { const m = Math.floor((g.a + g.b) / 2), [p, r] = g.ax ? [at(m, g.z - 1), at(m, g.z)] : [at(g.x - 1, m), at(g.x, m)]; if (p < 0 || r < 0) continue; const line = g.ax ? g.z : g.x; out[p].push({ to: r, ax: g.ax, line, a: g.a, b: g.b }); out[r].push({ to: p, ax: g.ax, line, a: g.a, b: g.b }); } return out; }
const turn = (a: number) => { while (a <= -Math.PI) a += 2 * Math.PI; while (a > Math.PI) a -= 2 * Math.PI; return a; };
/** rooms seen from a point, looking `yaw`, with half a field of view `half` */
export function visible(doors: Door[][], room: number, x: number, z: number, yaw: number, half: number, into = new Set<number>()): Set<number> {
  const go = (r: number, mid: number, h: number, from: number, deep: number) => { into.add(r); if (deep > 8) return; for (const d of doors[r]) { if (d.to === from) continue; const p = d.ax ? [d.a, d.line, d.b, d.line] : [d.line, d.a, d.line, d.b]; const u = turn(Math.atan2(p[1] - z, p[0] - x) - mid), v = turn(Math.atan2(p[3] - z, p[2] - x) - mid); let lo = Math.min(u, v), hi = Math.max(u, v); if (hi - lo > Math.PI) { if (h < 3) { lo = -h; hi = h; } } lo = Math.max(lo, -h); hi = Math.min(hi, h); if (hi - lo < .005) continue; go(d.to, turn(mid + (lo + hi) / 2), (hi - lo) / 2, r, deep + 1); } };
  go(room, yaw, half, -1, 0); return into;
}
export async function run() {
  const rooms: number[] = [], things: number[] = [], whole: number[] = [], us: number[] = [], fromHall: number[] = [];
  for (const b of town(150)) for (const s of [1, 4]) { const f = makeFloor(b, s), doors = doorsOf(f), per = f.rooms.map((r) => f.props.filter((p) => p.room === r.id).length); // walls are counted by floor
    const wall = f.pieces.map((p) => p); for (const r of f.rooms) { if (r.kind === 'shaft' || r.kind === 'niche') continue; for (let a = 0; a < 8; a++) { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, t = performance.now(), v = visible(doors, r.id, x, z, a * Math.PI / 4, .72); us.push((performance.now() - t) * 1000); rooms.push(v.size); if (r.kind === 'corridor') fromHall.push(v.size);
      let n = 0; for (const k of v) { const o = f.rooms[k]; n += per[k]; for (const p of wall) if (p.x + p.hx > o.x0 - .2 && p.x - p.hx < o.x1 + .2 && p.z + p.hz > o.z0 - .2 && p.z - p.hz < o.z1 + .2) n++; } things.push(n); whole.push(f.pieces.length + f.props.length); } } }
  return { views: rooms.length, roomsSeen: { p50: q(rooms, .5), p95: q(rooms, .95), max: Math.max(...rooms) }, fromCorridor: { p50: q(fromHall, .5), p95: q(fromHall, .95) }, thingsInThoseRooms: { p50: q(things, .5), p95: q(things, .95) }, thingsOnTheFloor: { p50: q(whole, .5), p95: q(whole, .95) }, usPerLook: { p50: +q(us, .5).toFixed(1), p95: +q(us, .95).toFixed(1) } };
}
