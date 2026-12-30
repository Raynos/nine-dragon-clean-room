// The diffuse lamps use the middle of each pair. A wet, curved eye
// resolves the two separate fluorescent tubes and the dark gap between.
import { type Matrix4, Vector3, Vector4 } from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { CABIN, TUBES } from '../look/kit/car';
import { t, type N } from './tsl';

class Ceiling {
  readonly shape = new Vector4();
  readonly light = new Vector4();
  private readonly centre = new Vector3();
  private readonly bounds = new Vector3();
  private power = 0;
  follow(car: Vec, room: typeof CABIN, tubes: typeof TUBES, colour: readonly [number, number, number], amount: number): void {
    const y = room.high - tubes.inset;
    this.centre.set(car.x, car.y + y, car.z);
    this.bounds.set(room.x, y, room.z);
    this.shape.set(tubes.x, tubes.at[0], tubes.at[1], tubes.half);
    this.light.set(...colour, tubes.radius);
    this.power = amount;
  }
  stop(): void { this.power = 0; }

  // Subtract on the CPU in double precision before a submillimetre
  // reflection on a passenger translates hundreds of metres.
  seen(ball: Matrix4, out: Vector4): Vector4 {
    if (!this.power) return out.set(0, 0, 0, 0);
    const e = ball.elements, c = this.centre, b = this.bounds;
    const x = e[12] - c.x, y = e[13] - c.y, z = e[14] - c.z;
    if (Math.abs(x) > b.x || Math.abs(z) > b.z || y > 0 || y < -b.y) return out.set(0, 0, 0, 0);
    return out.set(x, y, z, this.power);
  }

  // Fold the hit into one quadrant. The nearest of two line segments
  // there gives all eight, without a lookup or a loop. Filter by the
  // angular width of a pixel and conserve a distant tube's brightness.
  glint(room: N, localRay: N, brow: N, brim: N): N {
    const shape = t.uniform(this.shape), light = t.uniform(this.light);
    const ray = t.normalize(t.modelWorldMatrix.mul(t.vec4(localRay, 0)).xyz);
    const distance = t.clamp(room.y.negate().div(t.max(.04, ray.y)), .18, 14);
    const p = t.abs(room.xz.add(ray.xz.mul(distance)));
    const x = p.x.sub(shape.x), z = t.max(0, t.min(t.abs(p.y.sub(shape.y)), t.abs(p.y.sub(shape.z))).sub(shape.w));
    const offset = t.length(t.vec2(x, z)).div(distance);
    const radius = light.w.div(distance), pixel = t.clamp(t.length(t.fwidth(ray)).mul(.42), .014, .22);
    const width = radius.add(pixel);
    const shine = t.smoothstep(width, width.mul(.18), offset).mul(radius.div(width));
    const open = t.smoothstep(.04, .14, ray.y).mul(t.smoothstep(brim.add(.12), brim.sub(.08), brow));
    return light.rgb.mul(shine.mul(7.5).mul(room.w).mul(open));
  }
}

export const ceiling = new Ceiling();
