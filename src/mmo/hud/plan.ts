// The ground round him from above, for the round map and the big one: cut out of the solids he really walks on and bumps into, on the storey he
// is on, so it is right in every place without anybody drawing a map. North is up (-z). It is cut anew only when he has gone far enough, has
// changed storeys, or the ground may have moved.
import type { Vec } from '../../core/hook';
import { G_PLATFORM, G_WORLD, type Physics } from '../../core/physics';

type Solid = Parameters<Parameters<Physics['world']['collidersWithAabbIntersectingAabb']>[2]>[0];
/** seen from above: its outline (x, z, x, z ...) and how high it is. `flat`: its top can be stood on */
interface Shape { ring: number[]; low: number; high: number; flat: boolean }

/** the storey: what is stood on lies between so far under his feet and so far over them (m); a wall stands across his chest */
const UNDER = 1.7, OVER = 1.1, CHEST = 1.15;
/** what is still seen of the storeys below (m) */
const DEEP = 16;
export const INK = { below: '#241f1c', belowEdge: '#4a3d2c', floor: '#5a4c3c', floorEdge: '#c9a052', stair: '#7b684d', wall: '#110e10', wallEdge: '#8f733f' } as const;

/** the outline round some points, seen from above */
function hull(p: number[][]): number[] {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const out: number[][] = [], turn = (a: number[], b: number[], c: number[]): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (const side of [p, [...p].reverse()]) { const from = out.length; for (const q of side) { while (out.length >= from + 2 && turn(out[out.length - 2], out[out.length - 1], q) <= 1e-6) out.pop(); out.push(q); } out.pop(); }
  return out.flat();
}
const round = (q: { x: number; y: number; z: number; w: number }, x: number, y: number, z: number): [number, number, number] => {
  const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
  return [x + q.w * tx + q.y * tz - q.z * ty, y + q.w * ty + q.z * tx - q.x * tz, z + q.w * tz + q.x * ty - q.y * tx];
};
function boxed(c: Solid, h: { x: number; y: number; z: number }): Shape {
  const t = c.translation(), q = c.rotation(), pts: number[][] = []; let low = Infinity, high = -Infinity;
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const [x, y, z] = round(q, i * h.x, j * h.y, k * h.z); pts.push([t.x + x, t.z + z]); low = Math.min(low, t.y + y); high = Math.max(high, t.y + y); }
  const up = Math.max(...[[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(([x, y, z]) => Math.abs(round(q, x, y, z)[1])));
  return { ring: hull(pts), low, high, flat: up > 0.999 };
}
const bulge = (c: Solid, v: ArrayLike<number>): Shape => {
  const t = c.translation(), q = c.rotation(), pts: number[][] = []; let low = Infinity, high = -Infinity;
  for (let i = 0; i < v.length; i += 3) { const [x, y, z] = round(q, v[i], v[i + 1], v[i + 2]); pts.push([t.x + x, t.z + z]); low = Math.min(low, t.y + y); high = Math.max(high, t.y + y); }
  return { ring: hull(pts), low, high, flat: true };
};
/** the corners of a mesh, in the world, kept: taking them out of the solver is the dear part. It never moves */
const meshes = new WeakMap<object, Map<number, { v: Float32Array; i: Uint32Array }>>();

// Closing one triangle on a very long canvas path gets dearer with
// each triangle already in it. Join short runs before the stroke and
// fill so adjoining floors still share one outline, without seams.
class Outlines {
  private run = new Path2D();
  private full: Path2D | null = null;
  private count = 0;

  next(): Path2D {
    if (this.count === 32) {
      (this.full ??= new Path2D()).addPath(this.run);
      this.run = new Path2D();
      this.count = 0;
    }
    this.count++;
    return this.run;
  }

  finish(): Path2D {
    if (!this.full) return this.run;
    this.full.addPath(this.run);
    return this.full;
  }
}

export class Plan {
  readonly picture: HTMLCanvasElement = document.createElement('canvas'); readonly at: Vec = { x: Infinity, y: Infinity, z: Infinity };
  /** the floor he is on lies between these, as far as it is cut out (m) */ readonly box = { x0: 0, x1: 0, z0: 0, z1: 0 }; /** and that with the storeys under it: a street that runs down the hill, to its foot */ readonly all = { x0: 0, x1: 0, z0: 0, z1: 0 };
  private spans(x: number, z: number, b = this.box): void { const { at, half } = this; b.x0 = Math.min(b.x0, Math.max(at.x - half, x)); b.x1 = Math.max(b.x1, Math.min(at.x + half, x)); b.z0 = Math.min(b.z0, Math.max(at.z - half, z)); b.z1 = Math.max(b.z1, Math.min(at.z + half, z)); }
  /** ms the last cut took, for whoever measures */ cost = 0;
  private age = 0; private of: Physics | null = null;
  /** `half`: metres from the middle to the edge; `scale`: picture points to a metre */
  half = 0; scale = 0; /** the storeys below as light as a street that runs down needs it: for the big map */ light = false;
  /** heights over him where somebody or something is known to be: the floors there are drawn too, and the stairs up to them. For the big map */ over: readonly number[] = [];
  /** what may be a step up there: it is one if the next lies beside it, a hand higher or lower. (A beam over the street has no next one) */
  private steps: Shape[] = [];
  private flights(to: Outlines, wall: Outlines, chest: number, add: (to: Outlines, r: ArrayLike<number>) => void): void {
    const mid = this.steps.map(({ ring: r, high }) => { let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } return { x: 2 * x / r.length, z: 2 * z / r.length, high }; });
    this.steps.forEach((s, i) => { if (!mid.some((m) => { const dy = Math.abs(m.high - s.high); return dy > 0.05 && dy < 0.36 && Math.hypot(m.x - mid[i].x, m.z - mid[i].z) < 0.8; })) { /* (a block that is no step, and stands across his chest) */ if (s.low < chest && s.flat) add(wall, s.ring); return; } add(to, s.ring); for (let k = 0; k < s.ring.length; k += 2) this.spans(s.ring[k], s.ring[k + 1], this.all); }); this.steps = [];
  }
  private known(high: number): boolean { return this.over.some((y) => high > y - UNDER && high <= y + OVER); }
  constructor(half: number, scale: number) { this.fit(half, scale); }
  /** another size of the sheet: it is cut anew at the next look */
  fit(half: number, scale: number): void { this.half = half; this.scale = scale; this.picture.width = this.picture.height = Math.ceil(2 * half * scale); this.at.x = Infinity; }

  /** `slack`: how far he may go before it is cut anew (m); `moves`: the ground here may move */
  follow(phys: Physics, p: Vec, dt: number, slack: number, moves = false): void {
    this.age += dt; const far = Math.hypot(p.x - this.at.x, p.z - this.at.z) > slack, dy = Math.abs(p.y - this.at.y);
    if (this.of !== phys || far || (dy > 0.8 && this.age > 0.4) || this.age > (moves ? 1.5 : 6)) this.cut(phys, p);
  }
  cut(phys: Physics, p: Vec): void {
    const t0 = performance.now(), { half, scale, picture } = this, g = picture.getContext('2d')!; this.of = phys; this.age = 0; Object.assign(this.at, p); this.box.x0 = this.box.x1 = p.x; this.box.z0 = this.box.z1 = p.z; Object.assign(this.all, this.box);
    const found: Solid[] = [], roof = Math.max(3, ...this.over.map((y) => y - p.y + OVER)); phys.world.collidersWithAabbIntersectingAabb({ x: p.x, y: p.y + (roof - DEEP) / 2, z: p.z }, { x: half, y: (roof + DEEP) / 2, z: half }, (c) => { if ((c.collisionGroups() >>> 16) & (G_WORLD | G_PLATFORM) && c.isEnabled()) found.push(c); return true; });
    const below = new Outlines(), floor = new Outlines(), stair = new Outlines(), wall = new Outlines(), y = p.y, X = (x: number): number => (x - p.x + half) * scale, Z = (z: number): number => (z - p.z + half) * scale;
    const add = (out: Outlines, r: ArrayLike<number>): void => {
      const path = out.next();
      path.moveTo(X(r[0]), Z(r[1]));
      for (let i = 2; i < r.length; i += 2) path.lineTo(X(r[i]), Z(r[i + 1]));
      path.closePath();
    };
    for (const c of found) {
      const s = c.shape as { halfExtents?: { x: number; y: number; z: number }; vertices?: Float32Array; indices?: Uint32Array };
      if (s.halfExtents) { const b = boxed(c, s.halfExtents); if (b.ring.length >= 6) this.sort(b, y, { below, floor, stair, wall }, add); }
      else if (s.vertices && s.indices && c.shapeType() === 6) this.mesh(phys, c, y, { below, floor, stair }, add, wall, X, Z);
      else if (s.vertices) { const b = bulge(c, s.vertices); if (b.ring.length >= 6) this.sort(b, y, { below, floor, stair, wall }, add); }
    }
    this.flights(below, wall, y + CHEST, add); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, picture.width, picture.height); g.lineJoin = 'round';
    // (an edge is drawn first and then covered by all of its kind: what is left is the outline of the whole, with no seams between the boxes)
    const thick = Math.max(1, Math.min(2, scale / 6)), lay = (path: Path2D, fill: string, edge: string, wide: number): void => { g.strokeStyle = edge; g.lineWidth = wide * thick; g.stroke(path); g.fillStyle = fill; g.fill(path); g.strokeStyle = fill; g.lineWidth = 0.6; g.stroke(path); };
    lay(below.finish(), this.light ? '#3b332c' : INK.below, this.light ? '#7a6238' : INK.belowEdge, 1.6); lay(floor.finish(), INK.floor, INK.floorEdge, 3); g.fillStyle = INK.stair; g.fill(stair.finish()); lay(wall.finish(), INK.wall, INK.wallEdge, 2.4);
    this.cost = performance.now() - t0;
  }
  private sort(b: Shape, y: number, to: { below: Outlines; floor: Outlines; stair: Outlines; wall: Outlines }, add: (to: Outlines, r: ArrayLike<number>) => void): void {
    if (b.low < y + CHEST && b.high > y + CHEST + 0.25 && b.flat) { if (this.over.length && b.high <= Math.max(...this.over) + OVER) this.steps.push(b); else add(to.wall, b.ring); return; }
    if (!b.flat) { if (b.low < y + 2.5 && b.high > y - 2.5) add(to.stair, b.ring); else if (b.high <= y || b.high <= Math.max(y, ...this.over) + OVER) { add(to.below, b.ring); for (let i = 0; i < b.ring.length; i += 2) this.spans(b.ring[i], b.ring[i + 1], this.all); } return; }
    if (b.high > y + OVER && !this.known(b.high)) { if (b.high <= Math.max(y, ...this.over) + OVER) this.steps.push(b); return; }
    const here = b.high > y - UNDER && b.high <= y + OVER; add(here ? to.floor : to.below, b.ring); for (let i = 0; i < b.ring.length; i += 2) { this.spans(b.ring[i], b.ring[i + 1], this.all); if (here) this.spans(b.ring[i], b.ring[i + 1]); }
  }
  private mesh(phys: Physics, c: Solid, y: number, to: { below: Outlines; floor: Outlines; stair: Outlines }, add: (to: Outlines, r: ArrayLike<number>) => void, wall: Outlines, X: (x: number) => number, Z: (z: number) => number): void {
    let all = meshes.get(phys); if (!all) meshes.set(phys, (all = new Map())); let m = all.get(c.handle); if (!m) { const s = c.shape as unknown as { vertices: Float32Array; indices: Uint32Array }; all.set(c.handle, (m = { v: s.vertices, i: s.indices })); }
    const { v, i } = m, t = c.translation(), cut = y + CHEST - t.y, { half, at } = this;
    for (let k = 0; k < i.length; k += 3) {
      const a = 3 * i[k], b = 3 * i[k + 1], d = 3 * i[k + 2], ax = v[a] + t.x, az = v[a + 2] + t.z; if (Math.abs(ax - at.x) > half + 12 || Math.abs(az - at.z) > half + 12) continue;
      const ay = v[a + 1], by = v[b + 1], dy = v[d + 1], top = Math.max(ay, by, dy) + t.y, bx = v[b] + t.x, bz = v[b + 2] + t.z, dx = v[d] + t.x, dz = v[d + 2] + t.z;
      const ux = bx - ax, uy = by - ay, uz = bz - az, wx = dx - ax, wy = dy - ay, wz = dz - az, ny = uz * wx - ux * wz, nx = uy * wz - uz * wy, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz); if (!(l > 0)) continue;
      if (ny / l > 0.7) { if (top > y - DEEP && (top <= y + OVER || this.known(top) || (ny / l < 0.985 && top <= Math.max(y, ...this.over) + OVER))) { const here = top > y - UNDER && top <= y + OVER; add(here ? (ny / l < 0.985 ? to.stair : to.floor) : to.below, [ax, az, bx, bz, dx, dz]); this.spans(ax, az, this.all); if (here) this.spans(ax, az); } continue; }
      const cross: number[] = []; for (const [px, py, pz, qx, qy, qz] of [[ax, ay, az, bx, by, bz], [bx, by, bz, dx, dy, dz], [dx, dy, dz, ax, ay, az]]) if (py < cut !== qy < cut) { const f = (cut - py) / (qy - py); cross.push(px + (qx - px) * f, pz + (qz - pz) * f); }
      if (cross.length === 4) { const path = wall.next(); path.moveTo(X(cross[0]), Z(cross[1])); path.lineTo(X(cross[2]), Z(cross[3])); }
    }
  }
}
