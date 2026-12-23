// The company's lift (mission 7, "The lift"), as a place: the car, its two walkways and the winch stand still, and the city goes down past them. So the roof is
// the one the fights were tried on (tests/one/m7-roof.test.ts), and nobody on it is ever carried along by the ground.
// The frame is the car's: y 0 is its roof, +x the side of the rails, -z the cliff, +z the gorge. Where it stands in the city, and how the tower is built, is the
// drawing's (docs/research/v2-for-real/big/tools/city/companylift.py); what stands round it is cut out of the city's file (lift-city.json).
import { Euler, Group, type Matrix4, Mesh, MeshStandardNodeMaterial, BoxGeometry } from 'three/webgpu';
import type { BuildPlace, Game, Mark } from '../../../pages/one/types';
import type { BoxCol } from '../../core/physics';
import type { Solid } from '../../core/place';
import { block } from '../../kit/grey';
import type { Lamp, Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import type { P3 } from '../../look/towers/clothe';
import { airAt, carried, dressed, sloping, around } from '../../look/terrace/city';
import { painted } from '../../look/terrace/furnish';
import { JIB, jib, joint } from './jib';
import { WALK } from './roof-fight';

/** the roof, half of it each way; how high the car is under it (m) */
export const CAR = { x: 4, z: 3, high: 3 } as const;
/** how far up the car has come from the foot of its rails (m) where its floor is level with each of the four bridges; he gets on at the first */
export const STOPS = [62, 105, 142, 207] as const;
export const WINCH = { x: 0.55, high: 0.9, z: 0.4 } as const;
/** what he jumps from: a beam bridge the street has pushed out from the hill, over the car while it waits at the first stop */
export const PLANK = { x0: -1.1, x1: 1.1, z0: -15.6, z1: -6.45, y: 1.9 } as const;

const IRON: Paint = { scan: 'metal-flaking', tint: [1.25, 0.72, 0.5], grime: 0.6 }, DARK: Paint = { scan: 'metal-sheet', tint: [0.62, 0.6, 0.58], grime: 0.6 }, GOLD: Paint = { scan: 'plain', tint: [0.72, 0.5, 0.18], metal: 1 }, DECK: Paint = { scan: 'wood-planks', tint: [1.15, 0.86, 0.62], grime: 0.6 }, ROCK: Paint = { scan: 'rock-dark', tint: [1.5, 1.3, 1.1], grime: 0.5 }, CARPET: Paint = { scan: 'plain', tint: [0.34, 0.03, 0.03] }, ROOF: Paint = { scan: 'metal-sheet', tint: [0.9, 0.76, 0.52], grime: 0.5 }, BULB: Paint = { scan: 'plain', tint: [1, 0.78, 0.42], glow: 1 };
const lo = (b: BoxCol): V3 => [b.x - b.hx, b.y - b.hy, b.z - b.hz], hi = (b: BoxCol): V3 => [b.x + b.hx, b.y + b.hy, b.z + b.hz];

/** where the car is, for whoever draws and whoever plays: m up from its foot, now and one tick ago */
export const car = { up: STOPS[0] as number, was: STOPS[0] as number, put(up: number): void { this.up = this.was = up; }, goes(by: number): void { this.was = this.up; this.up += by; } };
const down = (between = 1): number => -(car.was + (car.up - car.was) * between);
let share = 1;

/** where the bridges end: just outside the walkway on that side, which goes past them */
const EDGE = -6.4;
/** what goes by and is solid: the plank, the deck of each bridge, and its gate. The gate stands higher than it is drawn, but for the first, over which the plank lies: nobody walks out on them */
export const PASSING: readonly BoxCol[] = [
  block(PLANK.x0, PLANK.x1, STOPS[0] + PLANK.y - 0.25, STOPS[0] + PLANK.y, PLANK.z0, PLANK.z1), block(-5, 3, STOPS[0] + PLANK.y - 3, STOPS[0] + PLANK.y, PLANK.z0 - 6, PLANK.z0),
  ...STOPS.map((y) => block(-4, 4, y - CAR.high - 0.3, y - CAR.high, -20, EDGE)), ...STOPS.map((y, i) => block(-4.2, 4.2, y - CAR.high, y + (i ? 4 : 1.2), EDGE - 0.15, EDGE)),
];
const bodies = new WeakMap<Game, ReturnType<Game['fight']['phys']['platform']>>();
/** it goes with the city, a tick at a time */
export function passes(game: Game): void { const { phys } = game.fight; let b = bodies.get(game); if (!b) bodies.set(game, (b = phys.platform(PASSING))); phys.movePlatform(b, 0, -car.up, 0); }

/** the lattice mast beside the car, its two rails and the arms that hold them; and the four ties to the cliff */
function tower(s: Shape): void {
  const legs = [13.5, 21.5].flatMap((x) => [-7.8, -0.8].map((z) => [x, z] as const)), y0 = -30, y1 = 216, step = 13;
  for (const [x, z] of legs) s.box([x - 0.45, y0, z - 0.45], [x + 0.45, y1, z + 0.45], IRON);
  for (const z of [0.6, -2.6]) for (let y = y0; y < y1 + 8; y += 6) s.box([4.75, y + 0.03, z - 0.14], [5.2, y + 5.97, z + 0.14], DARK);
  for (let y = y0, k = 0; y < y1; y += step, k++) {
    for (const z of [-7.8, -0.8]) s.box([13.2, y - 0.3, z - 0.3], [21.8, y + 0.3, z + 0.3], IRON); for (const x of [13.5, 21.5]) s.box([x - 0.3, y - 0.3, -7.6], [x + 0.3, y + 0.3, -1], IRON); for (const z of [0.6, -2.6]) s.box([5.1, y - 0.35, z - 0.25], [13.4, y + 0.1, z + 0.25], IRON);
    const f = k % 2 ? 1 : -1; for (const z of [-7.8, -0.8]) s.tube([[17.5 - 4 * f, y + 0.4, z], [17.5 + 4 * f, y + step - 0.4, z]], 0.24, IRON, 6); for (const x of [13.5, 21.5]) s.tube([[x, y + 0.4, -4.3 - 3.2 * f], [x, y + step - 0.4, -4.3 + 3.2 * f]], 0.24, IRON, 6);
  }
  // (at +56.4 and +72.4 over the first bridge: level, back into the cliff)
  for (const y of [STOPS[0] + 56.4, STOPS[0] + 72.4]) for (const x of [13.5, 21.5]) {
    for (const [a, b] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]] as const) s.box([x + a - 0.1, y + b - 0.1, -34], [x + a + 0.1, y + b + 0.1, -7.6], IRON);
    for (let z = -33, k = 0; z < -9; z += 2.4, k++) for (const a of [-1.1, 1.1]) s.tube([[x + a, y + (k % 2 ? 1.1 : -1.1), z], [x + a, y + (k % 2 ? -1.1 : 1.1), z + 2.4]], 0.08, IRON, 5);
  }
}
/** a bridge from the cliff to the car's floor, with a gate in it, rails, and bulbs along them */
function bridge(s: Shape, y: number): void {
  const f = y - CAR.high; s.box([-4, f - 0.3, -30], [4, f, EDGE], DECK, { shift: Math.round(y) }); for (const x of [-3.7, 3.7]) s.box([x - 0.2, f - 0.9, -30], [x + 0.2, f - 0.3, EDGE - 0.2], IRON);
  for (const x of [-3.95, 3.95]) { s.box([x - 0.04, f + 1.02, -30], [x + 0.04, f + 1.1, EDGE], IRON); for (let z = -29; z < EDGE - 0.3; z += 1.7) { s.box([x - 0.03, f, z - 0.03], [x + 0.03, f + 1.05, z + 0.03], IRON); if (Math.round(z) % 2) s.box([x - 0.05, f + 1.1, z - 0.05], [x + 0.05, f + 1.22, z + 0.05], BULB); } }
  // the gate, shut: nobody gets on (four bars and a chain, up to a man's chest)
  for (let x = -3.9; x < 4; x += 0.3) s.box([x - 0.02, f, EDGE - 0.12], [x + 0.02, f + 1.3, EDGE - 0.08], DARK); for (const h of [0.15, 1.28]) s.box([-3.95, f + h, EDGE - 0.14], [3.95, f + h + 0.05, EDGE - 0.06], DARK);
}

/** The car: a floor with a red carpet, posts of gold, a roof of glass in an iron frame, the winch on it; and the two walkways that hang beside it */
function drawCar(s: Shape): void {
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
function glass(): Mesh[] {
  const pane = (at: V3, size: V3, how: number): Mesh => { const m = new Mesh(new BoxGeometry(...size), new MeshStandardNodeMaterial({ color: 0xcfe0dc, roughness: 0.08, metalness: 0, transparent: true, opacity: how, depthWrite: false })); m.position.set(...at); m.renderOrder = 3; return m; };
  return [pane([0, -0.03, 0], [CAR.x * 2 - 0.1, 0.03, CAR.z * 2 - 0.1], 0.13), ...[-1, 1].flatMap((e) => [pane([0, -1.55, e * CAR.z], [CAR.x * 2 - 0.1, 2.5, 0.02], 0.09), pane([e * CAR.x, -1.55, 0], [0.02, 2.5, CAR.z * 2 - 0.1], 0.09)])];
}

/** the lift's jib (jib.ts), pointing to +z from its post: a riveted beam with a stay over it, the hook drawn up under its end, and yellow bands at the end one must not stand before */
function drawJib(s: Shape): void {
  const { long: l, thick: t } = JIB; s.box([-0.09, -t, -0.5], [0.09, t, l], IRON, { bevel: 0.02 }); for (const y of [-t, t - 0.04]) s.box([-0.15, y, -0.5], [0.15, y + 0.04, l], IRON); s.box([-0.2, -0.26, -1.1], [0.2, 0.2, -0.5], DARK, { bevel: 0.03 });
  s.tube([[0, t, l * 0.72], [0, 0.95, 0], [0, 0.18, -0.9]], 0.022, DARK, 6); s.box([-0.06, t, -0.06], [0.06, 1, 0.06], IRON); for (const z of [l - 0.35, l - 1.15, l - 1.95]) s.box([-0.155, -t - 0.005, z - 0.2], [0.155, t + 0.005, z + 0.2], GOLD); s.tube([[0, -t, l - 0.7], [0, -0.3, l - 0.7]], 0.05, DARK, 8);
}
const mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + 0.05, z }, facing });
/** a sunset over the gorge: the last of it on the houses, the lamps coming on */
const HOUR = 19, SUN = 212;
export const lift: BuildPlace = async () => {
  const s = new Shape(), city = new Shape(), { default: cut } = await import('./lift-city.json'), rows = cut.rows as unknown as Parameters<typeof carried>[1] & object; car.put(STOPS[0]); share = 1;
  const leans = new Euler(), arm = new Shape(); drawJib(arm); const mast = new Shape(); mast.tube([[0, -2.4, 0], [0, 0, 0]], 0.09, IRON, 10); s.box([JIB.x - 0.2, -0.3, JIB.z - 0.2], [JIB.x + 0.2, -0.2, JIB.z + 0.2], DARK); const lean = (): number => jib.leant + (jib.lean - jib.leant) * share;
  drawCar(s); tower(city); for (const y of STOPS) bridge(city, y); for (const b of PASSING.slice(0, 2)) city.box(lo(b), hi(b), DECK); for (const x of [-0.9, 0.9]) city.box([x - 0.09, STOPS[0] + PLANK.y - 0.6, PLANK.z0], [x + 0.09, STOPS[0] + PLANK.y - 0.25, PLANK.z1 - 0.3], IRON);
  // the ground of the city, on its coarse grid
  const { step, n, heights } = cut.ground, half = (n - 1) / 2, at = (i: number, j: number): V3 => [(i - half) * step, heights[j * n + i]!, (j - half) * step]; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = at(i, j + 1), b = at(i + 1, j + 1), c = at(i + 1, j), d = at(i, j); city.quad(a, b, c, d, ROCK, { u0: a[0], v0: a[2] }); }
  const round = new Group();
  if (painted()) { const a = airAt(HOUR, 0.55, 0.8, SUN); around(city, 0, sloping(rows)); const line: P3[] = STOPS.flatMap((y): P3[] => [[-3, y + 1.7, 0], [3, y + 1.7, 0], [0, y + 22, 0]]); round.add(dressed(line, a, 0, rows as never)); }
  const own: Solid[] = [
    { ...block(-CAR.x, CAR.x, -0.4, 0, -CAR.z, CAR.z, 'floor') }, block(-WINCH.x, WINCH.x, 0, WINCH.high, -WINCH.z, WINCH.z), block(-CAR.x, CAR.x, -CAR.high - 0.3, -CAR.high, -CAR.z, CAR.z),
    ...[-1, 1].map((e) => { const m = e * (CAR.z + WALK.off); return block(-WALK.long / 2, WALK.long / 2, -0.4, 0, m - WALK.wide / 2, m + WALK.wide / 2, 'floor'); }),
  ];
  // (the forty stand in gold light, from the bulbs under the roof's edge)
  const lamps: Lamp[] = [...[-2, 2].map((x): Lamp => ({ at: [x, -0.5, 0], colour: [1, 0.76, 0.42], power: 16, reach: 6, kind: 'lamp' })), ...[-1, 1].flatMap((e) => [-2.6, 2.6].map((x): Lamp => ({ at: [x, 1.1, e * 3.5], colour: [1, 0.74, 0.42], power: 24, reach: 7, kind: 'lamp' })))];
  return {
    look: { shapes: { lift: s }, movers: [{ shape: city, at: (_t: number, m: Matrix4) => { m.makeTranslation(0, down(share), 0); } }, { shape: arm, at: (_t: number, m: Matrix4) => { m.makeRotationFromEuler(leans.set(-lean(), -(jib.was + (jib.turn - jib.was) * share), 0, 'YXZ')).setPosition(JIB.x, joint(lean()), JIB.z); } }, { shape: mast, at: (_t: number, m: Matrix4) => { m.makeTranslation(JIB.x, joint(lean()), JIB.z); } }] }, things: [...(painted() ? glass() : []), round],
    ground: { solids: own }, solids: own.map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz })), lamps, lights: { clock: HOUR, open: 1, bearing: SUN },
    marks: { start: mark(0, PLANK.y, PLANK.z0 + 1.5, 0), roof: mark(2.4, 0, 1, -Math.PI / 2) }, box: { min: { x: -4, y: -2, z: -7 }, max: { x: 4, y: 5, z: 7 } },
    // (the two rails beside the car: they go by, but always stand there, and he was hidden behind one)
    lens: [0.6, -2.6].map((z) => block(4.7, 5.25, -8, 14, z - 0.2, z + 0.2)), gone: -9,
    draw(_dt: number, between: number) { share = between; round.position.y = down(between); },
  };
};
