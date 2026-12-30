// The diffuse lamps use the middle of each pair. A wet, curved eye
// resolves the two separate fluorescent tubes and the dark gap between.
import { type Matrix4, Vector3, Vector4 } from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { CABIN, TUBES } from '../look/kit/car';
import { panes } from '../rides/panes';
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
  glint(room: N, localRay: N, brow: N, brim: N): { tubes: N; windows: N } {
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
    const tubes = light.rgb.mul(shine.mul(7.5).mul(room.w).mul(open));
    const windows = this.panes(room, ray, pixel).mul(room.w);
    return { tubes, windows };
  }

  // Project to the first wall in the reflected direction. Four equally
  // spaced openings either side of the doors, two on each end wall.
  // The sliding entrance at the stop is excluded from this fixed set.
  private panes(room: N, ray: N, pixel: N): N {
    const bounds = t.uniform(this.bounds), { row, door, front, rear, top, sill, bar, thickness } = panes;
    const sign = t.step(0, ray.xz).mul(2).sub(1), speed = t.max(t.abs(ray.xz), .04);
    const time = bounds.xz.add(panes.depth - panes.inset).sub(sign.mul(room.xz)).div(speed);
    const side = t.step(time.x, time.y), d = t.min(time.x, time.y);
    const z = room.z.add(d.mul(ray.z)).mul(sign.x.negate()), x = t.abs(room.x.add(d.mul(ray.x)));
    const pitch = row.width + row.gap;
    const from = z.sub(t.mix(row.last, row.first, t.step(0, z))).sub(row.width / 2);
    const nearest = t.clamp(t.floor(from.div(pitch).add(.5)), 0, row.count - 1);
    const seats = t.abs(from.sub(nearest.mul(pitch))).sub(row.width / 2);
    const leaf = t.abs(t.abs(z).sub((door.to + door.from) / 2)).sub((door.to - door.from) / 2 - door.trim);
    const into = t.step(0, ray.z), centre = t.mix(-rear.from - rear.width / 2, front.from + front.width / 2, into);
    const end = t.abs(x.sub(centre)).sub(t.mix(rear.width / 2, front.width / 2, into));
    const edge = t.mix(end, t.min(seats, leaf), side);
    const height = room.y.add(bounds.y).add(d.mul(ray.y)).sub((top + sill) / 2);
    const blur = t.clamp(pixel.mul(d), .025, .45);
    const frame = t.max(edge, t.abs(height).sub((top - sill) / 2));
    const rail = t.smoothstep(blur, 0, t.abs(height.sub(bar + thickness / 2))).mul(t.min(1, t.float(thickness).div(blur)));
    return t.smoothstep(blur, blur.negate(), frame).mul(rail.oneMinus()).toVar('fixedPanes');
  }
}

export const ceiling = new Ceiling();
