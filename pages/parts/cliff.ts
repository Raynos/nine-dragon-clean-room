// The gorge's rock on the parts page (row L12): one face close by, one across the gorge, with a house on top for size.
// ?side=today shows the same faces as they were, flat with the rock scan on them; ?side=bad in one flat grey; ?hour=20 by night
import { Rock, cliff } from '../../src/look/green/cliff';
import { Green } from '../../src/look/green/green';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { p } from '../../src/look/things/make';
import type { Shown } from './places';

export function rock(ask: URLSearchParams): Shown {
  const side = ask.get('side') ?? 'new', s = new Shape(), t = new Shape(), g = new Green(), stone = new Rock(), seed = Number(ask.get('seed') ?? 3), solids: [V3, V3][] = [[[-60, -1, -80], [60, -.02, 40]]];
  s.quad([-40, 0, 20], [40, 0, 20], [40, 0, -70], [-40, 0, -70], p('paving-slabs', [1.1, 1.1, 1.05], { grime: .8 }));
  const face = (at: V3, turn: number, wide: number, high: number, near: 0 | 1, n: number): void => {
    const flat = side === 'bad' ? p('plain', [.09, .085, .08]) : p('rock-dark', [1.6, 1.55, 1.45], { wet: .6, grime: .6 });
    if (side === 'none') return; if (side === 'new') stone.at(at, turn, () => g.at(at, turn, () => cliff(stone, g, { seed: seed + n, wide, high, near }))); else t.at(at, turn, () => t.box([-wide / 2, 0, -1], [wide / 2, high, 1.2], flat));
  };
  face([-7, 0, -4], 62, 18, 16, 1, 0); face([5, 0, -14], -12, 22, 20, 1, 1); face([-12, 0, -44], 8, 30, 34, 0, 2); face([20, 0, -50], -14, 34, 42, 0, 3);
  for (const [lo, hi] of [[[-22, 34, -53], [-14, 40, -47]], [[-22, 34, -54], [-8, 42, -46]]] as [V3, V3][]) { s.box(lo, hi, p('concrete-stained', [1.3, 1.3, 1.25], { grime: .7 })); solids.push([lo, hi]); }
  solids.push([[-14, 0, -12], [-7, 16, 4]], [[-6, 0, -24], [16, 20, -15]], [[-27, 0, -52], [3, 34, -45]], [[3, 0, -60], [37, 42, -52]]);
  return { title: side === 'new' ? 'Rock' : 'Rock as it was', words: `${(t.triangles + stone.triangles).toLocaleString('en')} triangles of rock, ${g.triangles.toLocaleString('en')} of leaves`, next: { New: '?show=rock', Before: '?show=rock&side=today', 'Another seed': `?show=rock&seed=${seed + 1}` },
    place: { shapes: { street: s, rock: t }, green: g, rock: stone, solids, hour: Number(ask.get('hour') ?? 10.4), haze: true, without: 'rain,mirror', sunny: true, exposure: .7, spots: { all: { eye: [2, 1.7, 10], at: [0, 8, -14], fov: 62 }, near: { eye: [3, 1.7, -5], at: [4.4, 3.4, -13], fov: 58 }, up: { eye: [1.5, 1.7, -6], at: [4, 13, -14], fov: 60 }, left: { eye: [-1, 2.4, 1.5], at: [-6.6, 5, -4], fov: 56 }, far: { eye: [4, 27, 8], at: [7, 22, -50], fov: 50 } } } };
}
