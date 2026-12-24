// The company's lift (mission 7, "The lift"), as it goes up its real rails before Red Door's rail, past the city's own bridges: the car with its two walkways and the winch on its
// roof, solid and moving. Its frame is the car's (where.ts, carAt): y 0 is its roof, +x the side of the rails, -z the cliff, +z the gorge. It is told in those metres, and
// everybody on it is taken along by ride.ts.
import * as THREE from 'three/webgpu';
import type { BoxCol, Physics } from '../../core/physics';
import { turn } from '../../core/physics';
import { block } from '../../kit/grey';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { JIB } from './jib';
import { WALK } from './roof-fight';
import { carAt } from './where';

/** the roof, half of it each way; how high the car is under it (m) */
export const CAR = { x: 4, z: 3, high: 3 } as const;
/** How far up the car has come from its foot (m): there he gets on, and at the others it stands level with the city's bridges, at 250, 293, 330 and, the head, 395 m */
export const STOPS = [0, 62, 105, 142, 207] as const;
export const WINCH = { x: 0.55, high: 0.9, z: 0.4 } as const;

const IRON: Paint = { scan: 'metal-flaking', tint: [1.25, 0.72, 0.5], grime: 0.6 }, DARK: Paint = { scan: 'metal-sheet', tint: [0.62, 0.6, 0.58], grime: 0.6 }, GOLD: Paint = { scan: 'plain', tint: [0.72, 0.5, 0.18], metal: 1 }, DECK: Paint = { scan: 'wood-planks', tint: [1.15, 0.86, 0.62], grime: 0.6 }, CARPET: Paint = { scan: 'plain', tint: [0.34, 0.03, 0.03] }, ROOF: Paint = { scan: 'metal-sheet', tint: [0.9, 0.76, 0.52], grime: 0.5 }, BULB: Paint = { scan: 'plain', tint: [1, 0.78, 0.42], glow: 1 };
/** what of it is solid, in its own metres */
export const BODY: readonly BoxCol[] = [
  block(-CAR.x, CAR.x, -0.4, 0, -CAR.z, CAR.z), block(-WINCH.x, WINCH.x, 0, WINCH.high, -WINCH.z, WINCH.z), block(-CAR.x, CAR.x, -CAR.high - 0.3, -CAR.high, -CAR.z, CAR.z),
  ...[-1, 1].map((e) => { const m = e * (CAR.z + WALK.off); return block(-WALK.long / 2, WALK.long / 2, -0.4, 0, m - WALK.wide / 2, m + WALK.wide / 2); }),
].map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz }));

/** The car in the city: `at` is the frame everybody on it is told in, and goes up with it */
export class Car {
  /** m up from its foot, now and one tick ago */ up = 0; was = 0; readonly at = carAt(); private readonly low = this.at.at.y; private body: ReturnType<Physics['platform']> | null = null;
  constructor(private readonly phys: Physics) {}
  /** it stands there */
  put(up: number): void { this.up = this.was = up; this.sets(); }
  /** a tick further up */
  goes(by: number): void { this.was = this.up; this.up += by; this.sets(); }
  private sets(): void { const { at, out } = this.at; (at as { y: number }).y = this.low + this.up; this.body ??= this.phys.platform(BODY); this.phys.movePlatform(this.body, at.x, at.y, at.z, turn('y', out)); }
  /** the height it is drawn at, `k` of the way from the last tick to this one */ drawn(k: number): number { return this.low + this.was + (this.up - this.was) * k; }
  stop(): void { if (this.body) this.phys.removeBody(this.body); this.body = null; }
}

/** a floor with a red carpet, posts of gold, a roof of glass in an iron frame, the winch on it; and the two walkways that hang beside it */
export function drawCar(s: Shape): void {
  const { x, z, high } = CAR; s.box([-x, -high - 0.25, -z], [x, -high, z], DARK, { top: CARPET });
  for (const a of [-x, 0, x]) for (const b of [-z, z]) s.box([a - 0.07, -high, b - 0.07], [a + 0.07, -0.1, b + 0.07], GOLD, { bevel: 0.015 });
  for (const h of [-high + 0.02, -high + 0.95, -0.28]) for (const b of [-z, z]) s.box([-x, h, b - 0.045], [x, h + 0.08, b + 0.045], GOLD); for (const h of [-high + 0.02, -high + 0.95, -0.28]) for (const a of [-x, x]) s.box([a - 0.045, h, -z], [a + 0.045, h + 0.08, z], GOLD);
  // the roof's frame: what is not glass; a rim to feel the edge by, and bulbs all round under it
  for (const a of [-4, -2, 0, 2, 4]) s.box([a - 0.09, -0.12, -z], [a + 0.09, 0.012, z], ROOF); for (const b of [-3, -1, 1, 3]) s.box([-x, -0.12, b - 0.09], [x, 0.012, b + 0.09], ROOF);
  for (const b of [-z, z]) { s.box([-x - 0.05, -0.12, b - 0.07], [x + 0.05, 0.07, b + 0.07], GOLD); for (let a = -3.8; a <= 3.81; a += 0.4) s.box([a - 0.035, -0.2, b + Math.sign(b) * 0.07 - 0.03], [a + 0.035, -0.13, b + Math.sign(b) * 0.07 + 0.03], BULB); }
  for (const a of [-x, x]) { s.box([a - 0.07, -0.12, -z], [a + 0.07, 0.07, z], GOLD); for (let b = -2.8; b <= 2.81; b += 0.4) s.box([a + Math.sign(a) * 0.07 - 0.03, -0.2, b - 0.035], [a + Math.sign(a) * 0.07 + 0.03, -0.13, b + 0.035], BULB); }
  // the winch: a drum between two cheeks on a plate, its rope up to the sheave on the rails' side
  const w = WINCH; s.box([-w.x, 0, -w.z], [w.x, 0.08, w.z], DARK); for (const a of [-w.x, w.x - 0.1]) s.box([a, 0.08, -w.z], [a + 0.1, w.high, w.z], IRON, { bevel: 0.03 }); s.tube([[-w.x + 0.1, 0.5, 0], [w.x - 0.1, 0.5, 0]], 0.3, DARK, 16); for (let k = 0; k < 9; k++) { const a = -0.38 + k * 0.095; s.tube([[a, 0.5, 0], [a + 0.05, 0.5, 0]], 0.33, IRON, 16); }
  s.tube([[0.2, 0.8, 0], [3.6, 2.1, -0.4], [4.7, 2.5, -1]], 0.022, DARK, 6);
  // the shoes on the rails, and the brake's lever, its grip a metre high (src/foes/kinds/winchman.ts)
  for (const b of [0.6, -2.6]) s.box([4, -0.6, b - 0.3], [5.1, 0.35, b + 0.3], DARK, { bevel: 0.03 }); s.box([3.55, 0, -0.16], [3.8, 0.35, 0.16], IRON); s.tube([[3.67, 0.3, 0], [3.5, 1, 0]], 0.028, IRON, 8); s.tube([[3.52, 0.93, 0], [3.49, 1.07, 0]], 0.04, { scan: 'plain', tint: [0.55, 0.05, 0.03] }, 10, true);
  for (const e of [-1, 1]) {
    const m = e * (z + WALK.off), a = m - WALK.wide / 2, b = m + WALK.wide / 2; s.box([-WALK.long / 2, -0.12, a], [WALK.long / 2, 0, b], DECK); for (const c of [-1.8, 1.8]) { s.box([c - 0.05, -0.24, Math.min(e * z, b)], [c + 0.05, -0.12, Math.max(e * z, a)], IRON); s.tube([[c, -0.18, m], [c, -2.4, e * z]], 0.035, IRON, 6); }
    const out = e > 0 ? b : a; for (const h of [0.55, 1.05]) s.tube([[-WALK.long / 2, h, out], [WALK.long / 2, h, out]], 0.022, IRON, 6); for (const c of [-2, -0.67, 0.67, 2]) s.tube([[c, 0, out], [c, 1.05, out]], 0.022, IRON, 6);
  }
}
/** the glass of the roof and of the sides: one sees the forty through it */
export function glass(): THREE.Mesh[] {
  const pane = (at: V3, size: V3, how: number): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardNodeMaterial({ color: 0xcfe0dc, roughness: 0.08, metalness: 0, transparent: true, opacity: how, depthWrite: false })); m.position.set(...at); m.renderOrder = 3; return m; };
  return [pane([0, -0.03, 0], [CAR.x * 2 - 0.1, 0.03, CAR.z * 2 - 0.1], 0.13), ...[-1, 1].flatMap((e) => [pane([0, -1.55, e * CAR.z], [CAR.x * 2 - 0.1, 2.5, 0.02], 0.09), pane([e * CAR.x, -1.55, 0], [0.02, 2.5, CAR.z * 2 - 0.1], 0.09)])];
}
/** the lift's jib (jib.ts), pointing to +z from its post: a riveted beam with a stay over it, the hook drawn up under its end, and yellow bands at the end one must not stand before */
export function drawJib(s: Shape): void {
  const { long: l, thick: t } = JIB; s.box([-0.09, -t, -0.5], [0.09, t, l], IRON, { bevel: 0.02 }); for (const y of [-t, t - 0.04]) s.box([-0.15, y, -0.5], [0.15, y + 0.04, l], IRON); s.box([-0.2, -0.26, -1.1], [0.2, 0.2, -0.5], DARK, { bevel: 0.03 });
  s.tube([[0, t, l * 0.72], [0, 0.95, 0], [0, 0.18, -0.9]], 0.022, DARK, 6); s.box([-0.06, t, -0.06], [0.06, 1, 0.06], IRON); for (const z of [l - 0.35, l - 1.15, l - 1.95]) s.box([-0.155, -t - 0.005, z - 0.2], [0.155, t + 0.005, z + 0.2], GOLD); s.tube([[0, -t, l - 0.7], [0, -0.3, l - 0.7]], 0.05, DARK, 8);
}
/** the post it turns on */ export const drawMast = (s: Shape): void => { s.tube([[0, -2.4, 0], [0, 0, 0]], 0.09, IRON, 10); };
