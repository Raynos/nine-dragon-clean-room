// Mrs Yiu's platform, standing at the first street: eight by eight metres of boards inside the four guides, and the gangway to it from the crooked bridge.
// What moves on it (chains, lever, counterweight) is her fight's (src/foes/bosses/yiu-rig.ts). Metres from the middle of the tower, as all of The Well.
import type { Solid } from '../../core/place';
import { WARM, lantern, rail } from '../../look/parts/parts';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import type { Set4 } from './own';
import { CROOKED } from './where';

type At = readonly [x: number, z: number];
/** half the platform; how thick it is; the gangway from the bridge's middle line to the platform's side, and half its width; from the bridge's middle line to its edge */
export const PLATFORM = { half: 4, thick: 0.3, from: [-6, 12] as At, to: [-1.2, 4] as At, wide: 1, bridge: 1.25, high: 1.12 } as const;
const OVER = 7, { half, thick, from, to, wide } = PLATFORM, long = Math.hypot(to[0] - from[0], to[1] - from[1]);
/** along the gangway, and to its right */
const ALONG: At = [(to[0] - from[0]) / long, (to[1] - from[1]) / long], RIGHT: At = [-ALONG[1], ALONG[0]], TURN = Math.atan2(ALONG[0], ALONG[1]);
const way = (d: number, by: number): At => [from[0] + ALONG[0] * d + RIGHT[0] * by, from[1] + ALONG[1] * d + RIGHT[1] * by];
/** the gangway's two sides, each from the bridge's edge to the platform's */
const SIDES = [-1, 1].map((side) => { const a = way(PLATFORM.bridge, side * wide), z = half + 0.06, k = (z - a[1]) / ALONG[1]; return { a, b: [a[0] + ALONG[0] * k, z] as At, out: [RIGHT[0] * side, RIGHT[1] * side] as At }; });
const LAND = SIDES.map(({ b }) => b[0]).sort((a, b) => a - b) as [number, number];
/** where one goes over an edge: a line, and which way the drop lies */
export const DROPS: readonly { a: At; b: At; out: At; /** nothing stands there: the side where the counterweight passes */ open?: true }[] = [
  ...SIDES, { a: [-half, half], b: [LAND[0], half], out: [0, 1] }, { a: [LAND[1], half], b: [half, half], out: [0, 1] },
  { a: [-half, -half], b: [half, -half], out: [0, -1] }, { a: [half, -half], b: [half, half], out: [1, 0] }, { a: [-half, -half], b: [-half, half], out: [-1, 0], open: true },
];
/** An iron plate over the joint at each end of the crooked bridge. The city leaves a gap there as wide as a foot: he steps over it, but no way on foot led across, and from here the arrow went down the shaft */
export const JOINT = { back: 1.3, on: 0.9, wide: 1.1, thick: 0.03, top: 0.014 } as const;
const JOINTS = ([[0, 1], [-1, -2]] as const).map(([i, k]) => { const a = CROOKED.at(i)!, b = CROOKED.at(k)!; return { at: a, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; });
const turned = (yaw: number) => ({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });
/** a thin box over that line, whose own +z is the drop's side */
const over = ({ a, b, out }: (typeof DROPS)[number], low: number, high: number, thin: number): Omit<Solid, 'tone'> => ({ x: (a[0] + b[0]) / 2, y: (low + high) / 2, z: (a[1] + b[1]) / 2, hx: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 0.05, hy: (high - low) / 2, hz: thin, rot: turned(Math.atan2(out[0], out[1])) });
export function liftSolids(): Solid[] {
  const deck = PLATFORM.bridge - 0.1, end = (SIDES[0]!.b[1] - from[1]) / ALONG[1] + 0.9, mid = way((deck + end) / 2, 0), { back, on, wide: broad, thick: thin, top } = JOINT, mean = (on - back) / 2;
  return [
    ...JOINTS.map(({ at, yaw }): Solid => ({ x: at[0] + Math.sin(yaw) * mean, y: top - thin / 2, z: at[1] + Math.cos(yaw) * mean, hx: broad, hy: thin / 2, hz: (on + back) / 2, rot: turned(yaw), tone: 'floor', floor: 'metal' })),
    { x: 0, y: -thick / 2, z: 0, hx: half, hy: thick / 2, hz: half, tone: 'floor', floor: 'wood' }, { x: mid[0], y: -0.075, z: mid[1], hx: wide, hy: 0.07, hz: (end - deck) / 2, rot: turned(TURN), tone: 'floor', floor: 'wood' },
    // (a rail or a chain he can stand at; and over it what nobody sees, so that a jump does not end in the depth)
    ...DROPS.flatMap((d): Solid[] => [...(d.open ? [] : [{ ...over(d, 0, PLATFORM.high, 0.05), tone: 'wall' } as Solid]), { ...over(d, d.open ? 0 : PLATFORM.high, OVER, 0.06), tone: 'wall', edge: 1 }]),
  ];
}
const IRON: Paint = { ...P.iron, tint: [0.42, 0.4, 0.4] }, LEAD: Paint = { scan: 'metal-flaking', tint: [0.92, 0.46, 0.34], grime: 0.75, wet: 0.35 }, BOARDS: Paint = { ...P.planks, tint: [0.66, 0.54, 0.42] }, WORN: Paint = { ...P.planks, tint: [0.8, 0.68, 0.54] };
export function lift(s: Set4): void {
  const { shape } = s, n = 20, w = (2 * half - 0.3) / n;
  // the boards, paler where one walks from the gangway to the middle, in a frame of iron on four beams
  for (let k = 0; k < n; k++) { const x = -half + 0.15 + k * w; shape.box([x + 0.008, -0.07, -half + 0.12], [x + w - 0.008, 0, half - 0.12], Math.abs(x + 1) < 1.5 ? WORN : BOARDS, { bevel: 0.006 }); }
  for (const q of [-1, 1]) { shape.box([Math.min(q * half, q * (half - 0.15)), -thick, -half], [Math.max(q * half, q * (half - 0.15)), 0.02, half], LEAD, { bevel: 0.012 }); shape.box([-half, -thick, Math.min(q * half, q * (half - 0.12))], [half, 0.02, Math.max(q * half, q * (half - 0.12))], LEAD, { bevel: 0.012 }); shape.box([-half + 0.15, -thick - 0.06, q * 1.4 - 0.09], [half - 0.15, -0.07, q * 1.4 + 0.09], IRON); }
  // at each corner a post for the chains, and the shoe that runs on its guide
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const a = x * (half - 0.1), b = z * (half - 0.1); shape.box([a - 0.07, -thick, b - 0.07], [a + 0.07, PLATFORM.high + 0.06, b + 0.07], LEAD, { bevel: 0.012 }); shape.tube([[a, 0.72, b], [x * 4.66, 0.72, z * 4.66]], 0.05, IRON, 6); shape.box([x * 4.7 - 0.1, 0.56, z * 4.7 - 0.1], [x * 4.7 + 0.1, 0.88, z * 4.7 + 0.1], IRON, { bevel: 0.02 }); }
  // the open side: a yellow edge, rubbed off where people have stood
  for (let k = 0; k < 9; k++) shape.box([-half + 0.16, 0.001, -half + 0.35 + k * 0.84], [-half + 0.34, 0.006, -half + 0.35 + k * 0.84 + (k === 4 || k === 5 ? 0.3 : 0.62)], { scan: 'plain', tint: [0.72, 0.5, 0.08], grime: 0.6 });
  // the gangway: boards across two beams, a rail on each side, a plate where it lies on the platform, and a lantern at its foot
  const high = (p: At, y = 0): V3 => [p[0], y, p[1]], end = (SIDES[0]!.b[1] - from[1]) / ALONG[1], deg = (TURN * 180) / Math.PI;
  shape.at([from[0], 0, from[1]], deg, () => { for (const x of [-0.7, 0.7]) shape.box([x - 0.06, -0.24, PLATFORM.bridge - 0.2], [x + 0.06, -0.06, end - 0.1], IRON); const m = Math.floor((end - 0.4 - PLATFORM.bridge) / 0.24); for (let k = 0; k < m; k++) { const z = PLATFORM.bridge - 0.1 + k * 0.24; shape.box([-wide, -0.06, z], [wide, -0.004, z + 0.225], k % 5 === 2 ? WORN : BOARDS, { bevel: 0.005 }); } });
  shape.box([LAND[0] + 0.05, -0.02, half - 0.25], [LAND[1] - 0.05, 0.014, half + 0.42], IRON, { bevel: 0.006 });
  for (const { at, yaw } of JOINTS) shape.at([at[0], 0, at[1]], (yaw * 180) / Math.PI, () => { shape.box([-JOINT.wide, JOINT.top - JOINT.thick, -JOINT.back], [JOINT.wide, JOINT.top, JOINT.on], IRON, { bevel: 0.006 }); });
  for (const { a, b } of SIDES) rail(shape, [high(a), high(b)]);
  const [lx, lz] = way(PLATFORM.bridge + 0.1, wide + 0.12); shape.tube([[lx, 0, lz], [lx, 2.3, lz], [lx + 0.3, 2.45, lz]], 0.03, IRON, 6); shape.at([lx + 0.3, 2.12, lz], 0, () => { lantern(shape, { size: 0.26, colour: [1, 0.42, 0.14] }); }); shape.lamp({ at: [lx + 0.3, 1.95, lz], colour: WARM, power: 14, reach: 7, kind: 'lamp' });
  // a work lamp on the corner post of the open side, turned to where the counterweight comes past: he has to see it come
  const [px, pz] = [-half + 0.1, half - 0.1]; shape.tube([[px, 1.1, pz], [px, 2.75, pz], [px - 0.35, 2.95, pz - 0.7]], 0.03, IRON, 6); shape.at([px - 0.35, 2.62, pz - 0.7], 0, () => { lantern(shape, { size: 0.26, colour: [1, 0.42, 0.14] }); }); shape.lamp({ at: [px - 0.5, 2.45, pz - 0.9], colour: WARM, power: 18, reach: 8, kind: 'lamp' });
  // Mrs Yiu's own light, or she and her lever drown in the dark behind them. Over the lever, which stands at (.52, -2.59) (YiuRig, src/zone/open/yiu.ts), a shaded lamp on a bent iron; and low at
  // her back, outside the chains, a second one, whose hood hides it from the lens and lets it draw her shoulders and her hook from behind
  const back = -half - 0.12, bulb: Paint = { scan: 'plain', tint: WARM, glow: 0.8 };
  shape.tube([[1.5, -0.26, back], [1.5, 2.55, back], [1.32, 2.86, back + 0.22], [0.85, 2.96, back + 0.95]], 0.034, IRON, 7); shape.box([1.4, 0.5, back - 0.02], [1.6, 0.62, back + 0.14], IRON); shape.tube([[0.85, 2.97, back + 0.95], [0.85, 2.74, back + 0.95]], 0.014, IRON, 5);
  shape.at([0.85, 2.74, back + 0.95], 0, () => { shape.tube([[0, 0.02, 0], [0, -0.04, 0]], 0.08, IRON, 12, true); for (let k = 0; k < 4; k++) shape.tube([[0, -0.03 - k * 0.028, 0], [0, -0.062 - k * 0.028, 0]], 0.1 + k * 0.045, LEAD, 16, true); shape.box([-0.055, -0.21, -0.055], [0.055, -0.12, 0.055], bulb, { bevel: 0.02 }); });
  shape.lamp({ at: [0.72, 2.38, back + 1.05], colour: WARM, power: 26, reach: 6.5, kind: 'lamp' });
  shape.tube([[-0.75, -0.26, back], [-0.75, 1.72, back]], 0.03, IRON, 6); shape.box([-0.95, 1.62, back + 0.05], [-0.55, 1.98, back + 0.08], P.black, { bevel: 0.01 }); shape.box([-0.97, 1.96, back - 0.16], [-0.53, 2, back + 0.1], P.black, { bevel: 0.01 }); shape.box([-0.82, 1.72, back - 0.08], [-0.68, 1.86, back + 0.02], bulb, { bevel: 0.02 });
  shape.lamp({ at: [-0.75, 1.95, back + 0.25], colour: WARM, power: 16, reach: 4.5, kind: 'lamp' });
  s.solids.push(...liftSolids());
}
