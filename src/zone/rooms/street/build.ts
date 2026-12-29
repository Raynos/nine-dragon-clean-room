// Drawing and solid share a local frame. Even on the phone every rail stands
// at its full height and the blade of each step stays in the same place.
import type { Solid } from '../../../core/place';
import { Shape, type Paint, type V3 } from '../../../look/parts/shape';
import { Green } from '../../../look/green/green';
import type { Drawn } from '../../city/shapes';
import { BRASS, DARK, STEEL, WOOD, p, painted } from '../../../look/things/make';
import { besides } from '../open/near';
import type { BuiltRoom } from '../open/sites';
import { STOREY, type BuiltGallery, type Flight, type Section } from './gallery';
import { place } from './plan';

const UNDER = p('metal-sheet', [.43, .51, .49], { grime: .8, wet: .6 });
const LINE = painted([.68, .48, .22], { wet: .57, grime: .49 });
export interface Finishes { rim: Paint; paving: Paint; body: Paint }
type Drop = 'X' | 'x' | 'Z' | 'z';

export class StreetFrame {
  readonly s = new Shape();
  readonly near = new Shape();
  readonly wet = new Shape();
  readonly cloth = new Green();
  readonly bodies: Solid[] = [];
  readonly shade: Drawn['solids'] extends readonly (infer T)[] ? T[] : never = [];
  constructor(readonly phone: boolean) {}

  local(at: V3, turn: number, draw: (f: Frame) => void): void {
    this.s.at(at, turn, () => this.cloth.at(at, turn, () => draw(new Frame(this, at, turn))));
  }
  house(q: BuiltRoom): void {
    q.draw(this.s, this.phone, this.near);
    this.bodies.push(...q.solids);
    this.shade.push(...q.shade);
  }
  finish(area: string, floors: readonly number[]): Drawn {
    const { s, wet, cloth, near, shade: solids, bodies } = this;
    return { look: { shapes: { [area]: s }, wet, cloth, near },
      prints: [], lamps: s.lamps, solids, ground: { solids: bodies }, floors };
  }
}

export class Frame {
  readonly s: Shape;
  readonly phone: boolean;
  constructor(readonly street: StreetFrame, readonly at: V3, readonly turn: number) {
    this.s = street.s;
    this.phone = street.phone;
  }
  get cloth(): Green { return this.street.cloth; }
  get near(): Shape { return besides(this.s, this.street.near); }
  get wet(): Shape { return besides(this.s, this.street.wet); }

  solid(lo: V3, hi: V3, floor = false, shadow = false): void {
    const hx = (hi[0] - lo[0]) / 2, hy = (hi[1] - lo[1]) / 2, hz = (hi[2] - lo[2]) / 2;
    if (!(hx > 0 && hy > 0 && hz > 0)) throw new Error('Inverted street box ' + [lo, hi]);
    const yaw = this.turn * Math.PI / 180;
    const [x, y, z] = place(this.at, this.turn, [lo[0] + hx, lo[1] + hy, lo[2] + hz]);
    const block = { x, y, z, hx, hy, hz };
    this.street.bodies.push({ ...block, tone: floor ? 'floor' : 'wall',
      ...(yaw && { rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }) });
    if (shadow) this.street.shade.push({ ...block, yaw });
  }
  block(lo: V3, hi: V3, paint: Paint, floor = false, shadow = true, top?: Paint): void {
    this.solid(lo, hi, floor, shadow);
    this.s.box(lo, hi, paint, { top });
  }

  // Plates are thin enough to see the street through the rails. The whole
  // height blocks the body. This is the same box used by the stair checks.
  rail(lo: V3, hi: V3, paint: Paint, drop?: Drop, guard = 8): void {
    this.solid(lo, hi);
    const [x, y, z] = lo, [u, v, w] = hi, along = u - x > w - z, span = along ? u - x : w - z;
    const count = Math.ceil(span / 1.57), h = v - y, s = this.s;
    if (drop) {
      // The one-way edge works only on a jump into the void. It never
      // reaches through an upper landing or cuts across a gate.
      const [cx, cy, cz] = place(this.at, this.turn, [(x + u) / 2, v + guard / 2, (z + w) / 2]);
      const angle = (this.turn + (along ? 0 : 90)) * Math.PI / 360;
      this.street.bodies.push({ x: cx, y: cy, z: cz, hx: span / 2 + .074, hy: guard / 2, hz: .055, tone: 'wall',
        rot: { x: 0, y: Math.sin(angle), z: 0, w: Math.cos(angle) }, edge: drop === drop.toUpperCase() ? 1 : -1 });
    }
    s.at(along ? [x, y, (z + w) / 2] : [(x + u) / 2, y, z], along ? 0 : -90, () => {
      s.box([0, 0, -.047], [span, .14, .047], UNDER, { skip: 'y' });
      s.box([0, .47, -.023], [span, .517, .023], paint);
      s.box([0, h - .083, -.057], [span, h, .057], paint, { top: WOOD });
      for (let j = 0; j <= count; j++) {
        const p = .042 + (span - .084) * j / count;
        s.box([p - .041, .14, -.038], [p + .041, h - .083, .038], paint, { skip: 'yY' });
      }
    });
  }
  // The stepped solid already follows every tread. An unbroken sloping
  // rail over it is slightly higher at the uphill end of each tread.
  handrail({ low: [x, y, z], high: [, top, end], width, steps }: Flight, paint: Paint): void {
    const s = this.s, n = Math.ceil(steps / 5), step = (top - y) / steps;
    for (const k of [-1, 1]) {
      const a = x + k * (width / 2 - .035);
      const bar = (h: number, r: number, material: Paint): void =>
        s.tube([[a, y + h, z], [a, top + h, end]], r, material, this.phone ? 4 : 6, true);
      bar(1.04 + step / 2, .048, paint);
      bar(.51 + step / 2, .028, STEEL);
      bar(-.175, .078, UNDER);
      for (let j = 0; j <= n; j++) {
        const t = .015 + .97 * j / n, p = y + (top - y) * t, b = z + (end - z) * t;
        s.box([a - .035, p - .12, b - .037], [a + .035, p + 1.12, b + .037], paint);
        if (!this.phone) s.box([a - .043, p + .9, b - .043], [a + .043, p + .954, b + .043], BRASS);
      }
    }
  }

  section({ kind, lo, hi }: Section, style: Finishes): void {
    if (kind === 'rail') return this.rail(lo, hi, style.rim);
    if (kind === 'bannister') return this.solid(lo, hi);
    const floor = kind === 'tread' || kind === 'deck' || kind === 'landing';
    this.block(lo, hi, kind === 'tread' ? DARK : style.body, floor, kind !== 'tread', floor ? style.paving : undefined);
  }
}

export function buildWalk(f: Frame, { sections, flights, plan, limit }: BuiltGallery, style: Finishes): void {
  for (const section of sections) {
    const { kind, lo, hi } = section;
    if (kind !== 'rail') { f.section(section, style); continue; }
    const [x, y, z] = lo, [X, , Z] = hi;
    const side = (x + X) / 2, back = (z + Z) / 2;
    let drop: Drop | undefined = Math.abs(side - limit) < .01 ? 'X' : Math.abs(side + limit) < .01 ? 'x' :
      Math.abs(back - plan.walk) < .01 ? 'Z' : Math.abs(back + plan.depth + plan.walk) < .01 ? 'z' : undefined;
    if (!drop && y < .01) {
      // The first pair of stairs has no lower landing to catch a jump
      // into the empty half of the stairwell. Keep the ascent itself open.
      if (X - x > .6) drop = back < -plan.depth / 2 ? 'Z' : 'z';
      else if (Z - z > plan.depth - .2) drop = side > 0 ? 'x' : 'X';
    }
    f.rail(lo, hi, style.rim, drop, y + STOREY + .01 < plan.rows.length * STOREY ? STOREY - 1.23 : 8);
  }
  for (const flight of flights) {
    f.handrail(flight, style.rim);
    const { low: [x, y, z], high: [, h, b], width, steps } = flight;
    for (let i = 0; i < steps; i++) {
      const v = y + (i + 1) * (h - y) / steps, p = z + (b - z) * (i + .116) / steps;
      f.s.box([x - width * .43, v, p - .023], [x + width * .43, v + .004, p + .023], i ? STEEL : LINE, { skip: 'y' });
    }
  }
}
