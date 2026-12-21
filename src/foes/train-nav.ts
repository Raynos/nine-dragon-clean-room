import type { Vec } from '../core/hook';
import { fromCar, toCar, type Ride } from '../core/rides';
import { clamp } from '../core/rng';
import { BENCH, CAB, CARS, PORTAL } from '../course/car-plan';
import { M } from '../metrics';
import type { Nav, Way } from './nav';

const margin = M.bodyRadius + M.bodySkin + 0.04;
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** A car has its own heading on a bend. Its aisle meets the next aisle at the
 * coupling. The roof uses the same path with the benches and partitions gone. */
export class TrainNav implements Nav {
  constructor(readonly ride: Ride, readonly roof: boolean) {}
  get height(): number {
    const lid = this.ride.spec.car.lid;
    return this.roof && lid ? lid.y + lid.hy : 0;
  }
  get end(): number { return this.ride.spec.pitch ? this.ride.spec.pitch / 2 : this.ride.spec.car.hz; }
  point(i: number, z: number, x = 0): Vec {
    return fromCar(this.ride.cars[i].pose, { x, y: this.height, z });
  }
  /** Which car carries a point. Compare in the floor plane so a launched
   * opponent keeps riding the car below, even at the top of the arc. */
  car(p: Vec, before = false): number {
    let best = 0, score = Infinity;
    for (let i = 0; i < this.ride.cars.length; i++) {
      const car = this.ride.cars[i], local = toCar(before ? car.prev : car.pose, p);
      const d = Math.abs(local.z) + Math.abs(local.x) * 0.55;
      if (d < score) { score = d; best = i; }
    }
    return best;
  }
  nearest(p: Vec, r = Infinity): Vec | null {
    const i = this.car(p), { spec } = this.ride, local = toCar(this.ride.cars[i].pose, p);
    const cabin = !!spec.car.own && !this.roof, cab = cabin ? CARS[i]?.cab : 0;
    const edge = spec.car.hz - margin, inside = CAB.from - margin;
    const z = clamp(local.z, cab === -1 ? -inside : i + 1 === this.ride.cars.length ? -edge : -this.end,
      cab === 1 ? inside : i === 0 ? edge : this.end);
    const x = cabin && Math.abs(z) >= spec.car.hz - 0.65 ? PORTAL.clear - margin
      : cabin && Math.abs(z) > BENCH.board[0] - margin ? BENCH.in - margin - 0.03 : spec.car.hx - margin;
    const q = this.point(i, z, clamp(local.x, -x, x));
    return distance(p, q) <= r ? q : null;
  }
  lineClear(from: Vec, to: Vec): boolean {
    const a = this.car(from), b = this.car(to);
    if (a !== b) return false;
    if (this.roof) return true;
    const pose = this.ride.cars[a].pose;
    return Math.max(Math.abs(toCar(pose, from).x), Math.abs(toCar(pose, to).x)) <= BENCH.in - margin;
  }
  path(from: Vec, to: Vec): Way[] | null {
    const a = this.car(from), b = this.car(to), step = Math.sign(b - a);
    const dest = this.nearest(to, 1.6);
    if (!dest) return null;
    const out: Way[] = [];
    const put = (p: Vec) => { if (distance(from, p) > 0.32) out.push(p); };
    const here = toCar(this.ride.cars[a].pose, from);
    if (Math.abs(here.x) > 0.48) put(this.point(a, here.z));
    for (let i = a; i !== b; i += step) {
      if (i !== a || -step * here.z < this.end - 1.1) put(this.point(i, -step * (this.end - 1.1)));
      put(this.point(i, -step * this.end));
      put(this.point(i + step, step * (this.end - 1.1)));
    }
    const end = toCar(this.ride.cars[b].pose, dest);
    if (Math.abs(end.x) > 0.48) put(this.point(b, end.z));
    out.push(dest);
    return out;
  }
}
