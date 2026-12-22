// The dark street behind the first shut gate (mission 3, and the zone under the theatre): 80 m long, 6.4 m wide, down 16 m in ten flights of ten
// steps, with 5 m of level street and a house on either side between them. Everybody left it at once: doors shut, washing on the line, a table
// laid. Nothing is lit in it (`dead` in plan.ts) but a hand lamp put down at the gate, two pale lamps over the middle and over the water at its end, and
// two between them that are nearly gone. The third door on the left is blue. Measures: docs/research/v2-for-real/big/tools/under/places.py, first_gate().
import type { Block } from '../kit/block';
import type { Turned } from '../light/boxes';
import type { Paint, V3 } from '../parts/shape';
import { turnOf, type Front, type FrontDoor, type StreetPlan, type WayPoint } from './plan';

const TURN = 132.813 * Math.PI / 180, C = Math.cos(TURN), S = Math.sin(TURN), WIDE = 6.4, FLOOR0 = 84, FLIGHT = 3, LEVEL = 5, FIRST = 4, N = 10, DROP = 1.6, ROOF = 7.4;
/** `u` from the middle to the left as one goes down, `d` along it from the gate, `y` over the street's upper end */
export const inDark = (u: number, d: number, y = 0): [number, number, number] => { const a = 2.2 + d, b = 6.2 - u; return [172.666 + a * C + b * S, FLOOR0 + y, 38.865 - a * S + b * C]; };
/** the ground there, over the street's upper end */
export const darkGround = (d: number): number => { const q = Math.min(N - 1, Math.max(0, Math.floor((d - FIRST) / (FLIGHT + LEVEL)))), into = d - FIRST - q * (FLIGHT + LEVEL); return d < FIRST ? 0 : -DROP * (q + Math.min(1, into / FLIGHT)); };
const END = FIRST + N * (FLIGHT + LEVEL);

/** what is still on the shelves: nothing that rots */
const DRY = ['herbs', 'tea', 'electric', 'tailor', 'hardware'] as const, BLUE = 2, doorAt = (q: number, side: -1 | 1): number => FIRST + q * (FLIGHT + LEVEL) + FLIGHT + LEVEL / 2 - side * .9;
const way: WayPoint[] = [{ at: inDark(0, 1.5), free: 4.6, over: ROOF }], fronts: Front[] = [];
const turned = (x: number, y: number, z: number, hx: number, hy: number, hz: number): Turned & { yaw: number } => { const yaw = (132.813 + 90) * Math.PI / 180; return { x, y, z, hx, hy, hz, yaw, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; };
/** a wall on one side from d0 to d1, its face to the street */
function wall(id: string, side: -1 | 1, d0: number, d1: number, more: Partial<Front>, door?: Omit<FrontDoor, 'at' | 'y'> & { d: number }): void {
  const p = (d: number): readonly [number, number] => { const [x, , z] = inDark(side * WIDE / 2, d); return [x, z]; }, y = (d: number): number => FLOOR0 + darkGround(d), top = FLOOR0 + darkGround(d0) + ROOF - .1;
  let f: Front = { id, left: p(d0), right: p(d1), foot: [y(d0), y(d1)], top, deep: 3, doors: [], ...more }, swapped = false; const t = turnOf(f) * Math.PI / 180, mid = inDark(0, (d0 + d1) / 2);
  if (Math.sin(t) * (mid[0] - f.left[0]) + Math.cos(t) * (mid[2] - f.left[1]) < 0) { f = { ...f, left: f.right, right: f.left, foot: [f.foot[1], f.foot[0]] }; swapped = true; }
  if (door) { const { d, ...q } = door; f = { ...f, doors: [{ ...q, at: swapped ? d1 - d : d - d0, y: y(d) }] }; } fronts.push(f);
}
for (const side of [-1, 1] as const) wall(`gate ${side}`, side, .9, FIRST, { ground: 'blank' });
for (let q = 0; q < N; q++) {
  const d = FIRST + q * (FLIGHT + LEVEL); way.push({ at: inDark(0, d, darkGround(d)), free: 4.6, over: ROOF, steps: 10 }, { at: inDark(0, d + FLIGHT, darkGround(d + FLIGHT)), free: 4.6, over: ROOF });
  for (const side of [-1, 1] as const) {
    wall(`flight ${q} ${side}`, side, d, d + FLIGHT, { ground: 'blank' });
    wall(`house ${q} ${side}`, side, d + FLIGHT, d + FLIGHT + LEVEL, { ground: (q + (side > 0 ? 1 : 0)) % 3 ? 'shops' : 'homes', sells: DRY }, { ...(q === BLUE && side > 0 ? { through: true } : {}), id: `door ${q} ${side}`, d: doorAt(q, side), wide: 1.1, high: 2.1, open: false });
  }
}
way.push({ at: inDark(0, END - .6, darkGround(END - .1)), free: 4.6, over: ROOF });
export const DARK_STREET: StreetPlan = { id: 'dark-street', seed: 1954, way, fronts, dead: true };

const IRON: Paint = { scan: 'metal-sheet', tint: [.62, .68, .72], wet: .3, grime: .7 }, RIB: Paint = { scan: 'metal-flaking', tint: [.6, .62, .64], wet: .3, grime: .9 }, WATER: Paint = { scan: 'plain', tint: [.05, .06, .07], wet: 1, metal: 1 }, PALE = [.62, .85, 1] as const, DIM = [.5, .78, .85] as const, WARM = [1, .7, .4] as const;
/** The rock round it, for the light alone: neither the evening sun nor the sky finds a way in */
export const DARK_ROCK: readonly (Turned & { yaw: number })[] = [...Array.from({ length: N + 1 }, (_, q) => (q ? FIRST + (q - 1) * (FLIGHT + LEVEL) : -1)).flatMap((d, q) => {
  const long = q ? FLIGHT + LEVEL : FIRST + 1, top = q > 0 ? darkGround(d + .001) : 0, low = darkGround(Math.min(END - .1, d + long)), box = (u: number, y0: number, y1: number, hx: number): Turned & { yaw: number } => { const [x, , z] = inDark(u, d + long / 2); return turned(x, FLOOR0 + (y0 + y1) / 2, z, hx, (y1 - y0) / 2, long / 2 + .05); };
  return [box(0, top + ROOF + .3, top + ROOF + 4.3, 9), box(-7.6, low - 2, top + ROOF + 1, 2), box(7.6, low - 2, top + ROOF + 1, 2)];
}), (() => { const [x, , z] = inDark(0, -2); return turned(x, FLOOR0 + 2, z, 9, 9, 1); })(), (() => { const [x, , z] = inDark(0, END + 2); return turned(x, FLOOR0 - DROP * N + 4, z, 9, 9, 1.4); })()];
/** the two gates, the water, the rails, the blue door, and the lamps there are */
export function darkThings(b: Block): void {
  const s = b.walls, TURNED = 132.813 + 90, frame = (d: number, draw: () => void): void => s.at(inDark(0, d, darkGround(Math.min(d, END - .1))), TURNED, draw);
  // (in a frame +z looks down the street, +x to its right)
  const gate = (high: number): void => { s.box([-WIDE / 2 - .2, 0, -.18], [WIDE / 2 + .2, high, .18], IRON, { bevel: .02 }); for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) for (const z of [-1, 1]) { s.box([x - .08, 0, z > 0 ? .18 : -.26], [x + .08, high, z > 0 ? .26 : -.18], RIB, { bevel: .012 }); for (let y = .3; y < high - .1; y += .5) for (const e of [-1, 1]) s.box([x + e * .2 - .03, y - .03, z > 0 ? .18 : -.21], [x + e * .2 + .03, y + .03, z > 0 ? .21 : -.18], RIB, { bevel: .012 }); } };
  frame(1.2, () => { gate(5.2); s.box([-WIDE / 2 - .4, 5.2, -.2], [WIDE / 2 + .4, ROOF + .2, .2], { scan: 'concrete-dark', tint: [.8, .8, .8], wet: .5, grime: 1 }); /* rubbed bright at the height of a shoulder */ s.box([.35, 1.2, .18], [1, 1.66, .188], { scan: 'plain', tint: [.62, .65, .66], metal: 1, wet: .78 }); });
  frame(END + .2, () => { gate(ROOF + .2); s.box([-WIDE / 2, .02, -4.2], [WIDE / 2, .05, -.2], WATER); });
  // the blue door, the third on the left: planks, a rail across, a ring to knock with, and the wall behind them
  { const d = doorAt(BLUE, 1), P: Paint = { scan: 'wood-planks', tint: [.2, .5, 1.5], turn: true, wet: .3, grime: .45 }; s.at(inDark(WIDE / 2, d, darkGround(d)), 132.813, () => { s.box([-.56, 0, -.16], [.56, 2.12, -.1], P, { skip: 'z' }); for (const y of [.22, 1.02, 1.82]) s.box([-.54, y, -.1], [.54, y + .12, -.07], P, { bevel: .008 }); s.tube([[.36, 1.12, -.07], [.36, 1.2, -.02], [.42, 1.14, -.02], [.36, 1.06, -.02], [.3, 1.14, -.02], [.36, 1.2, -.02]], .009, { scan: 'plain', tint: [.5, .36, .14], metal: 1, wet: .6 }, 5); }); }
  // a hand rail down each flight, on the right
  for (let q = 0; q < N; q++) { const d = FIRST + q * (FLIGHT + LEVEL), u = -WIDE / 2 + .22, at = (k: number, y: number): V3 => inDark(u, d + FLIGHT * k, darkGround(d + FLIGHT * k * .999 + .001) + y); s.tube([at(0, .95), at(1, .95)], .028, RIB, 6); for (const k of [.04, .5, .96]) s.tube([at(k, 0), at(k, .95)], .018, RIB, 5); }
  const lamp = (u: number, d: number, up: number, colour: V3, power: number, reach: number, cord: number): void => { const y = darkGround(d) + up, at = (h: number): V3 => inDark(u, d, y + h); s.tube([at(.12), at(cord)], .012, RIB, 4); s.tube([at(.06), at(.14)], .05, RIB, 8, true); s.tube([at(-.12), at(-.06), at(.02), at(.07)], .085, { scan: 'plain', tint: colour, glow: .9 }, 10, true); s.lamp({ at: at(-.2), colour, power, reach, kind: 'lamp' }); };
  lamp(.5, FIRST + 4 * 8 + 3 + 3.6, 4.1, PALE, 62, 24, 3.2); lamp(1.2, END - 1.9, 2.8, PALE, 75, 26, 4.4);
  // and two that are nearly gone, so that one finds the steps between them
  lamp(-.7, FIRST + 1 * 8 + 3 + 3.4, 4.3, DIM, 17, 15, 3); lamp(.9, FIRST + 7 * 8 + 3 + 1.2, 4.3, DIM, 14, 14, 3);
  // a hand lamp on the ground inside the gate: whoever comes in has just put it down
  s.at(inDark(1, 2.9), 20, () => { s.box([-.12, 0, -.12], [.12, .05, .12], RIB); s.box([-.075, .05, -.075], [.075, .27, .075], { scan: 'plain', tint: [1, .72, .38], glow: .9 }); s.box([-.12, .27, -.12], [.12, .31, .12], RIB); s.tube([[-.1, .3, 0], [-.07, .44, 0], [.07, .44, 0], [.1, .3, 0]], .008, RIB, 4); s.lamp({ at: [0, .75, 0], colour: WARM, power: 60, reach: 15, kind: 'lamp' }); });
}
