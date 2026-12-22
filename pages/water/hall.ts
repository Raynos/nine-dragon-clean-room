// The three rooms of src/kit/bouts/water.ts in the city's own stone and light: a flooded market hall at night, a pump pit that fills,
// and a passage that ends in a fall. Test grounds: not the city, and not a plan of it. The boxes are the rooms' own.
import { GOLD, PINK, TEAL, WARM, neonSign } from '../../src/look/parts/parts';
import { Shape, type Paint, type V3 } from '../../src/look/parts/shape';
import type { Turned } from '../../src/look/light/boxes';
import type { Yard } from '../../src/kit/bout';
import type { Ground, Spot } from '../screens/stage';

const STONE: Paint = { scan: 'concrete-stained', tint: [0.62, 0.66, 0.68], wet: 0.8, grime: 0.7 }, FLOOR: Paint = { scan: 'paving-granite', tint: [0.6, 0.62, 0.64], wet: 1, grime: 0.6 }, TILE: Paint = { scan: 'tile-worn', tint: [0.7, 0.78, 0.76], wet: 0.7, grime: 0.8 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.4, 0.4, 0.42], wet: 0.8, grime: 0.7 }, BLACK: Paint = { scan: 'metal-sheet', tint: [0.12, 0.12, 0.13], wet: 0.5, grime: 0.5 };
type RGB = readonly [number, number, number];

/** a lamp at knee height under a black shade: it lights the water, and nothing above a belt */
function low(s: Shape, x: number, z: number, colour: RGB = WARM, power = 7): void {
  s.tube([[x, 0, z], [x, 0.82, z]], 0.022, IRON); s.box([x - 0.24, 0.72, z - 0.24], [x + 0.24, 0.76, z + 0.24], BLACK, { bevel: 0.012 }); for (const [a, b, c, d] of [[-0.24, -0.24, 0.24, -0.225], [-0.24, 0.225, 0.24, 0.24], [-0.24, -0.24, -0.225, 0.24], [0.225, -0.24, 0.24, 0.24]]) s.box([x + a, 0.6, z + b], [x + c, 0.73, z + d], BLACK);
  s.box([x - 0.07, 0.6, z - 0.07], [x + 0.07, 0.71, z + 0.07], { scan: 'plain', tint: colour, glow: 0.7 }, { bevel: 0.03 }); s.lamp({ at: [x, 0.52, z], colour, power, reach: 6, kind: 'lamp' });
}
/** a caged lamp on a wall */
function caged(s: Shape, x: number, y: number, z: number, colour: RGB, power: number, reach = 9): void { s.box([x - 0.08, y - 0.14, z - 0.08], [x + 0.08, y + 0.14, z + 0.08], { scan: 'plain', tint: colour, glow: 0.75 }, { bevel: 0.04 }); s.box([x - 0.12, y + 0.14, z - 0.12], [x + 0.12, y + 0.2, z + 0.12], IRON); s.lamp({ at: [x, y - 0.1, z], colour, power, reach, kind: 'lamp' }); }

const SPOTS: Record<string, Record<string, Spot>> = {
  watch: { hall: { eye: [0.9, 1.75, 4.6], yaw: 6, pitch: -14, fov: 58 }, low: { eye: [-3.4, 0.55, 3.1], yaw: -46, pitch: -4, fov: 52 }, high: { eye: [0, 5.2, 5.6], yaw: 0, pitch: -44, fov: 56 } },
  river: { pit: { eye: [3.6, 3.1, 4.4], yaw: 22, pitch: -18, fov: 62 }, stair: { eye: [0.9, 1.5, -6.2], yaw: 5, pitch: 4, fov: 58 }, low: { eye: [-3.6, 1.5, 3.6], yaw: -26, pitch: -8, fov: 60 } },
  fall: { inside: { eye: [1.1, 1.7, 4.2], yaw: 7, pitch: 1, fov: 60 }, outside: { eye: [3.4, 1.5, -10.6], yaw: 153, pitch: 4, fov: 58 }, near: { eye: [1.3, 1.6, -0.6], yaw: 20, pitch: 0, fov: 60 } },
};

export function ground(room: string, yard: Yard, wetAt: () => number | null): Ground {
  const s = new Shape(), street = new Shape(), solids: Turned[] = yard.solids.map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz }));
  for (const b of yard.solids) {
    const lo: V3 = [b.x - b.hx, b.y - b.hy, b.z - b.hz], hi: V3 = [b.x + b.hx, b.y + b.hy, b.z + b.hz], flat = b.tone === 'floor' || b.tone === 'pass';
    if (b.hx < 0.2 && b.hz < 0.2) s.box(lo, hi, IRON, { bevel: 0.03 }); else s.box(lo, hi, flat ? FLOOR : room === 'fall' ? STONE : room === 'watch' ? TILE : STONE, { bevel: flat && b.hy < 1.8 && b.hy > 0.05 && b.hz < 0.3 ? 0.02 : 0 });
  }
  const more = (lo: V3, hi: V3, paint: Paint, bevel = 0): void => { s.box(lo, hi, paint, { bevel }); solids.push({ x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z: (lo[2] + hi[2]) / 2, hx: (hi[0] - lo[0]) / 2, hy: (hi[1] - lo[1]) / 2, hz: (hi[2] - lo[2]) / 2 }); };
  if (room === 'watch') {
    // roof, beams, and pillars outside the pool; one broken noodle sign, and lamps that light nothing above a belt
    more([-10.4, 5.2, -10.4], [10.4, 5.5, 10.4], STONE); for (const x of [-7.6, 7.6]) for (const z of [-7.6, -2.6, 2.6, 7.6]) more([x - 0.28, 0, z - 0.28], [x + 0.28, 5.2, z + 0.28], TILE, 0.04); for (const z of [-7.6, -2.6, 2.6, 7.6]) more([-10, 4.75, z - 0.2], [10, 5.2, z + 0.2], STONE);
    s.at([-2.2, 1.9, -9.8], 0, () => neonSign(s, '麵', { size: 1.5, colour: PINK, edge: TEAL, power: 22, glow: 0.9 })); for (const [x, z] of [[-6.4, -5.2], [6.4, -5.2], [-6.4, 0], [6.4, 0.4], [-6.2, 5.2], [6.2, 5.4], [0.4, -6.7]]) low(s, x, z);
    caged(s, 2.6, 4.4, 1.4, [0.72, 0.86, 1], 9, 8); // (one that still burns, high up: enough to see who he fights)
    for (const [x, z] of [[-8.9, -8.4], [8.8, -5], [-9, 3.8]]) { more([x - 0.7, 0, z - 0.45], [x + 0.7, 0.82, z + 0.45], { scan: 'wood-dark', tint: [0.6, 0.55, 0.5], wet: 0.8, grime: 0.8 }, 0.02); }
  } else if (room === 'river') {
    caged(s, -4.75, 3.2, -0.6, WARM, 16); caged(s, 4.75, 3.2, -6.4, WARM, 14); caged(s, 0, 6.6, -19.2, [0.75, 0.88, 1], 26, 14); for (const x of [-4.85, 4.85]) s.tube([[x, 2.7, 4.8], [x, 2.7, -11.8]], 0.11, IRON, 10); for (const z of [2.5, -3.5, -8.5]) s.tube([[-4.9, 0, z], [-4.9, 4, z]], 0.07, IRON);
    for (let i = 0; i < 5; i++) s.box([-1.5, 0.5 + i * 0.01, -12.38 - i * 0.001], [-1.42, 3.9, -12.36], IRON);
  } else {
    // the passage: bronze light from behind him; outside, night, and gold on the water that comes from the hall
    more([-6.4, 5.4, -3], [6.4, 5.8, 6.4], STONE); more([-6.4, 7.6, -4.4], [6.4, 8.4, -3], STONE); for (const x of [-2.9, 2.9]) { more([x - 0.3, 0, -3.02], [x + 0.3, 5.4, -2.4], { scan: 'metal-green', tint: [0.75, 0.55, 0.32], wet: 0.4, grime: 0.6 }, 0.05); caged(s, x * 0.86, 3.3, -2.2, GOLD, 26, 10); }
    for (const x of [-4.6, 4.6]) caged(s, x, 2.9, 2.6, WARM, 10); caged(s, -5.7, 2.6, -10.5, TEAL, 9, 8); caged(s, 5.7, 3.4, -13, PINK, 8, 8);
  }
  street.quad([-0.5, -0.7, 6], [0.5, -0.7, 6], [0.5, -0.7, 5], [-0.5, -0.7, 5], FLOOR); // (the floor that would mirror is under water here: only the water does)
  const sources = s.lamps.map((l) => ({ ...l, circuit: 1 }));
  return { shape: s, street, solids, sources, first: sources.length, spots: SPOTS[room], wetAt, districts: [{ id: 'room', streets: [{ circuit: 1, lo: [-30, -5, -40], hi: [30, 20, 30] }] }] };
}
