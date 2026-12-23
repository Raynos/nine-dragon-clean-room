// Washing on the parts page (row L12): two houses across a lane in the sunny street's morning, poles out of the windows and lines
// from wall to wall. ?side=today shows the washing as it was, ?side=bad its cheap far form close by, ?side=none none, &whites only linen and shirts.
import { line as lineWas, washing as polesWas } from '../../src/look/doors/hanging';
import { Green } from '../../src/look/green/green';
import { line, poles } from '../../src/look/green/washing';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { p } from '../../src/look/things/make';
import type { Shown } from './places';

export function washing(ask: URLSearchParams): Shown {
  const side = ask.get('side') ?? 'new', smooth = Number(ask.get('smooth') ?? 0), only = ask.has('whites') ? 'whites' as const : ask.has('faded') ? 'faded' as const : undefined, bad = side === 'bad', today = side === 'today' || bad, s = new Shape(), t = new Shape(), c = new Green(), solids: [V3, V3][] = [[[-40, -1, -60], [40, -.02, 40]]];
  const block = (lo: V3, hi: V3, scan: string, tint: V3): void => { s.box(lo, hi, p(scan, tint, { grime: .6 })); solids.push([lo, hi]); };
  s.quad([-30, 0, 20], [30, 0, 20], [30, 0, -40], [-30, 0, -40], p('paving-slabs', [1.4, 1.35, 1.25], { grime: .5 }));
  block([-9, 0, -9], [-3, 9, 0], 'plaster-pink', [1.35, 1.2, 1.05]); block([3, 0, -9], [9, 9, 0], 'plaster-mossy', [1.3, 1.3, 1.25]); block([-5, 0, -34], [5, 11, -28], 'concrete-stained', [1.3, 1.3, 1.25]);
  const pole = (at: V3, turn: number, seed: number, wide: number, near: 0 | 1): void => { if (side === 'none') return; t.at(at, turn, () => today ? polesWas(t, { seed, wide, out: .9, far: bad || !near }) : c.at(at, turn, () => poles(c, t, { seed, wide, out: .9, near, rows: 1 + seed % 2, only, smooth }))); };
  const rope = (a: V3, b: V3, seed: number, near: 0 | 1): void => { if (side === 'none') return; if (today) lineWas(t, a, b, { seed, far: bad || !near }); else line(c, t, a, b, { seed, near, only, smooth }); };
  pole([-5.6, 4.6, 0], 0, 1, 3.2, 1); pole([5.6, 4.4, 0], 0, 2, 3.2, 1); pole([-3, 6.6, -3], 90, 3, 2.8, 1); pole([3, 6.4, -5], -90, 4, 2.8, 1); rope([-3, 5.6, -1.2], [3, 5.9, -1.4], 5, 1);
  for (const [x, y, seed] of [[-3, 8.6, 6], [1, 8.4, 7], [3.4, 5.6, 8], [-1.6, 5.4, 9]] as const) pole([x, y, -28], 0, seed, 2.4, 0);
  return { title: today ? 'Washing as it was' : 'Washing', words: `${(today ? t : c).triangles.toLocaleString('en')} triangles; poles and pegs ${t.triangles.toLocaleString('en')}`, next: { New: '?show=washing', Before: '?show=washing&side=today' },
    place: { shapes: { street: s, poles: t }, cloth: c, solids, hour: 10.4, haze: true, without: 'rain,mirror', sunny: true, exposure: .62, spots: { all: { eye: [-.6, 3.6, 9], at: [0, 5, -3], fov: 58 }, left: { eye: [-3.6, 3.9, 5.2], at: [-5.5, 4.1, .9], fov: 42 }, right: { eye: [3.6, 3.7, 5.2], at: [5.5, 3.9, .9], fov: 42 }, line: { eye: [-.4, 4.2, 4.4], at: [0, 5.1, -1.3], fov: 56 }, far: { eye: [0, 5, 2], at: [0, 6.6, -28], fov: 28 } } } };
}
