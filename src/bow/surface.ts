// The near renderer can omit puddle shaders on a phone. Give the charge
// its own shallow, lit pools on the same street. Each outlined triangle and
// the contact query use the very same samples, including shelter and gaps.
import * as T from 'three/webgpu';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { clamp, lerp, smooth } from '../core/rng';
import { DRY, groundWater, TOP } from '../look/near/wet';
import { hostile } from './current';

const STEP = .5, N = 10, SIZE = N * STEP;
interface Point extends Vec { level: number }
const cross = (a: Point, b: Point): Point => {
  const t = a.level / (a.level - b.level);
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), level: 0 };
};

/** Broad hollows with narrow, broken edges. Test in street metres, so a
 * turn of the camera or a change of opponent never moves the water. */
const depth = (x: number, z: number, much: number) => much - .48 +
  .24 * Math.sin(x * .84 + z * .37) + .22 * Math.sin(z * .92 - x * .18) +
  .063 * Math.sin(x * 3.7 + Math.cos(z * 4)) + .034 * Math.sin(z * 5.9 + .4 * x);

export class Pool {
  readonly geo: T.BufferGeometry | null;
  private readonly points: (Point | null)[] = [];
  constructor(f: Fight, readonly x: number, readonly y: number, readonly z: number, much: number) {
    const positions: number[] = [], colours: number[] = [], normals: number[] = [];
    const vertex = (p: Point) => {
      positions.push(p.x, p.y + .009, p.z);
      // Lamp streaks on a low ripple. Only the up-facing surface is drawn.
      const ripple = Math.sin(p.z * 7.7 + p.x * .51);
      normals.push(.075 * Math.cos(p.z * 6.8 + p.x), .996, .044 * ripple);
      const edge = 1 - smooth(0, .11, p.level), v = .067 + edge * .088 + .021 * ripple;
      colours.push(v * .43, v * 1.32, v * 1.68);
    };
    const surface = (a: Point | null, b: Point | null, c: Point | null) => {
      if (!a || !b || !c || Math.max(a.level, b.level, c.level) <= 0) return;
      const all = [a, b, c], polygon: Point[] = [];
      for (let i = 0; i < 3; i++) {
        const u = all[i], v = all[(i + 1) % 3];
        if (u.level > 0) polygon.push(u);
        if ((u.level > 0) !== (v.level > 0)) polygon.push(cross(u, v));
      }
      for (let i = 2; i < polygon.length; i++) { vertex(polygon[0]); vertex(polygon[i - 1]); vertex(polygon[i]); }
    };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const px = x + i * STEP, pz = z + j * STEP;
      const hit = f.phys.cast(px, y + .3, pz, 0, -1, 0, .6);
      const floor = hit && hit.ny > .995 ? y + .3 - hit.t : null;
      const open = floor !== null && !f.phys.cast(px, floor + .045, pz, 0, 1, 0, 3.5);
      this.points.push(open ? { x: px, y: floor, z: pz, level: depth(px, pz, much) } : null);
      if (i && j) {
        const p = this.points, n = p.length - 1;
        surface(p[n - N - 2], p[n - 1], p[n - N - 1]);
        surface(p[n], p[n - N - 1], p[n - 1]);
      }
    }
    this.geo = positions.length ? new T.BufferGeometry() : null;
    this.geo?.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    this.geo?.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    this.geo?.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  }
  wet(p: Vec): boolean {
    if (!this.geo || Math.abs(p.y - this.y) > .42) return false;
    // A sub-micron roundoff at a shared edge can put the same point at
    // index N on one side and -1 on the other. Include both visible edges.
    const x = (p.x - this.x) / STEP, z = (p.z - this.z) / STEP;
    if (x < -1e-7 || z < -1e-7 || x > N + 1e-7 || z > N + 1e-7) return false;
    const i = clamp(Math.floor(x), 0, N - 1), j = clamp(Math.floor(z), 0, N - 1);
    const index = j * (N + 1) + i, u = x - i, v = z - j, upper = u + v > 1;
    const a = this.points[index + (upper ? N + 2 : 0)], b = this.points[index + 1], c = this.points[index + N + 1];
    if (!a || !b || !c) return false;
    const dx = upper ? 1 - v : u, dz = upper ? 1 - u : v;
    return Math.abs(a.y + dx * (b.y - a.y) + dz * (c.y - a.y) - p.y) < .115 &&
      a.level + dx * (b.level - a.level) + dz * (c.level - a.level) > 0;
  }
}

interface Paving { pool: Pool; mesh: T.Mesh | null }
export class Puddles {
  readonly group = new T.Group();
  private readonly all = new Map<string, Paving>();
  private readonly water = new T.MeshStandardNodeMaterial({
    vertexColors: true, metalness: .26, roughness: .17, transparent: true, opacity: .7, depthWrite: false,
  });
  constructor(private readonly f: Fight) { this.group.name = 'Standing water'; }
  wet = (p: Vec): boolean => {
    if (!groundWater.outside.value) return false;
    for (const { pool } of this.all.values()) if (pool.wet(p)) return true;
    return false;
  };
  draw(active: boolean): void {
    const { f } = this, want = new Set<string>();
    let made = 0;
    if (active && groundWater.outside.value) for (const foe of f.foes) {
      if (!hostile(foe) || !foe.grounded) continue;
      const p = foe.pos;
      if (Math.hypot(p.x - f.hero.pos.x, p.y - f.hero.pos.y, p.z - f.hero.pos.z) > 42) continue;
      const y = Math.round(p.y * 2) / 2;
      const much = Math.round(6 * Math.max(groundWater.rain.value, groundWater.ever.value * (1 - smooth(TOP, DRY, y)))) / 6;
      if (!much) continue;
      const centreX = Math.floor(p.x / SIZE), centreZ = Math.floor(p.z / SIZE);
      for (const a of [0, -1, 1]) for (const b of [0, -1, 1]) {
        const x = (centreX + a) * SIZE, z = (centreZ + b) * SIZE;
        if (Math.abs(p.x - x - SIZE / 2) > SIZE || Math.abs(p.z - z - SIZE / 2) > SIZE) continue;
        const key = [x, y, z, much].join('/');
        want.add(key);
        if (this.all.has(key) || made >= 2) continue;
        const pool = new Pool(f, x, y, z, much), mesh = pool.geo ? new T.Mesh(pool.geo, this.water) : null;
        if (mesh) { mesh.receiveShadow = true; this.group.add(mesh); }
        this.all.set(key, { pool, mesh }); made++;
      }
    }
    for (const [key, { pool, mesh }] of this.all) if (!want.has(key)) {
      mesh?.removeFromParent(); pool.geo?.dispose(); this.all.delete(key);
    }
  }
  stop(): void { this.draw(false); this.water.dispose(); this.group.removeFromParent(); }
}
