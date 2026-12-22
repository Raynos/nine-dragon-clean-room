// What the stalls sell, on the parts page (row L12): one stall close by with bananas and fish over it, more behind it, and full baskets,
// in the sunny street's morning. ?side=today shows fruit made one by one, ?side=bad its cheap far form close by, ?side=none empty tables.
import { bananas, type Heaped } from '../../src/look/green/goods';
import { Green, type Near } from '../../src/look/green/green';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { basket, bananas as bananasWere, stall, type Goods } from '../../src/look/things/market';
import { p } from '../../src/look/things/make';
import type { Shown } from './places';

export function goods(ask: URLSearchParams): Shown {
  const side = ask.get('side') ?? 'new', now = side === 'new', s = new Shape(), t = new Shape(), c = new Green(), solids: [V3, V3][] = [[[-40, -1, -60], [40, -.02, 40]]];
  const block = (lo: V3, hi: V3, scan: string, tint: V3): void => { s.box(lo, hi, p(scan, tint, { grime: .6 })); solids.push([lo, hi]); };
  s.quad([-30, 0, 20], [30, 0, 20], [30, 0, -50], [-30, 0, -50], p('paving-slabs', [1.4, 1.35, 1.25], { grime: .5 })); block([2.2, 0, -30], [9, 7, 3], 'plaster-mossy', [1.3, 1.3, 1.25]);
  const both = (at: V3, turn: number, draw: () => void): void => c.at(at, turn, () => t.at(at, turn, draw)), set = (at: V3, turn: number, seed: number, near: Near, wide: number, all?: readonly Goods[], bar?: number): void => { if (side !== 'none') both(at, turn, () => stall(t, { seed, wide, near, bar, goods: all, far: side === 'bad' || near === 0 }, now ? c : undefined)); };
  set([1, 0, 0], -90, 11, 2, 3, ['melons', 'oranges', 'tomatoes'], 2.2); set([1, 0, -4.2], -90, 21, 1, 2.8, ['greens', 'mangoes', now ? 'limes' : 'garlic'], 2.2); set([1, 0, -8.4], -90, 22, 1, 2.8); set([1, 0, -12.6], -90, 23, 0, 2.8); set([1, 0, -16.8], -90, 24, 0, 2.8);
  if (side !== 'none') { both([.4, 2.15, 1.1], 0, () => now ? bananas(c, { seed: 4, near: 2 }) : bananasWere(t, { seed: 4, far: side === 'bad' }));
    for (const [x, z, of, seed] of [[-.35, 1.2, 'garlic', 3], [-.4, .5, 'oranges', 4], [-.3, -.2, 'mangoes', 5], [-.35, -3.2, 'greens', 6]] as const satisfies readonly (readonly [number, number, Heaped, number])[]) both([x, 0, z], 0, () => basket(t, { seed, size: .56, tall: .36, full: of, near: 2 }, now ? c : undefined)); }
  return { title: now ? 'Goods' : 'Goods as they were', words: `${c.triangles.toLocaleString('en')} triangles of painted goods, ${t.triangles.toLocaleString('en')} of tables${now ? '' : ' and goods'}`, next: { New: '?show=goods', Before: '?show=goods&side=today' },
    place: { shapes: { street: s, stalls: t }, goods: c, solids, hour: Number(ask.get('hour') ?? 10.4), haze: true, without: 'rain,mirror', sunny: true, exposure: .62, spots: { all: { eye: [-3, 2.3, 3.4], at: [.8, .9, -1.4], fov: 52 }, near: { eye: [-1, 1.75, 1.2], at: [1, .85, .1], fov: 50 }, bananas: { eye: [-1, 1.8, 2.3], at: [.7, 1.75, .7], fov: 40 }, baskets: { eye: [-1.7, 1.5, 1.6], at: [-.3, .3, .3], fov: 46 }, far: { eye: [-2.4, 2.4, 6], at: [.8, 1, -9], fov: 26 } } } };
}
