// The street itself provides the orientation. Small brasswork, wiring and
// wall fixings thin out first. Window, lamp, jamb and fascia stay together
// on both budgets. No hanging sign projects across another entrance.
import { BRASS, CHINA, DARK, INOX, PAPER, RED_WOOD, STEEL, WOOD, can, p, painted, plain, type RGB } from '../../../look/things/make';
import type { BuiltRoom } from '../open/sites';
import type { Frame } from './build';
import { depthOf, type StreetSite } from './plan';
import type { Life } from './rooms';
import { clad, type Skin } from './walls';

type Pattern = 'gauges' | 'rings' | 'stock' | 'notices' | 'forge';
export interface Finish extends Skin, Omit<Life, 'trade' | 'trim'> {
  colour: RGB;
  pattern: Pattern;
}
const iron = p('metal-sheet', [.29, .34, .37], { wet: .46, grime: .61 });
const sign = painted([.59, .067, .022], { wet: .56 });
const rim = p('tile-worn', [1, .99, .89], { wet: .68, grime: .32 });
const plainBack = p('wood-planks', [1.03, .85, .58], { wet: .45, grime: .47 });
function finish(pattern: Pattern, colour: RGB, cloth: RGB, warm: RGB, worn = false): Finish {
  return { pattern, colour, cloth, warm, lamp: warm, trim: painted(colour, { wet: .56, grime: .47 }),
    front: worn ? p('metal-green', cloth, { wet: .66, grime: .46 }) : rim,
    rear: pattern === 'stock' || pattern === 'notices' ? plainBack : iron, roof: iron };
}
export const finishes = {
  water: finish('gauges', [.045, .17, .178], [.72, .96, .93], [.71, .96, .86]),
  salt: finish('gauges', [.29, .144, .047], [.87, .92, .76], [1, .75, .46], true),
  repair: finish('rings', [.076, .192, .249], [.73, .91, .86], [.76, .88, 1], true),
  radio: finish('rings', [.47, .24, .047], [1, .96, .62], [1, .72, .43]),
  fish: finish('stock', [.36, .068, .035], [1, .79, .59], [1, .62, .33]),
  baskets: finish('stock', [.051, .228, .137], [.72, .88, .82], [.84, .98, .75], true),
  letters: finish('notices', [.48, .074, .027], [1, .72, .46], [1, .68, .37]),
  fire: finish('forge', [.46, .107, .043], [1, .74, .46], [1, .48, .27], true),
  steam: finish('forge', [.107, .156, .15], [.79, .88, .76], [.94, .88, .63]),
  ash: finish('forge', [.204, .144, .071], [.89, .84, .78], [1, .68, .39], true),
} as const;

function fittings(f: Frame, x: number, n: number, style: Finish): void {
  const a = f.near, { trim, pattern } = style;
  const d = x < 0 ? -1 : 1;
  switch (pattern) {
    case 'gauges': {
      const y = 1.37 + n % 5 * .084;
      a.tube([[x, .037, .072], [x, 2.14, .072], [x, 2.23, -.005]], .046, INOX, 6);
      for (const h of [.14, y - .212, y + .212]) can(a, [x, h, .072], .073, .036, BRASS, 6);
      const dial = (r: number, z: number, material: typeof INOX): void =>
        a.tube([[x, y, z], [x, y, z + .047]], r, material, 10, true);
      dial(.164, .093, trim);
      dial(.131, .141, CHINA);
      const t = n % 22 * .241;
      a.tube([[x, y, .195], [x + Math.sin(t) * .115, y + Math.cos(t) * .115, .195]], .012, sign, 4);
      break;
    }
    case 'rings': {
      const hues = [trim, sign, BRASS], reach = n % 2 + 2;
      a.box([x - .194, 1.132, .016], [x + .194, 2.178, .038], WOOD);
      for (let j = 0; j < reach; j++) {
        const y = 1.91 - j * .297;
        a.box([x - .019, y + .104, .037], [x + .019, y + .132, .179], STEEL);
        a.tube(Array.from({ length: 11 }, (_, k) => [x + .115 * Math.sin(k * Math.PI / 5),
          y + .109 * Math.cos(k * Math.PI / 5), .087 + k * .004]), .022, hues[(j + n) % 3]!, 4);
      }
      break;
    }
    case 'stock': {
      const h = n % 2 ? 1.053 : .85;
      a.box([x - .197, h, 0], [x + .197, h + .06, .207], RED_WOOD);
      for (const k of [-1, 1]) {
        const v = x + k * .088;
        a.box([v - .074, h + .06, .023], [v + .074, h + .244, .184], k > 0 ? trim : PAPER);
        a.box([v - .065, h + .115, .184], [v + .067, h + .147, .19], sign);
      }
      for (let i = 0; i < 3; i++) {
        const y = 1.43 + i * .209;
        a.box([x - .15, y, 0], [x + .15, y + .14, .041], i === n % 3 ? sign : trim);
        for (const w of [-.087, -.02, .047]) a.box([x + w, y + .042, .041], [x + w + .042, y + .105, .049], PAPER);
      }
      break;
    }
    case 'notices': {
      const h = .88 + n % 3 * .23;
      a.box([x - .221, h, 0], [x + .221, h + .766, .043], RED_WOOD);
      for (let i = 0; i < 3; i++) {
        const y = h + .073 + .219 * i, v = x + d * .018 * (i - 1);
        a.box([v - .168, y, .043], [v + .168, y + .175, .055], i === n % 3 ? sign : PAPER);
        a.box([v - .072, y + .105, .055], [v + .072, y + .177, .065], BRASS);
      }
      break;
    }
    case 'forge': {
      a.box([x - .181, .436, 0], [x + .181, 1.949, .052], iron);
      for (const h of [.49, 1.86]) a.box([x - .191, h, .053], [x + .191, h + .038, .117], trim);
      for (let k = 0; k < 3; k++) {
        const v = x - .116 + .116 * k, y = 1.59 - (n + k) % 5 * .137;
        a.tube([[v, .54, .083], [v, y, .083]], .029, k === n % 3 ? BRASS : STEEL, 5);
        a.box([v - .048, y - .058, .062], [v + .048, y + .051, .158], k === n % 3 ? sign : INOX);
      }
      break;
    }
  }
}
export function shopfront(f: Frame, house: BuiltRoom, q: StreetSite, style: Finish): void {
  const { s } = f, n = house.made.line.seed, x = (q.hole.wide / 2 + q.wide / 2) * .5 * (n % 2 ? -1 : 1);
  clad(f, house, q, style);
  fittings(f, q.purpose === 'secret' ? -Math.abs(x) : x, n, style);
  const short = q.wide / 2 - .09;
  if (q.rear) {
    // Both mouths of a delivery passage bear the same two lamps.
    for (const end of [0, -depthOf(q)]) s.at([0, 0, end], end ? 180 : 0, () => {
      for (const v of [-.46, .46])
        s.box([v - .125, 2.475, .003], [v + .125, 2.555, .052], plain(style.warm, { glow: .74 }));
    });
  } else if (q.purpose === 'fight') {
    for (const side of [-1, 1]) {
      const u = side * (short - .101);
      s.box([u - .059, .12, 0], [u + .059, 2.64, .113], sign);
      for (let k = 0; k < n % 3 + 1; k++) {
        const y = .94 + .19 * k;
        s.box([u - .073, y, .114], [u + .073, y + .069, .138], BRASS);
      }
    }
  }
  if (q.construction !== 'cut' && q.construction !== 'through') {
    // The sides of an independent kiosk are visible at its return.
    for (const side of [-1, 1]) {
      const u = side * (short + .212);
      for (const y of [.19, q.high - .26]) s.box([u - .026, y, -depthOf(q)], [u + .026, y + .083, 0], style.trim);
    }
    for (const z of [0, -depthOf(q)])
      s.box([-short - .24, q.high, z - .026], [short + .24, q.high + .12, z + .027], iron, { skip: 'yY' });
  }
}
