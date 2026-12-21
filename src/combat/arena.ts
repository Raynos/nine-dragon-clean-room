// The combat arena: one grey yard per foe family of the first slice, and a ring for each elite. Plain boxes,
// built to metrics.ts, with the things fights need: cover, balconies, ledges to drop from, a stair of two
// storeys, wet ground, and a perch with an anchor over every fight. `?arena=1` plays it; the tests soak it.
import type { Vec } from '../core/hook';
import type { PlaceGeo, Solid, Tone } from '../core/place';
import type { KindId } from '../foes/data';
import type { Den, DenFoe } from '../foes/dens';
import type { Box3 } from '../foes/nav';
import { M } from '../metrics';

export const FLOOR = 20;
export interface Arena { geo: PlaceGeo; dens: Den[]; wetAt(p: Vec): boolean; wet: Box3[]; bounds: Box3 }

const v = (x: number, y: number, z: number): Vec => ({ x, y: FLOOR + y, z });
const DEEP = -1.2;

/** every den at `level`: the arena is for feeling a fight at a level, not for walking a map of them */
export function buildArena(level = 1): Arena {
  const solids: Solid[] = [], geo: PlaceGeo = { solids, anchors: [], updrafts: [], labels: [], spawn: v(0, M.bodySkin, 30) };
  const block = (tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    solids.push({ tone, x: (x0 + x1) / 2, y: FLOOR + (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
  const hold = (id: string, at: Vec, land: Vec) => geo.anchors.push({ id, ...at, land });
  const label = (text: string, at: Vec) => geo.labels.push({ text, ...at });
  /** a deck on a solid tower with a hold on the side you hook from */
  const perch = (id: string, x: number, z: number, top: number, side: 1 | -1 = 1) => {
    block('pass', x - 1.6, x + 1.6, 0, top, z - 1.6, z + 1.6);
    hold(id, v(x, top + 0.2, z + side * 2.2), v(x, top, z + side * 0.4));
  };
  const dens: Den[] = [];
  const den = (id: string, name: string, a: [number, number], b: [number, number], foes: [KindId, Vec, Partial<DenFoe>?][], callAt?: Vec) =>
    dens.push({ id, name, level, box: { min: v(a[0], -1, a[1]), max: v(b[0], 10, b[1]) }, foes: foes.map(([kind, at, more]) => ({ kind, at, ...more })), callAt });

  const X = 37, Z0 = -58, Z1 = 37, H = 9;
  block('floor', -X, X, -2, 0, Z0, Z1);
  // the walls round it all
  block('wall', -X - 1, -X, 0, H, Z0, Z1); block('wall', X, X + 1, 0, H, Z0, Z1);
  block('wall', -X, X, 0, H, Z0 - 1, Z0); block('wall', -X, X, 0, H, Z1, Z1 + 1);
  // and between the yards, with wide mouths onto the street down the middle
  block('wall', -37, -20, 0, 6, 0.6, 1.4); block('wall', 20, 37, 0, 6, 0.6, 1.4);
  block('wall', -37, -26, 0, 6, -35.4, -34.6); block('wall', 26, 37, 0, 6, -35.4, -34.6);

  // ---------------------------------------------------------------- the toll yard: Golden Carp Boys
  block('wall', -37, -33, 0, 8, -30, -8);
  block('wall', -33, -30.4, 3.2, 3.6, -26, -12); // the balcony, high as a first floor
  block('wall', -33, -30.6, 0, 3.2, -26, -25.6); block('wall', -33, -30.6, 0, 3.2, -12.4, -12);
  hold('toll-balcony', v(-29.8, 3.8, -16), v(-31.6, 3.6, -16));
  hold('toll-balcony-2', v(-29.8, 3.8, -23), v(-31.6, 3.6, -23));
  perch('toll-perch', -14, -27, 5.5);
  block('wall', -25, -22.4, 0, 1.1, -14.6, -13.8); block('wall', -19.6, -18.8, 0, 1.1, -22, -19); block('wall', -13.6, -11, 0, 1.1, -12, -11.2);
  label('Golden Carp Boys', v(-20, 4.6, -5));
  den('toll', 'The toll yard', [-32.5, -31], [-11, -7], [
    ['cleaver_boy', v(-21, 0, -19)], ['cleaver_boy', v(-25, 0, -23)], ['runner', v(-18, 0, -25)],
    ['toll_shooter', v(-31, 3.6, -18), { perch: true, facing: Math.PI / 2 }],
  ], v(-28, 0, -31.5));

  // ---------------------------------------------------------------- the alleys: Painted Faces
  for (const [x0, x1, z0, z1] of [[13, 18, -32, -24], [13, 18, -19, -9], [23, 28, -32, -22], [23, 28, -17, -9], [33, 37, -32, -9]] as const) block('wall', x0, x1, 0, 6.5, z0, z1);
  block('wall', 18, 19, 4.6, 5, -16, -12); block('wall', 22, 23, 4.6, 5, -29, -25); block('wall', 28, 29, 4.6, 5, -15, -11); // ledges over the alleys
  hold('alley-roof', v(20.2, 6.7, -14), v(17, 6.5, -14));
  hold('alley-roof-2', v(20.8, 6.7, -27), v(24, 6.5, -27));
  label('Painted Faces', v(20.5, 4.6, -5));
  den('alleys', 'The alleys', [11, -33], [33, -7], [
    ['painted_knife', v(18.7, 5, -14), { perch: true, facing: Math.PI / 2 }], ['painted_knife', v(22.3, 5, -27), { perch: true, facing: -Math.PI / 2 }],
    ['rope_dart', v(20.5, 0, -30)], ['lantern_smoker', v(30.5, 0, -20)],
  ]);

  // ---------------------------------------------------------------- the stair: Neon Visors
  const tread = 0.5, rise = 0.25, flight = M.storeyHeight / rise;
  for (let i = 0; i < flight; i++) block('floor', 14, 20, 0, (i + 1) * rise, 24 - (i + 1) * tread, 24 - i * tread); // up, north
  const z1 = 24 - flight * tread; // 17
  block('floor', 14, 27, 0, M.storeyHeight, z1 - 5, z1); // the landing
  for (let i = 0; i < flight; i++) block('floor', 21, 27, 0, M.storeyHeight + (i + 1) * rise, z1 + i * tread, z1 + (i + 1) * tread); // back, south
  block('floor', 21, 33, 0, 2 * M.storeyHeight, 24, 30); // the landing above
  hold('stair-top', v(20.4, 2 * M.storeyHeight + 0.2, 27), v(22.4, 2 * M.storeyHeight, 27));
  hold('stair-landing', v(13.4, M.storeyHeight + 0.2, z1 - 2.5), v(15.4, M.storeyHeight, z1 - 2.5));
  label('Neon Visors', v(17, 6, 26));
  den('stair', 'The stairwell', [11, 8], [34, 31], [
    ['visor_blade', v(16, M.storeyHeight, z1 - 2)], ['visor_gunner', v(24, M.storeyHeight, z1 - 2)],
    ['visor_blade', v(21.4, 2 * M.storeyHeight, 25), { perch: true, facing: -Math.PI / 2 }], ['lookout', v(26, 2 * M.storeyHeight, 27)],
  ]);

  // ---------------------------------------------------------------- the yard of the dead: jiangshi
  for (const [x, z] of [[-30, 10], [-23, 18], [-30, 26], [-16, 10]]) block('wall', x - 1.2, x + 1.2, 0, 1, z - 0.5, z + 0.5);
  perch('yard-perch', -22, 28, 5);
  label('Jiangshi', v(-20, 4.6, 5));
  den('yard', 'The yard', [-36, 4], [-11, 34], [['hopper', v(-27, 0, 14)], ['hopper', v(-21, 0, 12)], ['hopper', v(-28, 0, 21)]]);

  // ---------------------------------------------------------------- three rings, one elite each
  const ring = (id: string, name: string, kind: KindId, x: number) => {
    perch(`${id}-perch`, x, -54, 5.5);
    block('wall', x - 8, x - 7, 0, 2.2, -47, -44); block('wall', x + 7, x + 8, 0, 2.2, -47, -44);
    label(name, v(x, 4.6, -36.5));
    den(id, name, [x - 9, -57], [x + 9, -39], [[kind, v(x, 0, -48)]]);
  };
  ring('pole', 'Red Pole', 'red_pole', -24);
  ring('mask', 'Red Mask', 'red_mask', 0);
  ring('hawk', 'Neon Hawk', 'neon_hawk', 24);

  const wet: Box3[] = [{ min: v(-28, DEEP, -27), max: v(-17, 0.6, -15) }, { min: v(-30, DEEP, 12), max: v(-20, 0.6, 22) }, { min: v(15, DEEP, z1 - 4.5), max: v(26, M.storeyHeight + 0.6, z1) }];
  const wetAt = (p: Vec) => wet.some((b) => p.x >= b.min.x && p.x <= b.max.x && p.y >= b.min.y && p.y <= b.max.y && p.z >= b.min.z && p.z <= b.max.z);
  return { geo, dens, wet, wetAt, bounds: { min: v(-X, -1, Z0), max: v(X, 10, Z1) } };
}
