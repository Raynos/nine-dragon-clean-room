// A doorway as the fights before it think of it: x along the sill, z out from it to where they come from, 0 in its middle on the ground. In the city it hangs in
// a wall that looks some other way, so all that has a place or a direction goes through here. With nothing said it lies at zero and looks along +z.
import type { Vec } from '../../core/hook';

export class Doorway {
  private readonly s: number; private readonly c: number;
  /** `out`: the yaw of whoever stands in it and looks out */
  constructor(readonly at: Vec = { x: 0, y: 0, z: 0 }, readonly out = 0) { this.s = Math.sin(out); this.c = Math.cos(out); }
  /** a point of the city, seen from it */
  from(p: Vec): Vec { const { at, s, c } = this, x = p.x - at.x, z = p.z - at.z; return { x: x * c - z * s, y: p.y - at.y, z: x * s + z * c }; }
  /** and one of its own, in the city */
  to(x: number, y: number, z: number): Vec { const { at } = this, d = this.dir(x, z); return { x: at.x + d.x, y: at.y + y, z: at.z + d.z }; }
  /** a direction, or a speed */
  dir(x: number, z: number): { x: number; z: number } { const { s, c } = this; return { x: x * c + z * s, z: z * c - x * s }; }
}
