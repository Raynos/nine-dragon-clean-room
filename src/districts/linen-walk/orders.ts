// Supper tins go back to the range through these little shutters. The
// press sends folded linen by colour. Everything fits the 27 cm deep
// service ledge and stays out of the throughways.
import { BRASS, CHINA, DARK, INOX, PAPER, RED_WOOD, WOOD, can, painted, plain } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import type { StreetSite } from '../../zone/rooms/street/plan';
import { blueTile, bronze, china, jade, trim } from './silk';

const red = painted([.53, .071, .023]), straw = plain([.64, .4, .16]), ice = plain([.29, .54, .61]);
const towels = [ice, CHINA, straw, PAPER, blueTile];

export function orders({ s, phone }: Frame, q: StreetSite, seed: number): void {
  const food = q.id.includes('-kitchens-'), edge = food ? bronze : jade, h = q.hole.high;
  const v = q.wide / 2 - .19, hand = seed % 2 ? 1 : -1, width = q.hole.wide / 2;
  // Each hatch has its own signal. A round single lantern is supper. The
  // press hangs a bundle of long claim checks in a brass clip instead.
  if (q.purpose === 'trade' || q.purpose === 'home') {
    const x = -hand * v;
    s.box([x - .034, 2.36, 0], [x + .034, 2.417, .26], trim);
    if (food && q.purpose === 'trade') {
      s.tube([[x, 2.37, .216], [x, 2.26, .216]], .012, DARK, 4);
      can(s, [x, 1.93, .216], .134, .35, red, 8);
      can(s, [x, 2.002, .216], .137, .174, china, 8);
      for (const y of [1.9, 2.274]) can(s, [x, y, .216], .104, .039, BRASS, 7);
    } else {
      for (let j = 0; j < 1 + seed % 3; j++) {
        const z = .07 + j * .072;
        s.box([x - .01, 2.027 + j * .056, z], [x + .01, 2.36, z + .062], j ? CHINA : red);
        if (!phone) s.box([x - .014, 2.06 + j * .056, z], [x + .014, 2.09 + j * .056, z + .062], BRASS);
      }
    }
  }
  if (q.rear) {
    // A short blade points across the covered walk at each return. The
    // arm and both hangers are visible from either stair.
    for (const z of [0, -q.deep - .42]) {
      s.at([0, 0, z], z ? 180 : 0, () => {
        const x = hand * (width + .23);
        s.box([x - .033, 2.74, 0], [x + .033, 2.78, .851], trim);
        for (const depth of [.23, .72]) s.tube([[x, 2.64, depth], [x, 2.74, depth]], .013, BRASS, 4);
        s.box([x - .028, h + .035, .134], [x + .028, 2.65, .82], edge);
        for (const d of [.268, .424, .58])
          s.box([x - .032, 2.414, d], [x + .032, 2.594, d + .077], food ? china : CHINA);
      });
    }
    return;
  }
  s.at([0, 0, -q.deep - .42], 180, () => {
    const size = Math.min(.95, v - .081), col = food ? RED_WOOD : jade;
    s.box([-size, .46, .004], [size, 1.41, .035], trim);
    for (const k of [-1, 1]) {
      const a = k < 0 ? -size : .014, b = k < 0 ? -.014 : size;
      s.box([a, .49, .032], [b, 1.39, .072], col);
      s.box([k * .104 - .014, .762, .072], [k * .104 + .014, .93, .099], BRASS);
      s.tube([[k * (size - .072), .84, .079], [k * (size - .072), 1, .231]], .019, BRASS, 4);
    }
    s.box([-size, 1.003, .067], [size, 1.059, .27], edge);
    // Receipts left in the shutter and the note run across the back edge.
    const x = hand * (size - .179);
    s.box([x - .093, 1.084, .073], [x + .093, 1.338, .08], PAPER);
    s.box([x - .073, 1.238, .08], [x - .027, 1.312, .085], red);
    if (food) {
      const count = 1 + seed % 4;
      for (let i = 0; i < count; i++) {
        const a = (i - (count - 1) / 2) * .237;
        can(s, [a, 1.06, .165], .082, .186, i % 2 ? INOX : CHINA, phone ? 5 : 8);
        can(s, [a, 1.227, .165], .092, .028, i % 3 ? trim : red, 6);
        if (!phone) s.tube([[a - .046, 1.251, .165], [a, 1.295, .165], [a + .046, 1.251, .165]], .009, BRASS, 4);
      }
    } else {
      for (let k = 0; k < 2; k++) for (let j = 0; j < 1 + (seed + k * 7) % 4; j++) {
        const a = k * .47 - .222 + .009 * j, b = 1.06 + j * .078;
        s.box([a - .192, b, .076], [a + .192, b + .076, .232], towels[(seed + j + k) % towels.length]!);
        if (!phone) s.box([a - .073, b, .232], [a - .045, b + .076, .233], j ? CHINA : WOOD);
      }
    }
  });
}
