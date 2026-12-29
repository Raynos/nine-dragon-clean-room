import { hang, line } from '../../look/green/washing';
import { BRASS, DARK, STEEL, WOOD, can, plain } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import { heightOf, type BuiltGallery, STOREY } from '../../zone/rooms/street/gallery';
import { bronze, buff, china, iron, jade, paving, trim } from './silk';

// The kitchens vent through a pair of long hoods. The linen roof catches
// the rain in a row of squat tanks, and dries the sheets between posts.
export function roof(f: Frame, g: BuiltGallery): void {
  const { s, cloth } = f, { plan: p } = g, hot = p.wing === 'kitchens';
  const y = heightOf(p) - .28, z = -p.depth / 2, edge = p.length / 2, high = y + .16;
  f.block([-edge - .12, y, -p.depth - .23], [edge + .12, high, .23], trim, true, true, paving);
  const skin = hot ? bronze : jade;
  for (const u of [-p.depth - .18, .18])
    f.rail([-edge, high, u - .047], [edge, high + 1.1, u + .047], skin, u < 0 ? 'z' : 'Z');
  for (const u of [-edge, edge])
    f.rail([u - .047, high, -p.depth - .18], [u + .047, high + 1.1, .18], skin, u < 0 ? 'x' : 'X');
  if (hot) {
    for (const x of [-11, 4.25]) {
      const bound = x === -11 ? 3.45 : 5.12;
      f.block([x - bound, high, z - .89], [x + bound, high + .75, z + .89], iron);
      for (const k of [-1, 1]) {
        const a = z + k * .9;
        for (let j = 0; j < 6; j++) {
          const b = high + .04 + j * .115;
          s.box([x - bound + .15, b, a - .035], [x + bound - .15, b + .061, a + .035], bronze);
        }
        const v = x + k * (bound - .94), h = k < 0 ? 2.95 : 1.97;
        f.solid([v - .46, high + .75, z - .46], [v + .46, high + h, z + .46], false, true);
        can(s, [v, high + .75, z], .53, h - .75, STEEL, 12, DARK);
        for (let m = 0; m < 3; m++) can(s, [v, high + h - .09 - m * .36, z], .56, .085, bronze, 12);
        s.tube([[v, high + h, z], [v, high + h + .23, z]], .132, DARK, 6);
        can(s, [v, high + h + .21, z], .71, .12, iron, 12);
      }
    }
    s.tube([[-17.23, high + .26, z - 1.14], [14.5, high + .26, z - 1.14], [14.5, high + .26, z + .2]], .093, BRASS, 6);
  } else {
    for (const x of [-14.7, -11.8, 13.6]) {
      const h = x > 0 ? 2.08 : 1.65;
      f.block([x - 1.16, high, z - 1.07], [x + 1.16, high + .36, z + 1.07], jade);
      f.solid([x - .93, high + .36, z - .93], [x + .93, high + h, z + .93], false, true);
      can(s, [x, high + .36, z], 1.04, h - .36, buff, 12, iron);
      for (let i = 0; i < 3; i++) can(s, [x, high + .43 + i * (h - .56) / 2, z], 1.07, .088, trim, 12);
      can(s, [x, high + h, z], .45, .09, jade, 10);
    }
    for (const x of [-8.44, .14, 9.72]) for (const k of [-1, 1])
      f.block([x - .06, high, z + k * 1.9 - .06], [x + .06, high + 2.54, z + k * 1.9 + .06], trim);
    for (const k of [-1, 1]) for (const [a, b] of [[-8.44, .14], [.14, 9.72]] as const)
      line(cloth, s, [a, high + 2.42, z + k * 1.9], [b, high + 2.42, z + k * 1.9],
        { seed: k + (a < 0 ? 112 : 23), near: 0, only: ['linen', 'sheet', 'towel'], sag: .026 });
  }
}

export function laundry(f: Frame, g: BuiltGallery): void {
  const { s, cloth } = f, { plan: p } = g, z = p.walk + .56;
  for (let level = 0; level < p.rows.length; level++) {
    const y = level * STOREY;
    for (const x of [-15 + level % 2 * 4, -3 + level % 3, 8 - level % 2]) {
      // Stand the rods outside the rail. No sheet covers a doorway.
      for (const a of [x, x + 5]) {
        s.tube([[a, y, z - .57], [a, y + 2.76, z - .57], [a, y + 2.76, z + .1]], .04, jade, 5);
        s.tube([[a, y + 2.29, z - .57], [a, y + 2.76, z - .1]], .022, STEEL, 4);
      }
      const v = level * 31 + x + 71;
      s.tube([[x, y + 2.72, z], [x + 5, y + 2.72, z]], .029, WOOD, 5);
      const start = x + .14, near = f.phone || level > 2 ? 0 : 1;
      const w = hang(cloth, v % 3 ? 'sheet' : 'linen', [start, y + 2.712, z], { seed: v, near, smooth: .45 });
      hang(cloth, v % 2 ? 'shirt' : 'towel', [start + w + .16, y + 2.715, z], { seed: v + 2, near });
      hang(cloth, 'towel', [x + 4, y + 2.716, z], { seed: v + 19, near, dye: [.39, .61, .68] });
    }
    const vent = f.wet;
    for (let i = 0; i < 3; i++) {
      const x = -12 + 10 * i - level % 2;
      vent.quad([x, y, 2.64], [x + 2.16, y, 2.68], [x + 1.71, y, 2.32], [x + .21, y, 2.12], plain([.082, .16, .16]));
    }
  }
}

export function hood(f: Frame, g: BuiltGallery): void {
  const { s } = f, { plan: p } = g, half = p.length / 2;
  for (let level = 0; level < p.rows.length; level++) {
    const y = level * STOREY + 2.85;
    // Steam runs behind the range. Branch pipes turn into the high parts
    // of the kitchen walls, leaving both returns and the porch free.
    for (const [rise, reach] of [[0, .41], [.17, .29]] as const)
      s.tube([[-half, y + rise, -p.depth], [-half, y + rise, -p.depth - reach],
        [half, y + rise, -p.depth - reach], [half, y + rise, -p.depth]], .063, rise ? BRASS : bronze, 7);
    for (let x = -half; x < half; x += 3.08) {
      s.box([x - .036, y - .13, -p.depth - .53], [x + .036, y + .296, -p.depth], trim);
    }
    for (let a = -half + (level % 2) * 2.8; a < half - 4; a += 7.3) {
      s.box([a, y + .1, -.01], [a + 3.94, y + .216, 1.16], iron);
      s.box([a - .01, y + .04, 1.14], [a + 3.95, y + .225, 1.23], bronze);
      s.box([a + .2, y + .067, .83], [a + 3.74, y + .101, .92], china);
    }
  }
}
