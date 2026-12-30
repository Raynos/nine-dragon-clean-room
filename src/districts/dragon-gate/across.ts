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
  const start = c.points;
  for (let i = 0; i < p.count; i++) {
    const wire = g.attributes.aSurf!.getX(i) === 1;
    c.point([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], x + w*.5, y + h*.5,
      wire ? [.032, .03, .034] : [.45, .26, .14], .86, 0, 0, 1, wire ? .66 : .12);
  }
  const ids = g.index!.array;
  for (let i = 0; i < ids.length; i += 3) c.tri(start + ids[i]!, start + ids[i+1]!, start + ids[i+2]!);
  g.dispose();
}

/** Give a wall to leave the hardware fixed in it, as for a stiff wire. */
export function across(walls?: Shape): Parted {
  const c = new Kept();
  for (const { name, a, b, seed } of CLOTHESLINES) c.part(name, () => {
    const fittings = walls ?? new Shape();
    line(c, fittings, a, b, { seed, near: 1 });
    if (!walls) clip(c, fittings);
  });
  return c.parted();
}
