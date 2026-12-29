// The north end bears on the old bridge truss at z=140.246 and the
// approach slab turning east. Across the gap three transverse members
// bite into the ledge beneath Station Road. None breaks the rail above.
import { BRASS, DARK, INOX, p, painted } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import type { Bay } from '../../zone/rooms/street/courts';
import { academy, makers } from './site';

export const vermilion = painted([.488, .073, .042], { grime: .61, wet: .43 });
export const enamel = painted([.023, .157, .138], { grime: .29, wet: .66 });
export const iron = p('metal-green', [.78, .79, .77], { grime: .83, wet: .51 });

/** The topmost flange is flush with the underside of the 690 mm joists.
 * Six bearings on the old road and bridge are visible from the gorge. */
export function supports(f: Frame, wing: Bay) {
  const { s } = f;
  const west = wing === makers;
  const x0 = west ? 140.02 - wing.at[2] : wing.at[2] - 170.67;
  const x1 = west ? 12.99 : wing.at[2] - 137.54;
  for (const z of west ? [2.07, -7.86] : [-3.1, .56]) {
    // First and last seat on the west bridge are on group 310.
    // The return to the south reaches the head of the public stair.
    const start = !west && z > 0 ? -13.21 : x0;
    f.block([start, -.99, z - .122], [x1, -.67, z + .122], iron);
    s.box([start, -.989, z - .179], [x1, -.924, z + .179], vermilion);
    for (let x = start + .41; x < x1 - .18; x += 2.7) {
      s.box([x - .126, -1.026, z - .184], [x + .126, -.738, z + .184], DARK);
      if (!f.phone) for (const k of [-1, 1]) {
        const u = z + k * .137;
        s.box([x - .028, -1.055, u - .028], [x + .028, -1.017, u + .028], BRASS);
      }
    }
  }
  if (wing !== academy) return;
  // Look under the track. The undersides alternate triangles and
  // open bays so a player below can see through the middle.
  for (const [worldZ, edge] of [[145, 213.45], [154.1, 214.48], [164, 215.56]]) {
    const x = wing.at[2] - worldZ, left = -22.45, right = edge - wing.at[0];
    f.block([x - .123, -1.29, left], [x + .123, -.956, right], iron);
    s.box([x - .19, -1.298, left], [x + .19, -1.231, right], enamel);
    for (const end of [left, right - .69]) {
      s.box([x - .286, -1.253, end], [x + .286, -.697, end + .69], vermilion);
      s.box([x - .311, -.75, end - .03], [x + .311, -.66, end + .72], iron);
    }
    const p = left + .52, q = 1.88;
    s.tube([[x, -1.276, p], [x, -1.694, p + .71], [x, -1.694, q - .71], [x, -1.276, q]], .076, vermilion, 6);
    const count = 17;
    for (let i = 0; i < count; i++) {
      const u = p + .69 + (q - p - 1.38) * i / count;
      const v = p + .69 + (q - p - 1.38) * (i + 1) / count;
      s.tube([[x, -1.26, u], [x, -1.7, (u + v) / 2], [x, -1.26, v]], .039, i % 5 ? iron : INOX, 5);
    }
  }
}
