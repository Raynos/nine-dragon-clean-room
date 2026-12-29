// Most open rooms are hollowed out of an existing house, so drawRoom only
// draws what faces the occupant. Standalone shops also need the other faces
// of that same solid. Each side continues to the gap between neighbours.
import type { Paint } from '../../../look/parts/shape';
import { BRASS, DARK, STEEL, WOOD, dye, p, plain } from '../../../look/things/make';
import type { BuiltRoom } from '../open/sites';
import type { Frame } from './build';
import { REVEAL, STEP, WALL, depthOf, type StreetSite } from './plan';

const SLABS = p('paving-slabs', [.97, .94, .84], { grime: .41, wet: .52 });
export interface Skin {
  front: Paint;
  trim: Paint;
  rear: Paint;
  roof: Paint;
  lamp: readonly [number, number, number];
  lampSide?: -1 | 1;
  setDown?: true;
}

export function clad(f: Frame, room: BuiltRoom, q: StreetSite, skin: Skin): void {
  const { turn, made } = room, { s, phone } = f;
  const { hole: { wide, high }, aside = 0 } = q, h = q.high + WALL, z = -depthOf(q);
  const w = q.wide / 2 + WALL, left = aside - w, right = aside + w, side = wide / 2;
  const seed = made.line.seed, served = made.line.kind !== 'card';
  if (turn !== f.turn) throw new Error('Displaced wall face ' + q.id);

  if (served) {
    // Omit inner faces that already carry a different finish. Close the
    // reveal and soffit behind the jambs, and the outside of the slab.
    s.box([left, 0, -REVEAL], [-side, h, 0], skin.front, { skip: 'zy' });
    s.box([side, 0, -REVEAL], [right, h, 0], skin.front, { skip: 'zy' });
    s.box([-side, high, -REVEAL], [side, h, 0], skin.front, { skip: 'zxX' });
    s.box([left, 0, z], [right, h, z + WALL], skin.rear, { skip: 'ZyY' });
    s.box([left, 0, z + WALL], [left + WALL, h, -REVEAL], skin.rear, { skip: 'XyYzZ' });
    s.box([right - WALL, 0, z + WALL], [right, h, -REVEAL], skin.rear, { skip: 'xyYzZ' });
    s.box([left, q.high, z], [right, h, -REVEAL], skin.roof, { skip: 'yxXzZ' });
    s.box([left, STEP - .2, z], [right, 0, -REVEAL], SLABS, { skip: 'Y' });
  }

  // Service lanes have two real jambs. Their tracks run over the sheltered
  // walks. The rear of an occupied room is for delivery, not a second door.
  for (const back of [false, true]) {
    if (back && !q.rear) continue;
    s.at([0, 0, back ? z : 0], back ? 180 : 0, () => {
      for (const k of [-1, 1]) {
        const x = k * (side + .058);
        s.box([x - .057, 0, -.005], [x + .057, high + .06, .087], skin.trim, { skip: 'zy' });
        s.box([x - .068, .05, -.008], [x + .068, .19, .102], STEEL, { skip: 'z' });
      }
      s.box([-side - .135, high, .003], [side + .135, high + .112, .112], skin.trim, { skip: 'z' });
      if (back) return;
      if (q.rear) {
        for (const mark of [-.4, 0, .4]) {
          s.box([mark - .102, high + .139, 0], [mark + .102, high + .216, .046], BRASS, { skip: 'z' });
        }
      } else if (!served) {
        // The faded panel is physically closed. The hole below remains
        // entirely open, including the corner where a pole might catch.
        s.box([-side, high + .12, .002], [side, high + .32, .068], DARK);
        const stride = q.purpose === 'fight' ? .26 : .14;
        for (let i = -side + .07; i < side; i += stride)
          s.box([i, high + .13, .068], [i + .038, high + .31, .083], q.purpose === 'fight' ? BRASS : WOOD);
      }
      if (!phone) for (const x of [-side - .058, side + .058])
        s.box([x - .034, 1.19, .087], [x + .034, 1.3, .108], BRASS);
    });
  }
  if (!q.rear) {
    const vent = Math.min(1.16, w - .45), start = aside + (seed % 2 ? .28 : -.28);
    s.box([start - vent, 1.53, z - .10], [start + vent, 2.42, z], DARK, { skip: 'Z' });
    s.box([start - vent - .05, 1.47, z - .18], [start + vent + .05, 1.56, z], skin.trim);
    const bars = phone ? 4 : 8;
    for (let i = 0; i < bars; i++) {
      const a = 1.57 + .85 * i / bars;
      s.box([start - vent, a, z - .143], [start + vent, a + .55 / bars, z - .1], dye(skin.rear, .7 + .05 * i));
    }
  }

  // Downward shade over the latch. One in three throws a pool on the walk.
  if (skin.setDown) return;
  const x = (skin.lampSide ?? (seed % 2 ? 1 : -1)) > 0 ? right - .29 : left + .29, a = high - .21;
  s.box([x - .12, a, .017], [x + .12, a + .155, .21], plain(skin.lamp, { glow: .54 }));
  s.box([x - .15, a + .155, 0], [x + .15, a + .236, .233], skin.trim);
  if (seed % 3 === 0)
    s.lamp({ at: [x, a - .08, .42], kind: 'lamp', power: 7.8, colour: skin.lamp, reach: 3.6, few: true });
}
