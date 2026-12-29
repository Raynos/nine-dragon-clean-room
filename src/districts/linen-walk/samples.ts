// One sample is left at the buyer's door and its twin over the service
// hatch. The cook, boxer and washer can find their own order from either
// walk. Colours belong to the work. A mint leaf never becomes a red tin.
import type { Paint, Shape } from '../../look/parts/shape';
import { BRASS, CHINA, DARK, INOX, PAPER, RED_WOOD, WOOD, painted, plain } from '../../look/things/make';
import type { StreetSite } from '../../zone/rooms/street/plan';
import { blueTile, bronze, china, jade, trim } from './silk';

const poppy = painted([.58, .083, .028]), leaf = plain([.35, .58, .24]);
const straw = plain([.64, .4, .16]), ice = plain([.29, .54, .61]), sky = plain([.18, .28, .56]);

type Piece = 'bridge' | 'wrap' | 'tin' | 'press' | 'stack' | 'bell' | 'bowl' | 'rack' | 'tiles' |
  'spool' | 'basket' | 'leaf' | 'iron' | 'lantern' | 'fan' | 'pin' | 'print' | 'key' | 'razor' | 'packet';
type Sample = readonly [Piece, Paint];

// Rooms are numbered from each stair, in the same direction as site.ts.
// The wraps mark practice rooms. A bridge gets a blade at both ends.
const kitchen: Sample[][] = [
  [['bridge', poppy], ['bowl', china], ['wrap', straw], ['bowl', CHINA],
    ['bridge', straw], ['stack', straw], ['tin', jade], ['bowl', blueTile]],
  [['pin', BRASS], ['wrap', poppy], ['rack', RED_WOOD], ['bridge', china],
    ['press', straw], ['lantern', china], ['wrap', INOX], ['bridge', poppy]],
  [['tin', bronze], ['bridge', straw], ['key', INOX], ['packet', PAPER],
    ['wrap', bronze], ['bridge', china], ['rack', ice], ['bell', BRASS]],
  [['wrap', china], ['stack', CHINA], ['bridge', poppy], ['basket', leaf],
    ['bridge', straw], ['print', poppy], ['wrap', RED_WOOD], ['press', DARK]],
  [['tiles', poppy], ['bridge', china], ['leaf', straw], ['wrap', CHINA],
    ['bell', ice], ['basket', WOOD], ['bridge', poppy], ['tiles', jade]],
];
const press: Sample[][] = [
  [['iron', INOX], ['bridge', ice], ['stack', ice], ['key', BRASS],
    ['wrap', jade], ['bridge', PAPER], ['fan', jade], ['rack', PAPER]],
  [['bridge', sky], ['wrap', blueTile], ['spool', sky], ['fan', poppy],
    ['packet', poppy], ['bridge', ice], ['wrap', ice], ['packet', CHINA]],
  [['lantern', ice], ['stack', PAPER], ['basket', straw], ['spool', jade],
    ['bridge', PAPER], ['wrap', sky], ['pin', INOX], ['bridge', sky]],
  [['iron', bronze], ['wrap', leaf], ['tin', blueTile], ['bridge', ice],
    ['tin', CHINA], ['bridge', PAPER], ['stack', sky], ['wrap', PAPER]],
  [['razor', sky], ['bridge', PAPER], ['print', INOX], ['bowl', jade],
    ['wrap', BRASS], ['leaf', leaf], ['bridge', sky], ['basket', jade]],
];

export function sample(q: StreetSite) {
  const [, , wing, floor, door] = q.id.split('-');
  const set = wing === 'kitchens' ? kitchen : wing === 'linen' ? press : undefined;
  const row = Number(floor), bay = Number(door), pair = set?.[row - 1]?.[bay - 1];
  if (!pair || (pair[0] === 'bridge') !== !!q.rear || (pair[0] === 'wrap') !== (q.purpose === 'fight'))
    throw new Error('Unmatched tower service order at ' + q.id);
  return { what: pair[0], colour: pair[1], row, bay, food: set === kitchen };
}

// The tops of the two ledges are the local origin. 36 cm wide by 18 cm
// deep, with the back kept clear of the blind and the open side of the lip.
export function goods(s: Shape, { what, colour: c }: ReturnType<typeof sample>, phone: boolean): void {
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint, skip = 'y') =>
    s.box([x - w / 2, y, z], [x + w / 2, y + h, z + d], paint, { skip });
  const band = (x: number, y: number, z: number, w: number, h: number, p: Paint) =>
    s.quad([x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z], p);
  switch (what) {
    case 'bridge':
      return;
    case 'wrap':
      for (const k of [-1, 1]) {
        const h = k < 0 ? .24 : .18;
        box(k * .084, 0, 0, .138, h, .142, c);
        band(k * .084 - .069, h - .077, .144, .138, .042, trim);
        if (!phone) band(k * .084 - .069, .043, .144, .138, .015, PAPER);
      }
      break;
    case 'tin':
    case 'lantern': {
      const h = what === 'tin' ? .143 : .242;
      box(0, 0, 0, .205, h, .154, c);
      box(0, h, -.008, .226, .032, .169, BRASS, '');
      box(0, h + .032, .054, .081, .04, .044, trim);
      band(-.102, .055, .156, .204, h - .076, what === 'tin' ? PAPER : china);
      if (!phone) band(-.032, .061, .159, .064, h - .091, poppy);
      break;
    }
    case 'press':
    case 'iron':
      box(0, 0, 0, .323, .098, .154, c);
      if (what === 'press') box(0, .098, .009, .264, .033, .133, RED_WOOD);
      s.tube([[-.094, .095, .081], [-.063, .196, .081], [.069, .196, .081], [.097, .095, .081]], .023, WOOD, 4);
      if (!phone) band(-.158, .014, .156, .316, .021, INOX);
      break;
    case 'stack':
    case 'tiles':
      for (let i = 0; i < 3; i++) {
        const tile = what === 'tiles', h = tile ? .142 : .068;
        const x = tile ? (i - 1) * .112 : 0;
        box(x, tile ? 0 : i * h, 0, tile ? .101 : .302, h, .147, i === 1 ? PAPER : c, !tile && i < 2 ? 'yY' : 'y');
        band(x - .018, (tile ? 0 : i * h) + .015, .149, .036, h - .027, tile ? poppy : BRASS);
      }
      break;
    case 'bell':
    case 'bowl': {
      const bell = what === 'bell';
      box(0, bell ? .062 : 0, .002, bell ? .215 : .142, bell ? .045 : .083, .136, c);
      box(0, bell ? 0 : .083, -.008, bell ? .292 : .31, .062, .162, bell ? BRASS : c, bell ? 'y' : '');
      if (bell) box(0, .107, .033, .121, .069, .087, c);
      else s.tube([[.045, .136, .054], [.16, .264, .062]], .016, WOOD, 4, true);
      break;
    }
    case 'rack':
    case 'pin':
    case 'razor':
      box(0, 0, .018, .344, .068, .114, c);
      for (const k of [-1, 1]) {
        const pin = what === 'pin', h = k < 0 ? .212 : .166;
        box(k * .077, .068, .056, pin ? .024 : .092, h, .04, what === 'rack' ? c : INOX);
        if (!phone || pin) box(k * .077, .068 + h, .044, .065, .027, .068, BRASS, '');
      }
      break;
    case 'spool':
    case 'basket':
      box(0, 0, 0, .293, .032, .158, WOOD);
      box(0, .032, .012, .24, .12, .132, c, 'Yy');
      box(0, .152, 0, .293, .03, .158, WOOD, '');
      if (what === 'basket')
        s.tube([[-.109, .18, .072], [0, .289, .072], [.109, .18, .072]], .016, straw, 4);
      for (const x of [-.094, 0, .094]) band(x - .007, .031, .146, .014, .124, BRASS);
      break;
    case 'leaf':
    case 'fan':
      box(0, 0, .01, .11, .134, .129, WOOD);
      for (const k of [-1, 0, 1]) {
        const a = k * .125, h = k ? .235 : .302;
        const start = k * .024, size = what === 'leaf' ? .031 : .048;
        const z = .066 + k * .008;
        s.quad([start - .018, .1, z], [start + .018, .1, z], [a + size, h, z], [a - size, h, z], k ? c : jade);
        s.quad([start + .018, .1, z], [start - .018, .1, z], [a - size, h, z], [a + size, h, z], k ? c : jade);
      }
      break;
    case 'print':
    case 'key':
    case 'packet':
      box(0, 0, .011, .294, .211, .114, c);
      if (what === 'key') {
        for (const a of [-.068, .068]) {
          band(a - .054, .023, .127, .108, .166, WOOD);
          box(a, .081, .126, .032, .042, .024, BRASS, 'z');
        }
      } else if (what === 'print') {
        band(-.127, .02, .127, .254, .172, PAPER);
        band(-.107, .054, .13, .214, .115, DARK);
      } else {
        band(-.021, 0, .127, .042, .21, poppy);
        band(-.147, .104, .13, .294, .024, BRASS);
      }
      break;
  }
}
