// The static roof atlas updates every six metres. The cable cars move between
// those updates. The same two boxes serve rain vertices and walking feet.
// Their doors are shut during the crossing. Wind can enter through the hatch.
import { Vector4, type Scene } from 'three/webgpu';
import { abs, max, step, uniform } from '../tsl';

interface Point { x: number; y: number; z: number }
interface Size { hx: number; hz: number; roof: number }
interface Opening { z: number; half: number }
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

const box = () => ({
  // x, z, bottom and top. An inverted height interval is an unused slot.
  bounds: uniform(new Vector4(0, 0, 1, 0)),
  // half width, half length, hatch centre along z, hatch half width.
  size: uniform(new Vector4(0, 0, 0, -1)),
});

class Shelter {
  private readonly boxes = [box(), box()] as const;
  private readonly shade = uniform(new Vector4(0, 0, 0, -1));
  private readonly slip = uniform(new Vector4());

  /** A nearby streak falls at 9.5 to 12 m/s. Trace its path from the
   * moving rim. His wake only lasts a fraction of a second. */
  canopy(at: Point, radius: number, v: Point): void {
    const down = 10.75 + v.y;
    this.shade.value.set(at.x, at.y, at.z, down > 1 && radius > 0 ? radius * radius : -1);
    const k = 1 / Math.max(1, down);
    this.slip.value.set(-v.x * k, -v.z * k, 10.75 * k, Math.min(3.6, .42 * down));
  }

  set(which: 0 | 1, at: Point, size: Size, opening?: Opening): void {
    const { bounds, size: extent } = this.boxes[which];
    bounds.value.set(at.x, at.z, at.y, at.y + size.roof);
    extent.value.set(size.hx, size.hz, opening?.z ?? 0, opening?.half ?? -1);
  }

  clear(): void {
    for (const { bounds } of this.boxes) bounds.value.set(0, 0, 1, 0);
  }

  covers(p: Point, windX = 0, windZ = 0, includeCanopy = true): boolean {
    const c = this.shade.value, s = this.slip.value, y = p.y - c.y;
    if (includeCanopy && y <= 0 && y >= -s.w) {
      const x = p.x - c.x + y * (windX * s.z + s.x), z = p.z - c.z + y * (windZ * s.z + s.y);
      if (x*x + z*z <= c.w) return true;
    }
    for (const { bounds: { value: b }, size: { value: s } } of this.boxes) {
      if (p.y < b.z || p.y > b.w) continue;
      const x = p.x - b.x, z = p.z - b.y;
      if (Math.abs(x) > s.x || Math.abs(z) > s.y) continue;
      const h = p.y - b.w;
      if (Math.max(Math.abs(x + h * windX), Math.abs(z + h * windZ - s.z)) > s.w) return true;
    }
    return false;
  }

  /** 1 where a drop is allowed. Both cars have a centreline hatch. */
  outside(p: N, lean: N): N {
    const inBox = ({ bounds: b, size: s }: ReturnType<typeof box>): N => {
      const d = p.xz.sub(b.xy), top = d.add(lean.mul(p.y.sub(b.w)));
      const hole = step(max(abs(top.x), abs(top.y.sub(s.z))), s.w);
      return step(b.z, p.y).mul(step(p.y, b.w)).mul(step(abs(d.x), s.x)).mul(step(abs(d.y), s.y)).mul(hole.oneMinus());
    };
    const c = this.shade, s = this.slip, y = p.y.sub(c.y);
    const miss = p.xz.sub(c.xz).add(lean.mul(s.z).add(s.xy).mul(y));
    const shade = step(miss.dot(miss), c.w).mul(step(y, 0)).mul(step(s.w.negate(), y));
    return max(max(inBox(this.boxes[0]), inBox(this.boxes[1])), shade).oneMinus();
  }
}

const covers = new WeakMap<Scene, Shelter>();
export function movingShelter(scene: Scene): Shelter {
  let s = covers.get(scene);
  if (!s) covers.set(scene, s = new Shelter());
  return s;
}
