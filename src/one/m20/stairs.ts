// Mission 20: the stair up the outside of the New Tower, at eleven at night, in the rain. Between its landings there are windows without glass, and at each he looks
// out over the valley (hill.ts) while the city says yes.
//
//   flight, window, flight, FIRST landing (two seniors), flight, window, flight, SECOND landing (nine students), and the door to the roof
//
// It goes up towards -z; the valley is on +x. A place of this mission's own.
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Paint } from '../../look/parts/shape';
import { Set4 } from '../../look/hall/build';
import { hillside, type Hill } from './hill';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const STEP = { n: 16, rise: 0.17, run: 0.3 } as const, UP = STEP.n * STEP.rise, LONG = STEP.n * STEP.run;
/** every level of it, from its foot: where it begins and ends along z, and how high it lies */
export const STAIR = ((): { foot: Level; first: Level; landing: Level; second: Level; top: Level } => { let z = 6, y = 0; const level = (long: number): Level => { const l = { z0: z, z1: z - long, y }; z -= long + LONG; y += UP; return l; }; return { foot: level(6), first: level(5), landing: level(12), second: level(5), top: level(11) }; })();
interface Level { z0: number; z1: number; y: number }
export const WIDE = { flight: 1.9, window: 2.6, landing: 4.6 } as const;
/** where he stands and looks out */
export const looks = (l: Level): Vec => V(WIDE.window - 0.8, l.y, (l.z0 + l.z1) / 2);
/** the water on the first landing: an inch of rain (m) */
export const WATER = 0.025;
const STONE: Paint = { scan: 'concrete-plain', tint: [0.46, 0.45, 0.43], wet: 0.55, grime: 0.35 }, WALL: Paint = { scan: 'concrete-plain', tint: [0.55, 0.52, 0.47], wet: 0.25, grime: 0.3 }, RAIL: Paint = { scan: 'plain', tint: [0.2, 0.14, 0.08], metal: 0.7, wet: 0.5, grime: 0.3 }, WARM = [1, 0.72, 0.42] as const;
/** Rain, but the cloud over it is not the violet one of a lit city: this one is switching itself off. And thin air, or the haze hides the hill he has come up here to see */
export const WEATHER = { clock: 23.9, rain: 0.45, open: 0.1, faces: 0.8 } as const;
const made: { hill: Hill | null } = { hill: null };
export const hillOf = (): Hill => made.hill!;
/** what the beats of the stair mean by it: in the city that is the city (city.ts) */ export const setsHill = (h: Hill): void => { made.hill = h; };

/** the stair itself, drawn and solid, with nothing round it */
export function flights(s: Set4): void {
  const { foot, first, landing, second, top } = STAIR, T = 0.3, high = 3.3;
  // ---- the floors; under each its own thickness, so that one sees it from the flight below
  for (const [l, w] of [[foot, WIDE.window], [first, WIDE.window], [landing, WIDE.landing], [second, WIDE.window], [top, WIDE.landing]] as const) s.floor(-w, w, l.y, l.z1, l.z0, STONE, 0.4, { wet: l === landing });
  // ---- the flights: a wall on the tower's side, a wall with a hand rail on the other, a sloped roof of steps over them
  for (const l of [foot, first, landing, second]) { const z = l.z1, w = WIDE.flight; s.stair(-w, w, l.y, z, -1, STEP.n, STEP.rise, STEP.run, STONE); for (const e of [-1, 1]) s.box(Math.min(e * w, e * (w + T)), Math.max(e * w, e * (w + T)), l.y - 1, l.y + UP + high, z - LONG, z, WALL);
    for (let i = 0; i < 4; i++) { const a = z - (i * LONG) / 4, b = z - ((i + 1) * LONG) / 4, y = l.y + high + ((i + 1) * UP) / 4 - 0.4; s.box(-w - T, w + T, y, y + 0.25, b, a, WALL); } s.shape.tube([[w - 0.1, l.y + 0.95, z], [w - 0.1, l.y + UP + 0.95, z - LONG]], 0.035, RAIL, 10, true); s.lamp([-w + 0.12, l.y + UP / 2 + 2.3, z - LONG / 2], WARM, 26, 7); }
  // ---- the foot, and the two windows: closed towards the tower, open over a sill towards the valley
  for (const l of [foot, first, second]) { const w = WIDE.window, mid = (l.z0 + l.z1) / 2; s.box(-w - T, -w, l.y - 1, l.y + high, l.z1, l.z0, WALL); s.box(-w - T, w + T, l.y + high, l.y + high + 0.3, l.z1, l.z0, WALL); for (const z of [l.z0, l.z1]) for (const e of [-1, 1]) s.box(Math.min(e * WIDE.flight, e * (w + T)), Math.max(e * WIDE.flight, e * (w + T)), l.y - 1, l.y + high, z - 0.12, z + 0.12, WALL);
    s.box(w, w + T, l.y - 1, l.y + 0.92, l.z1, l.z0, WALL); s.box(w - 0.06, w + T + 0.08, l.y + 0.92, l.y + 1, l.z1, l.z0, RAIL, { bevel: 0.02 }); s.box(w, w + T, l.y + 2.75, l.y + high, l.z1, l.z0, WALL); s.lamp([-w + 0.14, l.y + 2.4, mid], WARM, 20, 6.5); }
  s.box(-WIDE.window - T, WIDE.window + T, -1, high, foot.z0, foot.z0 + T, WALL);
  // ---- the landings lie open to the sky; a low wall on the valley's side, and the first is full of rain up to its sill
  for (const l of [landing, top]) { const w = WIDE.landing; s.box(-w - T, -w, l.y - 1, l.y + 5.2, l.z1, l.z0, WALL); s.box(w, w + T, l.y - 1, l.y + 0.95, l.z1, l.z0, WALL); s.box(w - 0.06, w + T + 0.08, l.y + 0.95, l.y + 1.04, l.z1, l.z0, RAIL, { bevel: 0.02 });
    for (const z of [l.z0, l.z1]) for (const e of [-1, 1]) s.box(Math.min(e * WIDE.flight, e * (w + T)), Math.max(e * WIDE.flight, e * (w + T)), l.y - 1, l.y + 3.6, z - 0.15, z + 0.15, WALL); for (const z of [l.z0 - 2.6, l.z1 + 2.6]) s.lamp([-w + 0.16, l.y + 2.7, z], WARM, 26, 10); }
  // ---- the door to the roof, and what he comes in by
  const end = top.z1; s.box(-WIDE.flight, -0.75, top.y, top.y + 3.6, end - 0.15, end + 0.15, WALL); s.box(0.75, WIDE.flight, top.y, top.y + 3.6, end - 0.15, end + 0.15, WALL); s.box(-0.75, 0.75, top.y + 2.3, top.y + 3.6, end - 0.15, end + 0.15, WALL); s.box(-0.75, 0.75, top.y, top.y + 2.3, end - 0.1, end + 0.02, RAIL, { bevel: 0.02 });
}
const mark = (x: number, y: number, z: number, facing = Math.PI): Mark => ({ at: V(x, y + 0.02, z), facing });
export const STAIR_MARKS: Readonly<Record<string, Mark>> = ((): Record<string, Mark> => { const { foot, first, landing, second, top } = STAIR; return { start: mark(0, foot.y, foot.z0 - 1.2), window: mark(looks(first).x, first.y, looks(first).z, Math.PI / 2), landing: mark(0, landing.y, landing.z0 - 1), 'landing-end': mark(0, landing.y, landing.z1 + 1), window2: mark(looks(second).x, second.y, looks(second).z, Math.PI / 2), top: mark(0, top.y, top.z0 - 1), door: mark(0, top.y, top.z1 + 1) }; })();
export const stairs: BuildPlace = () => {
  const s = new Set4(), { foot, landing, top } = STAIR; flights(s); const hill = (made.hill = hillside(V(0, 0, STAIR.landing.z0 + 4)));
  return {
    look: { shapes: { all: s.shape } }, ground: { solids: s.solids }, solids: s.light, lamps: s.shape.lamps, wet: landing.y + WATER, things: hill.things, lights: WEATHER, gone: -9,
    marks: { ...STAIR_MARKS },
    box: { min: V(-6, -1, top.z1), max: V(6, top.y + 2, foot.z0) },
  };
};
