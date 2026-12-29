// A continuous octagon inside the existing spiral. The walk slabs overlap
// over their mitres. Their tops and undersides meet at the exact seam, so
// looking up the gorge or down the shaft never reveals a doubled face.
import type { Paint } from '../../look/parts/shape';
import { BRASS, DARK, STEEL, p, painted } from '../../look/things/make';
import type { Frame, StreetFrame } from '../../zone/rooms/street/build';
import { INNER, OUTER, STOREY, levels, pivot, tangent, turn } from './plan';
import { END, HALF, MOUTH, stairs } from './stairs';

const pale = p('paving-slabs', [.94, .906, .767], { grime: .28, wet: .32 });
const body = p('metal-sheet', [.53, .546, .462], { grime: .43, wet: .41 });
const verge = painted([.25, .427, .46], { grime: .27, wet: .4 });
const edge = painted([.184, .128, .102], { grime: .16, wet: .41 });
const lip = .242;
const lo = (r: number) => -r * tangent, hi = (r: number) => r * tangent;

// For the mid-strip at each stair, reserve a true opening all the way
// through the deck instead of passing a stair through an intact floor.
function plate(f: Frame, a: number, b: number, top: Paint, slot = false): void {
  const strip = (u: number, v: number, x: number, w: number) => {
    f.solid([Math.min(u, x), -lip, -b], [Math.max(v, w), 0, -a], true, true);
    f.s.quad([u, 0, -a], [v, 0, -a], [w, 0, -b], [x, 0, -b], top);
    f.s.quad([x, -lip, -b], [w, -lip, -b], [v, -lip, -a], [u, -lip, -a], body);
  };
  if (slot) {
    strip(lo(a), -HALF, lo(b), -HALF);
    strip(HALF, hi(a), HALF, hi(b));
    f.s.quad([HALF, -lip, -a], [-HALF, -lip, -a], [-HALF, 0, -a], [HALF, 0, -a], DARK);
    f.s.quad([-HALF, -lip, -b], [HALF, -lip, -b], [HALF, 0, -b], [-HALF, 0, -b], DARK);
  } else strip(lo(a), hi(a), lo(b), hi(b));
  if (a === INNER) f.s.quad([lo(a), -lip, -a], [hi(a), -lip, -a], [hi(a), 0, -a], [lo(a), 0, -a], verge);
  if (b === OUTER) f.s.quad([hi(b), -lip, -b], [lo(b), -lip, -b], [lo(b), 0, -b], [hi(b), 0, -b], verge);
}

function rail(f: Frame, west: boolean): void {
  f.rail([lo(INNER), 0, -INNER - .12], [hi(INNER), 1.116, -INNER], edge, 'Z', 2.28);
  const rear = (a: number, b: number) => f.rail([a, 0, -OUTER], [b, 1.116, -OUTER + .12], verge, 'z', 2.28);
  if (west) {
    rear(lo(OUTER), -4.55);
    rear(-2.53, hi(OUTER));
  } else rear(lo(OUTER), hi(OUTER));
  for (const r of [INNER + .056, OUTER - .056]) {
    for (const x of [-1, 1].map(k => k * (r * tangent - .198)))
      f.block([x - .078, 0, -r - .058], [x + .078, STOREY - lip, -r + .058], verge, false, false);
    f.s.box([lo(r) + .06, -.193, -r - .086], [hi(r) - .06, -.154, -r + .086], BRASS, { skip: 'yY' });
  }
}

// The existing 250 m sill is a wedge. Meet its long edge at the clear
// landing, outside both posts. Keep the old rail at x=99.55 in place.
function westBridge(f: Frame): void {
  f.solid([-4.55, -.213, -23.6], [-2.53, .012, -OUTER], true, true);
  f.s.box([-4.55, -.213, -23.6], [-2.53, .012, -OUTER], body, { top: pale });
  f.rail([-4.55, .012, -23.6], [-4.437, 1.123, -OUTER], verge, 'x', 6);
  // Wall 261243 closes this corner. Stop the rail against it, away
  // from the original 96.5 / 142.5 stair step at the foot of the post.
  f.block([-3.28, -.213, -24.07], [-2.53, .012, -23.6], body, true, true, pale);
  f.rail([-4.55, .012, -23.6], [-3.18, 1.123, -23.487], verge, 'z', 6);
  f.rail([-2.64, .012, -20.485], [-2.53, 1.123, -OUTER], verge, 'X', 6);
  for (const z of [-22.91, -21.24, -19.57])
    f.s.box([-4.243, .012, z - .05], [-2.822, .017, z + .05], STEEL, { skip: 'y' });
}

// Two ribs per face run out to the original 5.5 m bearing wall below
// street height. At the west sill pass below its existing half-metre beam.
function bearers(f: Frame): void {
  for (const x of [-3.4, 3.4]) {
    f.block([x - .13, -1.05, -24.08], [x + .13, -.57, -10.21], edge, false, false);
    f.s.box([x - .156, -.571, -18.4], [x + .156, -.24, -10.21], body);
    f.s.box([x - .185, -1.08, -24.08], [x + .185, -1.021, -10.21], verge);
    f.s.tube([[x, -1.07, -13.24], [x, -2.59, -23.95]], .12, body, 6, true);
    f.s.box([x - .36, -2.923, -24.096], [x + .36, -.64, -23.887], body);
  }
}
export function skeleton(street: StreetFrame): void {
  for (let face = 0; face < 8; face++) for (let i = 0; i <= levels.length; i++) {
    const end = i === levels.length, stair = face % 4 === 0 && !end;
    street.local(pivot(i), turn(face), f => {
      if (end) {
        plate(f, INNER, OUTER, body);
        return;
      }
      plate(f, INNER, MOUTH, pale);
      plate(f, MOUTH, END, pale, stair);
      plate(f, END, OUTER, body);
      rail(f, face === 4 && !i);
      if (!i) {
        bearers(f);
        if (face === 4) westBridge(f);
      }
      if (stair) stairs(f, i);
    });
  }
}
