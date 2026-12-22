// Market awnings on the parts page (row L12): one close by, seen from a balcony as in the approved picture of the sunny street, and a
// row on either side going away. ?side=today shows them as they were, ?side=bad their cheapest form everywhere, ?side=none none.
import { awning, awningFrame, type Awning, type AwningCloth } from '../../src/look/green/awning';
import { Green } from '../../src/look/green/green';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { awningCloth, awningPoles, basket, stall } from '../../src/look/things/market';
import { p, type RGB } from '../../src/look/things/make';
import type { Shown } from './places';

const WAS: Record<AwningCloth, readonly [RGB, RGB]> = { red: [[.5, .05, .045], [.62, .58, .5]], teal: [[.05, .33, .36], [.62, .58, .5]], rose: [[.55, .2, .2], [.62, .58, .5]] };
export function awnings(ask: URLSearchParams): Shown {
  const side = ask.get('side') ?? 'new', only = ask.get('only'), s = new Shape(), t = new Shape(), c = new Green(), solids: [V3, V3][] = [[[-40, -1, -60], [40, -.02, 40]]];
  const block = (lo: V3, hi: V3, scan: string, tint: V3): void => { s.box(lo, hi, p(scan, tint, { grime: .6 })); solids.push([lo, hi]); };
  s.quad([-30, 0, 20], [30, 0, 20], [30, 0, -50], [-30, 0, -50], p('paving-slabs', [1.4, 1.35, 1.25], { grime: .5 }));
  block([-12, 0, -44], [-5.2, 9, 6], 'plaster-pink', [1.2, 1.15, 1.05]); block([5.2, 0, -44], [12, 9, -3], 'plaster-mossy', [1.3, 1.3, 1.25]);
  const hang = (at: V3, turn: number, o: Awning): void => { if (side === 'none') return; const was = { seed: o.seed, wide: o.wide, out: o.out, high: at[1], colours: WAS[o.cloth], far: side === 'bad' || o.near === 0 };
    if (side === 'new') { c.at(at, turn, () => awning(c, o)); t.at(at, turn, () => awningFrame(t, { ...o, high: at[1] })); } else t.at(at, turn, () => { awningCloth(t, was); awningPoles(t, was); }); };
  hang([-5.2, 3.1, 1.2], 90, { seed: 81, wide: 3.9, out: 2.7, cloth: 'red', side: 'dark', near: 2 });
  for (const [i, z] of [-4.4, -8.8, -13.2, -17.6, -22, -26.4].entries()) if (only !== 'near') {
    hang([-5.2, 3.15, z], 90, { seed: 70 + i, wide: 3.9, out: 2.5 + (i % 3) * .2, cloth: (['rose', 'red', 'teal'] as const)[i % 3]!, near: i < 3 ? 1 : 0 });
    hang([5.2, 3.15, z - 1.2], -90, { seed: 60 + i, wide: 3.9, out: 2.7 + (i % 2) * .2, cloth: (['teal', 'rose', 'red'] as const)[i % 3]!, near: i < 3 ? 1 : 0 });
    for (const e of [-1, 1] as const) s.at([e * 3.6, 0, z], -90 * e, () => stall(s, { seed: 20 + i * 2 + e, wide: 2.6, far: i > 2 }));
  }
  s.at([-2.5, 0, -.6], 0, () => basket(s, { seed: 3, full: 'lid' }));
  return { title: side === 'new' ? 'Awnings' : 'Awnings as they were', words: `${c.triangles.toLocaleString('en')} triangles of cloth, ${t.triangles.toLocaleString('en')} of ${side === 'new' ? 'poles and ties' : 'cloth and poles'}`, next: { New: '?show=awnings', Before: '?show=awnings&side=today' },
    place: { shapes: { street: s, poles: t }, awnings: c, solids, hour: Number(ask.get('hour') ?? 10.4), haze: true, without: 'rain,mirror', sunny: true, exposure: .62, spots: { all: { eye: [-.4, 4.6, 7.4], at: [.4, 1.9, -8], fov: 58 }, near: { eye: [-2.2, 4.9, 5.6], at: [-3.4, 2.4, .6], fov: 52 }, right: { eye: [.2, 3.6, 0], at: [4.2, 2.6, -6.6], fov: 48 }, left: { eye: [.4, 3.6, 1.2], at: [-3.9, 2.6, -5.6], fov: 48 }, under: { eye: [.6, 1.6, -3], at: [3.6, 2.7, -6.4], fov: 62 }, far: { eye: [0, 4.4, 2], at: [0, 2.2, -24], fov: 26 } } } };
}
