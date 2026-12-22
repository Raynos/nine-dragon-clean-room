// Leaves on the parts page (row L12): walls, a house's corner and a ledge at the distances the sunny street has them, in its
// morning sun. ?side=today shows what stood there before, in the same places; ?side=bad the cheap far ones of those, close by, for
// the judges to refuse; ?side=none nothing, for the clock. ?spot=pots, bush, wall, far, all
import { Green } from '../../src/look/green/green';
import { bougainvillea, climber, leafPot } from '../../src/look/green/plants';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { p } from '../../src/look/things/make';
import * as K from '../../src/look/things/market';
import type { Shown } from './places';

export function green(ask: URLSearchParams): Shown {
  const side = ask.get('side') ?? 'new', bad = side === 'bad', today = side === 'today' || bad, only = ask.get('spot') ?? '', s = new Shape(), t = new Shape(), g = new Green(), solids: [V3, V3][] = [[[-40, -1, -60], [40, -.02, 40]]], had = (what: string): boolean => !ask.has('alone') || what === only;
  const block = (lo: V3, hi: V3, scan: string, tint: V3): void => { s.box(lo, hi, p(scan, tint, { grime: .6 })); solids.push([lo, hi]); };
  s.quad([-30, 0, 20], [30, 0, 20], [30, 0, -40], [-30, 0, -40], p('paving-slabs', [1.4, 1.35, 1.25], { grime: .5 }));
  block([-6.4, 0, -10], [-2.6, 5.2, 1], 'plaster-pink', [1.35, 1.2, 1.05]); block([3.4, 0, -19], [9, 7.6, -11], 'plaster-mossy', [1.3, 1.25, 1.1]); block([-9, 0, -34], [-1, 11, -26], 'concrete-stained', [1.3, 1.3, 1.25]); block([1, 0, -36], [8, 9, -30], 'plaster-mossy', [1.3, 1.3, 1.25]);
  block([-2.4, 3.1, 8.2], [1.6, 3.3, 9.9], 'concrete-plain', [1.2, 1.15, 1.05]);
  const put = (what: string, at: V3, turn: number, now: () => void, was: () => void): void => { if (!had(what) || side === 'none') return; if (today) t.at(at, turn, was); else t.at(at, turn, () => g.at(at, turn, now)); };
  // near the lens
  for (const [x, z, turn, seed, size] of [[-1.42, 9.35, 20, 5, .36], [-1.02, 9.6, 130, 9, .28], [.35, 9.2, 70, 12, .3]] as const) put('pots', [x, 3.3, z], turn, () => leafPot(g, t, { seed, size, near: 2 }), () => K.leafPot(t, { seed, size, close: !bad, far: bad }));
  put('pots', [.95, 3.3, 9], 200, () => bougainvillea(g, t, { seed: 3, size: .42, near: 2 }), () => K.bougainvillea(t, { seed: 3, size: .42, close: !bad, far: bad }));
  // the pink wall's top edge, 10 m off; the house's corner, 23 m; two more behind
  put('wall', [-4.3, 5.2, 1], 0, () => climber(g, { seed: 4, wide: 3.6, drop: 1.3, near: 1, flowers: .45, out: .45 }), () => K.vines(t, { seed: 4, wide: 3.6, drop: 1.2, flowers: .45, far: bad }));
  put('bush', [5, 7.6, -11], 0, () => climber(g, { seed: 11, wide: 3.2, drop: 2.6, near: 0, out: 1, crown: .7, flowers: .12 }), () => K.vines(t, { seed: 11, wide: 3, drop: 2.6, far: bad }));
  put('bush', [3.4, 7.6, -13], -90, () => climber(g, { seed: 14, wide: 2.6, drop: 2.2, near: 0, out: .8, crown: .6 }), () => K.vines(t, { seed: 14, wide: 2.6, drop: 2.2, far: bad }));
  for (const [x, y, z, wide, drop, seed, flowers] of [[-5, 11, -26, 3.6, 3, 21, .3], [-2.4, 8, -26, 2, 2.4, 22, 0], [3, 9, -30, 3, 3, 23, 0], [6, 9, -30, 2.4, 2, 24, .5]] as const) put('far', [x, y, z], 0, () => climber(g, { seed, wide, drop, near: 0, flowers }), () => K.vines(t, { seed, wide, drop, flowers, far: bad }));
  return { title: today ? 'Leaves as they were' : 'Leaves', words: today ? `${t.triangles.toLocaleString('en')} triangles with pots` : `${g.leaves.toLocaleString('en')} leaves, ${g.triangles.toLocaleString('en')} triangles, ${(g.points * 28 / 1024).toFixed(0)} KB; pots ${t.triangles.toLocaleString('en')}`, next: { New: '?show=green', Before: '?show=green&side=today' },
    place: { shapes: { street: s, plants: t }, green: g, solids, hour: 10.4, haze: true, without: 'rain,mirror', sunny: true, exposure: .62, spots: { all: { eye: [-.7, 4.5, 10.6], at: [-.2, 4.2, 0], fov: 46 }, pots: { eye: [-.9, 4.05, 10.7], at: [-.75, 3.55, 9], fov: 40 }, flowers: { eye: [.7, 4, 10.4], at: [.8, 3.5, 9], fov: 40 }, wall: { eye: [-2.6, 5, 8], at: [-4.2, 5, 1], fov: 34 }, bush: { eye: [-.7, 4.5, 2], at: [4.4, 6.9, -11], fov: 24 }, far: { eye: [-.7, 5, 2], at: [-.5, 8.6, -28], fov: 30 } } } };
}
