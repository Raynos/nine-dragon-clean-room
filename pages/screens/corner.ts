// The ground the screens are tried on: a street with a square beside it that ends at a rail over a gorge, with the far wall
// a hundred metres off. A test ground: not the city, and not a plan of it. Thirty screens hang here, no two of one age.
import { ROOMS } from '../../src/look/parts/panes';
import { GOLD, PINK, RED, TEAL, WARM, arch, coveredBridge, neonSign, rail } from '../../src/look/parts/parts';
import { Shape, type Paint, type V3 } from '../../src/look/parts/shape';
import { BAY, dice, house, type Kind } from '../../src/look/stand/street';
import type { Turned } from '../../src/look/light/boxes';
import type { Source } from '../../src/look/light/light';
import type { District } from '../../src/look/light/power';
import { body } from '../../src/screens/bodies';
import { lampsOf, type Beam } from '../../src/screens/lamps';
import type { Screen } from '../../src/screens/screens';

export interface Spot { eye: V3; yaw: number; pitch: number; fov?: number }
type Box = readonly [V3, V3];
const solid = ([a, b]: Box): Turned => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: (b[0] - a[0]) / 2, hy: (b[1] - a[1]) / 2, hz: (b[2] - a[2]) / 2 });

const HALF = 5, END = -38.8, FAR = -132, LEFT = -22.6, IN = -9.6, BACK = -30;
/** the circuits: the street, the far wall, and the screens that somebody can switch off */
export const CIRCUIT = { street: 1, far: 2, wall: 10, cracked: 11, small: 12, over: 13 };

/** the sets in the mender's window: size, height, and how old */
const STACK: [x: number, y: number, wide: number, age: number][] = [[-1.55, 0.36, 0.62, 0.7], [-0.62, 0.42, 0.78, 0.4], [0.42, 0.38, 0.66, 0.9], [1.4, 0.42, 0.76, 0.55], [-1.45, 1.06, 0.66, 0.35], [-0.5, 1.12, 0.56, 1], [0.38, 1.06, 0.68, 0.6], [1.35, 1.12, 0.58, 0.25], [-1.0, 1.7, 0.6, 0.8], [0.0, 1.72, 0.7, 0.5], [1.0, 1.68, 0.56, 0.95]];

export const SCREENS: Screen[] = [
  { id: 'wall', kind: 'lamps', at: [-13.6, 9.3, -28.2], turn: 4, lean: 3, wide: 12, tall: 6.75, age: 0.42, dirt: 0.2, circuit: CIRCUIT.wall },
  { id: 'cracked', kind: 'set', at: [3.75, 2.75, -5.2], turn: -48, lean: 12, wide: 1.15, tall: 0.86, age: 0.85, dirt: 0.8, crack: 1, roll: 1, tint: [0.9, 1.05, 0.95], bright: 1.2, circuit: CIRCUIT.cracked },
  { id: 'counter', kind: 'set', at: [-4.55, 2.15, -5.0], turn: 58, lean: 9, wide: 0.52, tall: 0.39, age: 0.5, dirt: 0.5, tint: [1.08, 1, 0.86], bright: 1.15, circuit: CIRCUIT.small },
  ...STACK.map(([x, y, wide, age], i): Screen => ({ id: `mender-${i}`, kind: 'set', at: [-4.28, y + 0.12, -7.2 - x], turn: 90, wide: wide * 0.72, tall: wide * 0.54, age, dirt: 0.25 + (i % 3) * 0.2, roll: i === 5 ? 0.6 : 0, tint: ([[1, 1, 1], [1.1, 0.98, 0.85], [0.88, 1, 1.12], [1, 0.9, 0.95], [0.92, 1.08, 0.94]] as V3[])[i % 5], circuit: CIRCUIT.small })),
  { id: 'over', kind: 'lamps', at: [3.5, 6.1, -17], turn: -8, wide: 1.9, tall: 3.1, age: 0.75, dirt: 0.4, tint: [1.05, 1, 0.92], circuit: CIRCUIT.over },
  { id: 'tea', kind: 'panel', at: [4.55, 2.55, -11.5], turn: -62, lean: 8, wide: 1.35, tall: 0.76, age: 0.1, dirt: 0.2, circuit: CIRCUIT.street },
  { id: 'square', kind: 'lamps', at: [LEFT + 1.4, 6.8, -19], turn: 90, wide: 3.6, tall: 2.1, age: 0.95, dirt: 0.7, tint: [0.95, 1, 1.1], circuit: CIRCUIT.over },
  { id: 'corner', kind: 'panel', at: [-4.4, 3.35, -9.0], turn: 24, lean: 10, wide: 1.7, tall: 0.96, age: 0.3, dirt: 0.45, tint: [1, 0.96, 0.9], circuit: CIRCUIT.street },
  { id: 'barber', kind: 'set', at: [4.62, 2.5, -20.5], turn: -58, lean: 8, wide: 0.6, tall: 0.45, age: 0.6, dirt: 0.5, circuit: CIRCUIT.street },
  { id: 'gate', kind: 'panel', at: [-4.5, 3.0, -33.5], turn: 60, lean: 8, wide: 1.5, tall: 0.85, age: 0.2, dirt: 0.3, circuit: CIRCUIT.street },
  { id: 'home-1', kind: 'set', at: [4.2, 5.9, -9.1], turn: -70, wide: 0.55, tall: 0.41, age: 0.7, dirt: 0.3, circuit: CIRCUIT.street },
  { id: 'home-2', kind: 'set', at: [-4.1, 8.9, -3.0], turn: 64, wide: 0.55, tall: 0.41, age: 0.4, dirt: 0.3, circuit: CIRCUIT.street },
  { id: 'far-1', kind: 'lamps', at: [-5.5, 25, FAR + 2.2], turn: 0, wide: 13, tall: 7.3, age: 0.5, dirt: 0.3, circuit: CIRCUIT.far },
  { id: 'far-2', kind: 'lamps', at: [9.5, 7, FAR + 2.2], turn: -4, wide: 7, tall: 4, age: 0.8, dirt: 0.5, tint: [0.9, 1, 1.12], circuit: CIRCUIT.far },
  { id: 'far-3', kind: 'lamps', at: [-15.5, 4, FAR + 2.2], turn: 6, wide: 4.4, tall: 6.4, age: 0.6, dirt: 0.4, tint: [1.08, 1, 0.9], circuit: CIRCUIT.far },
  { id: 'far-4', kind: 'lamps', at: [6.5, 36, FAR + 2.2], turn: -3, wide: 6, tall: 3.4, age: 0.3, dirt: 0.3, circuit: CIRCUIT.far },
  { id: 'far-6', kind: 'lamps', at: [1.5, -9, FAR + 2.2], turn: 0, wide: 5.4, tall: 3, age: 0.7, dirt: 0.5, circuit: CIRCUIT.far },
  { id: 'stall', kind: 'set', at: [4.5, 2.35, -26.5], turn: -60, lean: 10, wide: 0.7, tall: 0.52, age: 0.8, dirt: 0.6, roll: 0.35, tint: [1.1, 0.95, 0.9], circuit: CIRCUIT.street },
  { id: 'back-shop', kind: 'panel', at: [-19.2, 3.1, -28.9], turn: 12, lean: 8, wide: 1.4, tall: 0.79, age: 0.4, dirt: 0.4, circuit: CIRCUIT.street },
  { id: 'far-5', kind: 'lamps', at: [-20, 32, FAR + 2.2], turn: 5, wide: 8, tall: 4.5, age: 0.9, dirt: 0.5, circuit: CIRCUIT.far },
];

export interface Corner { shape: Shape; street: Shape; solids: Turned[]; sources: Source[]; /** the screens' lamps are the last ones */ first: number; beams: Beam[]; districts: District[]; spots: Record<string, Spot> }

/** the far side: a wall of homes, each a box of its own, and nothing that can be reached */
function farSide(s: Shape): void {
  const r = dice(5), skins: Paint[] = [['concrete-stained', [0.5, 0.54, 0.6]], ['plaster-mossy', [0.44, 0.5, 0.5]], ['concrete-dark', [0.8, 0.85, 0.95]], ['metal-sheet', [0.4, 0.42, 0.46]]].map(([scan, tint]) => ({ scan, tint, wet: 0.6, grime: 1 }) as unknown as Paint);
  s.quad([-150, -60, 0], [150, -60, 0], [150, 62, 0], [-150, 62, 0], skins[2]);
  for (let y = -40; y < 58; y += 2.9) for (let x = -68; x < 60; x += 3.4) {
    if (r() < 0.12) continue; const out = 0.3 + r() * 1.3, w = 2.6 + r() * 0.7, h = 2.3 + r() * 0.4; s.box([x, y, 0], [x + w, y + h, out], skins[Math.floor(r() * 4)], { skip: 'z' });
    const n = r() < 0.5 ? 1 : 2; for (let i = 0; i < n; i++) s.pane({ at: [x + 0.3 + i * w / 2, y + 0.7, out + 0.02], wide: 0.7 + r() * 0.5, tall: 1 + r() * 0.3, room: Math.floor(r() * 8), lit: r() < 0.62 ? 0.5 + r() * 0.9 : 0 });
    if (r() < 0.05) { const c = [PINK, RED, TEAL, GOLD][Math.floor(r() * 4)]; s.box([x + 0.4, y + 0.3, out + 0.3], [x + 0.9, y + 2.4, out + 0.4], { scan: 'plain', tint: c, glow: 0.12 }); s.lamp({ at: [x + 0.6, y + 1.3, out + 1.4], colour: c, power: 16, reach: 9, kind: 'sign' }); }
    else if (r() < 0.09) s.lamp({ at: [x + 1.2, y + 1.6, out + 1], colour: WARM, power: 9, reach: 8, kind: 'room' });
  }
}

export function corner(): Corner {
  const s = new Shape(), street = new Shape(), high = 3.7 + 5 * 2.95, rich = { rich: true };
  const a: Kind[] = ['shop', 'shut', 'shop', 'blank'], right: Kind[] = ['closed', 'shop', 'shop', 'open', 'shop', 'shop', 'shut', 'shop', 'open', 'shop', 'shop'];
  s.at([-HALF, 0, 8], 90, () => house(s, 4, 4, 21, a, rich)); s.at([HALF, 0, END], -90, () => house(s, 11, 5, 34, [...right].reverse(), rich));
  s.at([-HALF, 0, IN], 180, () => house(s, 4, 4, 9, ['blank', 'shop', 'shut', 'blank'])); s.at([LEFT, 0, IN + BAY * 0.2], 90, () => house(s, 5, 5, 45, ['blank', 'shop', 'open', 'shop', 'blank']));
  s.at([LEFT, 0, BACK], 0, () => house(s, 4, 5, 3, ['shop', 'open', 'shop', 'blank'])); s.at([-HALF, 0, BACK], 90, () => house(s, 2, 5, 17, ['blank', 'shop'], rich));
  s.at([0, -2, FAR], 0, () => farSide(s));
  const deck: Paint = { scan: 'paving-slabs', tint: [0.62, 0.64, 0.7], wet: 1, grime: 0.55 };
  street.quad([-HALF - 0.8, 0, 12], [HALF + 0.8, 0, 12], [HALF + 0.8, 0, END], [-HALF - 0.8, 0, END], deck); street.quad([LEFT - 0.8, 0, IN + 0.8], [-HALF - 0.8, 0, IN + 0.8], [-HALF - 0.8, 0, BACK - 0.8], [LEFT - 0.8, 0, BACK - 0.8], deck);
  s.box([-HALF, -1.2, END - 0.35], [HALF, 0.02, END], { scan: 'concrete-stained', tint: [0.5, 0.52, 0.56], wet: 0.9, grime: 1 }); rail(s, [[-HALF, 0, END + 0.2], [HALF, 0, END + 0.2]]);
  s.at([0, 8, -84], 0, () => coveredBridge(s, { long: 70, wide: 3, seed: 4 })); s.at([0, -9, -66], 0, () => arch(s, { span: 60, rise: 7, deep: 3, foot: 0.8 }));
  for (let x = -24; x <= 24; x += 8) s.lamp({ at: [x, 9.8, -84], colour: WARM, power: 20, reach: 9, kind: 'lamp' });
  // the mender's window: a shelf of sets that all show the same man
  s.at([-HALF, 0, -7.2], 90, () => { s.box([-2, 0, 0], [2, 0.12, 0.95], { scan: 'wood-dark', tint: [0.9, 0.7, 0.55], wet: 0.3 }, { bevel: 0.01 }); for (const y of [0.76, 1.42]) s.box([-2, y - 0.035, 0], [2, y, 0.62], { scan: 'wood-dark', tint: [0.9, 0.7, 0.55], wet: 0.3 }); s.box([-2.05, 0, 0], [-1.97, 2.35, 0.9], { scan: 'wood-dark', tint: [0.8, 0.6, 0.5] }); s.box([1.97, 0, 0], [2.05, 2.35, 0.9], { scan: 'wood-dark', tint: [0.8, 0.6, 0.5] }); s.box([-2.05, 2.3, 0], [2.05, 2.38, 1.05], { scan: 'roof-tin', tint: [0.8, 0.9, 1], wet: 1 }); s.lamp({ at: [0.3, 2.1, 1.0], colour: WARM, power: 5, reach: 4, kind: 'lamp' }); s.box([0.1, 2.24, 0.5], [0.5, 2.29, 0.62], { scan: 'plain', tint: WARM, glow: 0.4 }); s.at([-0.8, 2.75, 0.3], 0, () => { neonSign(s, '電器', { size: 0.62, colour: TEAL, edge: TEAL, power: 6 }); }); });
  for (const q of SCREENS) body(s, q, { shelf: q.kind !== 'lamps' && !q.id.startsWith('mender'), aerial: q.id === 'counter' || q.id === 'home-1' || q.id === 'mender-9' || q.id === 'mender-10', wood: q.id.startsWith('mender') ? q.at[1] > 1 : q.id === 'counter' });
  void ROOMS;

  const B: Box[] = [
    [[LEFT, -2, END], [HALF, -0.05, 14]],
    // (shops are open and 2.4 m deep: the wall stands behind them and closes over them)
    [[HALF + 2.4, 0, END], [HALF + 14, high, 14]], [[HALF + 0.1, 3.3, END], [HALF + 2.4, high, 14]],
    [[LEFT + 2, 0, IN + 2.4], [-HALF - 2.4, high, 14]], [[LEFT, 3.3, IN + 0.1], [-HALF - 0.1, high, 14]],
    [[LEFT - 14, 0, END], [LEFT - 2.4, high, 14]], [[LEFT - 2.4, 3.3, END], [LEFT - 0.1, high, 14]],
    [[LEFT, 0, END], [-HALF - 2.4, high, BACK - 2.4]], [[LEFT, 3.3, END], [-HALF - 0.1, high, BACK - 0.1]],
    [[-60, -70, FAR - 10], [60, 60, FAR + 1]], [[-35, 7.6, -85.6], [35, 11, -82.4]],
    // the wall of lamps itself stands in the light's way
    [[-19.8, 5.6, -29.2], [-7.4, 13, -28.6]],
  ];
  const lamps = s.lamps.map((l): Source => ({ ...l, circuit: l.at[2] < END - 5 ? CIRCUIT.far : CIRCUIT.street })), mine = lampsOf(SCREENS);
  return { shape: s, street, solids: B.map(solid), sources: [...lamps, ...mine.sources], first: lamps.length, beams: mine.beams,
    districts: [{ id: 'street', streets: [{ circuit: CIRCUIT.street, lo: [LEFT - 5, -3, END], hi: [30, 30, 14] }] }, { id: 'far', streets: [{ circuit: CIRCUIT.far, lo: [-60, -70, FAR - 5], hi: [60, 60, END - 6] }] }],
    spots: {
      corner: { eye: [3.0, 1.65, -0.4], yaw: 17, pitch: 9, fov: 70 }, cracked: { eye: [1.6, 1.75, -2.2], yaw: -36, pitch: 14, fov: 52 }, counter: { eye: [-2.4, 1.65, 0.6], yaw: 52, pitch: 9, fov: 50 }, mender: { eye: [-1.4, 1.5, -5.9], yaw: 66, pitch: -4, fov: 60 },
      wall: { eye: [-9.5, 1.65, -14], yaw: 17, pitch: 22, fov: 66 }, gorge: { eye: [0.6, 1.7, -35.5], yaw: 1, pitch: 6, fov: 50 }, square: { eye: [-6.4, 1.65, -11.5], yaw: 30, pitch: 12, fov: 74 },
    } };
}
