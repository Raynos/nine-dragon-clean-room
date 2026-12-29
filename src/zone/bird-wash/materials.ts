// Colours recur on the lower lining, the returning carrier and the straps
// underneath. Only the wear points of the dark spindles are bare metal.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dyed, p, plain } from '../../look/things/make';

export const indigo = dyed([.024, .092, .17], { grime: .38 });
export const cream = plain([.87, .756, .52], { grime: .24 });
export const plum = dyed([.43, .054, .026], { grime: .31 });
export const cane = p('wood-planks', [1.84, 1.27, .52], { grime: .29 });
export const straw = plain([.61, .34, .12], { grime: .43 });
export const hemp = dyed([.35, .21, .084], { grime: .51 });
export const grain = plain([.84, .48, .061]);
export const copper = p('metal-flaking', [1.22, .68, .34], { grime: .72, wet: .38 });
export const glaze = plain([.053, .29, .285], { grime: .31, wet: .94 });
export const pi = Math.PI;
export const circle = (s: Shape, [x,y,z]: V3, r: number, gauge: number, paint: Paint, sides = 14) =>
  s.tube(Array.from({ length: sides + 1 }, (_,i) => {
    const a = i * 2 * pi / sides;
    return [x + Math.cos(a)*r, y, z + Math.sin(a)*r] as V3;
  }), gauge, paint, 4);
