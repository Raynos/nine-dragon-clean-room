import { line } from '../../look/green/washing';
import { Kept, type Parted } from '../../look/market/states';
import { Shape } from '../../look/parts/shape';
import sheet from '../../look/green/cloth.json';
import { CLOTHESLINES } from './clotheslines';

/** Keep the wire and the wooden pegs in the same moving batch as the
 * washing. Use the white of the linen for their tiny unpatterned faces. */
function clip(c: Kept, fittings: Shape): void {
  const g = fittings.build(), p = g.attributes.position!, n = g.attributes.normal!;
  const [x, y, w, h] = sheet.pieces.towel.cell as [number, number, number, number];
  // Each box and tube was cut open to carry a different picture on
  // each face. Here a corner of a clothes peg can move as one point.
  const done = new Map<string, number>(), remap = new Uint32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const key = p.getX(i) + '/' + p.getY(i) + '/' + p.getZ(i);
    const previous = done.get(key);
    if (previous !== undefined) { remap[i] = previous; continue; }
    const wire = g.attributes.aSurf!.getX(i) === 1;
    remap[i] = c.point([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], x + w*.5, y + h*.5,
      wire ? [.032, .03, .034] : [.45, .26, .14], .86, 0, 0, 1, wire ? .66 : .12);
    done.set(key, remap[i]);
  }
  const ids = g.index!.array;
  for (let i = 0; i < ids.length; i += 3) c.tri(remap[ids[i]!]!, remap[ids[i+1]!]!, remap[ids[i+2]!]!);
  g.dispose();
}

/** Give a wall to leave the hardware fixed in it, as for a stiff wire. */
export function across(walls?: Shape): Parted {
  const c = new Kept();
  for (const { name, a, b, seed } of CLOTHESLINES) c.part(name, () => {
    const fittings = walls ?? new Shape();
    // The outer two metres at the galleries are well clear of a dive.
    line(c, fittings, a, b, { seed, near: 1, full: walls ? undefined : [2.4, 14.8] });
    if (!walls) clip(c, fittings);
  });
  return c.parted();
}
