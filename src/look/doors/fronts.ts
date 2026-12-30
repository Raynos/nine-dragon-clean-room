// Shop fronts and signs (row L24b). A front fills a hole 2 to 6 m wide in a wall at z = 0, its origin the lower middle of the hole.
//   open   lit from inside, goods within reach on a counter, a gap to walk in by at one end, lamps and cloth that move
//   shut   a shutter, boards, a gate or paper over dark glass, and not one lamp
// Signs say only words out of src/look/signs.ts, which somebody has checked.
import type { Paint, Shape, V3 } from '../parts/shape';
import { COLD, GOLD, GREEN, PINK, RED, TEAL, WARM, neonSign, signBoard } from '../parts/parts';
import { SIGNS } from '../signs';
import { ROOMS } from '../parts/panes';
import { BARE, BLACK, BRASS, CARD, CHINA, CLOTHS, DARK, ENAMEL, INOX, PALE, PAPER, PLANK, PLASTICS, RED_WOOD, RUB, STEEL, WOOD, WORN_INOX, ball, between, bowl, can, cloth, dye, dyed, hung, least, p, painted, pick, plain, plastic, soft, turned, wire, worn, type Dice, type RGB } from '../things/make';
import { goods } from '../things/home';
import { roast, slats } from '../things/work';
import { dice } from '../stand/street';
import { gate, type Swing } from './doors';
import { smithsGoods, smithy, tailorsGoods, wardrobe } from './insides';

export const TRADES = ['noodles', 'roast', 'herbs', 'tea', 'fruit', 'electric', 'tailor', 'hardware', 'cakes', 'fish'] as const;
/** and those of one place only, which a street never gets by chance */
export type Trade = typeof TRADES[number] | 'smith' | 'coats';
interface Sells { word: string; upright: string; neon: string; colour: RGB; room: number; counter: Paint; light: RGB }
const T = (word: string, upright: string, neon: string, colour: RGB, room: number, counter: Paint, light: RGB = WARM): Sells => ({ word, upright, neon, colour, room, counter, light });
const GREENT = p('tile-worn', [.45, 1.05, .75], { wet: .5, grime: .6 }), WHITET = p('tile-white', [1, .95, .85], { wet: .4, grime: .8 });
/** (`neon` is empty where the word has not been bent in tube) what a trade shows: its boards, its colour, the room behind, what its counter is faced with */
export const SELLS: Record<Trade, Sells> = {
  noodles: T('congee', 'wonton', '麵', RED, ROOMS.noodleShop, GREENT), roast: T('roast', 'restaurant', '燒臘', RED, ROOMS.roast, WHITET), herbs: T('herbalist', 'pharmacy', '藥', PINK, ROOMS.herbs, WOOD, GOLD), tea: T('teahouse', 'herbal', '茶', PINK, ROOMS.tea, WOOD),
  fruit: T('store', 'wanhinglung', '市', GOLD, ROOMS.goods, PLANK), electric: T('radio-repair', 'electric', '電', TEAL, ROOMS.repairs, painted([.08, .16, .2]), COLD), tailor: T('tailor', 'wanhinglung', '', PINK, ROOMS.tailor, WOOD, [1, .8, .55]),
  hardware: T('hardware', 'wanhinglung', '', GOLD, ROOMS.repairs, STEEL, COLD), cakes: T('cakes', 'wanhinglung', '', GOLD, ROOMS.tea, WHITET, GOLD), fish: T('seafood', 'wanhinglung', '海鮮', GREEN, ROOMS.goods, GREENT, COLD),
  smith: T('hardware', 'wanhinglung', '', GOLD, ROOMS.workshop, dye(PLANK, .7), [1, .92, .82]), coats: T('tailor', 'wanhinglung', '', PINK, ROOMS.tailor, WOOD, [1, .86, .68]),
};
export interface FrontSet { /** Keep the walk clear where the opposite lintel is within reach. */ canopy?: boolean; seed: number; open: boolean; wide: number; high?: number; trade?: Trade; /** metres of real floor behind the hole: a painted wall closes it. 0: a real room is there */ deep?: number; /** where the goods on its counter go, if not into `s` */ small?: Shape }

function stock(s: Shape, r: Dice, t: Trade, a: number, b: number, h: number): void {
  const w = b - a, each = (step: number, draw: (x: number, i: number) => void): void => { const n = Math.max(1, Math.floor(w / step)); for (let i = 0; i < n; i++) draw(a + (i + .5) * w / n, i); }, y = .97, z = -.18;
  if (least(s) > .1) { s.box([a + .1, y, -.4], [b - .1, y + .22, .02], dyed([.3, .16, .07]), { skip: 'y' }); return; }
  if (t === 'smith') smithsGoods(s, r, a, b, y);
  else if (t === 'coats') tailorsGoods(s, r, a, b, y);
  else if (t === 'noodles') { each(.62, (x, i) => { if (i % 3 === 1) for (let k = 0; k < 3; k++) for (let j = 0; j < 4 + (k * 7 + i) % 4; j++) bowl(s, [x - .17 + k * .17, y + j * .026, z], .072, .055, CHINA, CHINA, 10); else { turned(s, [x, y, z], [[.2, 0], [.215, .02], [.215, .24], [.2, .24], [.2, .18], [0, .18]], INOX, 18, { paints: [INOX, INOX, INOX, WORN_INOX, dyed([.3, .17, .06], { wet: 1 })] }); s.tube([[x + .05, y + .2, z], [x + .16, y + .42, z + .1]], .009, INOX, 5); } }); for (let i = 0; i < 9; i++) s.tube([[a + .12 + i * .008, y, .02], [a + .1 + i * .012, y + .22, .02 + (i % 3) * .01]], .0035, PALE, 3); can(s, [a + .13, y, .025], .045, .11, dyed([.3, .2, .08]), 10); }
  else if (t === 'roast') { s.tube([[a + .05, h - .55, -.12], [b - .05, h - .55, -.12]], .014, INOX, 7); each(.17, (x) => { if (r() < .93) roast(s, r, x, h - .56, -.12); }); s.box([a + .1, y, -.4], [a + .8, y + .06, .0], PALE, { bevel: .012 }); for (let i = 0; i < 9; i++) s.box([a + .2 + i * .045, y + .06, -.3], [a + .235 + i * .045, y + .1, -.12], dyed([.32, .1, .03], { wet: .9 }), { bevel: .008 }); each(.5, (x, i) => { if (i > 1) s.box([x - .19, y, -.36], [x + .19, y + .05, -.02], WORN_INOX, { bevel: .01 }); }); }
  else if (t === 'herbs' || t === 'cakes') each(.3, (x, i) => { const q = .11, H = t === 'herbs' ? .24 : .1; if (t === 'herbs') { turned(s, [x, y, z], [[q * .85, 0], [q, .03], [q, H], [q * .7, H + .03]], plain(pick(r, [[.18, .1, .04], [.3, .2, .08], [.1, .13, .05], [.24, .07, .04]] as RGB[]), { wet: .9 }), 12); turned(s, [x, y + H + .03, z], [[q * .75, 0], [q * .75, .03], [0, .05]], RED_WOOD, 12); } else { s.box([x - .13, y, z - .15], [x + .13, y + .02, z + .15], WORN_INOX); for (let k = 0; k < 9; k++) turned(s, [x - .08 + (k % 3) * .08, y + .02, z - .1 + Math.floor(k / 3) * .1], [[.03, 0], [.034, .03], [.02, .045], [0, .047]], plain(pick(r, [[.6, .36, .1], [.6, .5, .3], [.5, .18, .08]] as RGB[]), { wet: .4 }), 8); } void i; });
  else if (t === 'tea') each(.42, (x, i) => { if (i % 2) { turned(s, [x, y, z], [[.07, 0], [.1, .06], [.09, .13], [.03, .17], [0, .18]], dyed([.17, .06, .03], { wet: .6 }), 14); s.tube([[x + .08, y + .06, z], [x + .15, y + .14, z]], .012, dyed([.17, .06, .03], { wet: .6 }), 6, true); } else for (let k = 0; k < 6; k++) can(s, [x - .1 + (k % 3) * .1, y + Math.floor(k / 3) * .16, z], .045, .155, pick(r, [painted([.3, .05, .03]), painted([.04, .16, .1]), BRASS]), 11); });
  else if (t === 'fruit' || t === 'fish') each(.62, (x) => s.at([x, y - .04, -.17], 0, () => { slats(s, r, .56, .5, .13); if (t === 'fish') { s.box([-.26, .08, -.23], [.26, .11, .23], plain([.55, .66, .7], { wet: .9 })); for (let k = 0; k < 6; k++) soft(s, [-.19 + k * .075, .11, between(r, -.03, .03)], [.065, .045, .3], plain(pick(r, [[.3, .34, .36], [.42, .13, .1], [.2, .24, .27]] as RGB[]), { wet: 1, metal: .4 }), k, 7, 2); } else { const c = pick(r, [[.55, .2, .01], [.42, .03, .02], [.14, .28, .04], [.5, .38, .04], [.4, .3, .1]] as RGB[]); for (let k = 0; k < 26; k++) ball(s, [-.21 + (k % 6) * .083 + (k > 23 ? .04 : 0), .14 + (k > 23 ? .05 : 0), -.17 + Math.floor(k / 6) * .1], .043, plain(c.map((v) => v * between(r, .7, 1.15)) as unknown as RGB, { wet: .4 }), 7); s.tube([[.2, .1, .2], [.2, .36, .2]], .004, PALE, 3); s.box([.12, .27, .2], [.28, .38, .206], CARD); } }));
  else if (t === 'tailor') each(.5, (x, i) => { for (let k = 0; k < 3; k++) s.at([x, y + .055 + k * .1, z], 0, () => s.tube([[-.21, 0, 0], [.21, 0, 0]], .052, dyed(CLOTHS[(i * 3 + k) % 8]!), 10, true)); });
  else each(.4, (x, i) => { if (t === 'electric' && i % 2 === 0) { const c = pick(r, [WOOD, plastic(PLASTICS[0]!), plastic(PLASTICS[4]!)]); s.box([x - .17, y, z - .08], [x + .17, y + .22, z + .08], c, { bevel: .012 }); s.box([x - .15, y + .04, z + .08], [x + .03, y + .19, z + .084], BLACK); s.box([x + .06, y + .12, z + .08], [x + .15, y + .19, z + .084], plain([1, .65, .25], { glow: .15 })); s.tube([[x + .14, y + .22, z], [x + .1, y + .5, z]], .004, INOX, 4); } else goods(s, r, x - .19, x + .19, y, z - .12, z + .12, .26, 'mixed'); });
}

/** A shop front. Gives back what swings in it. */
export function front(s: Shape, o: FrontSet): Swing[] {
  const r = dice(o.seed * 131 + 9), t = o.trade ?? TRADES[(o.seed * 3) % TRADES.length]!, k = SELLS[t], w = o.wide / 2, h = o.high ?? 2.6, deep = o.deep ?? 1.35, back = -deep, wood = dye(pick(r, [WOOD, RED_WOOD, painted([.06, .2, .14]), painted([.06, .16, .22]), STEEL]), between(r, .8, 1.1)), out: Swing[] = [], left = r() < .5 ? -1 : 1, small = least(s) > .1;
  for (const a of [-1, 1]) worn(s, [a > 0 ? w - .1 : -w, 0, -.14], [a > 0 ? w : -w + .1, h, .05], wood, BARE, .012); worn(s, [-w, h - .18, -.14], [w, h, .07], wood, BARE, .012); s.box([-w - .06, -.02, -.3], [w + .06, .035, .2], p('paving-slabs', o.open ? [1.5, 1.45, 1.35] : [.8, .8, .82], { wet: .6, grime: o.open ? .1 : 1 }), { bevel: .012, skip: 'y' });
  if (!o.open) { shutUp(s, r, w, h, wood); return out; }
  // its floor, sides, ceiling, and what is painted on the far wall
  if (deep) { const side = p('tile-white', [.95, .85, .65], { grime: .7 }); s.quad([-w, .03, -.14], [w, .03, -.14], [w, .03, back], [-w, .03, back], p('tile-mosaic', [1.1, 1, .9], { wet: .4 })); s.quad([-w, 0, -.14], [-w, 0, back], [-w, h, back], [-w, h, -.14], side); s.quad([w, 0, back], [w, 0, -.14], [w, h, -.14], [w, h, back], side); s.quad([-w, h, back], [w, h, back], [w, h, -.14], [-w, h, -.14], p('concrete-plain', [.9, .75, .55], { grime: 1 })); if (t === 'smith') smithy(s, r, { w, h, back, left }); else { if (t === 'coats') wardrobe(s, { w, h, back, left }); s.pane({ at: [-w, .0, back], wide: o.wide, tall: h, room: k.room, lit: t === 'coats' ? .8 : 1 }); } }
  // the counter leaves a way in of 1.1 m at one end
  const a = left < 0 ? -w + 1.2 : -w + .1, b = left < 0 ? w - .1 : w - 1.2; if (b - a > .7) {
    s.box([a, .03, -.45], [b, .92, .05], k.counter, { bevel: .015, skip: 'yY' }); s.box([a + .03, .03, .05], [b - .03, .14, .056], BLACK, { skip: 'z' }); worn(s, [a - .03, .92, -.5], [b + .03, .97, .12], t === 'tea' || t === 'herbs' || t === 'tailor' || t === 'coats' ? WOOD : WORN_INOX, INOX); stock(o.small ?? s, r, t, a + .05, b - .05, h);
    if (!small && r() < .6 && t !== 'fruit' && t !== 'smith' && t !== 'coats') { const g = plain([.05, .075, .075], { wet: 1, metal: .3 }), x1 = Math.min(b, a + 1.5); for (const x of [a + .02, x1 - .02]) s.box([x - .01, .97, .02], [x + .01, 1.36, .04], INOX); s.box([a, 1.36, -.12], [x1, 1.375, .05], g); s.box([a, 1.02, .035], [x1, 1.03, .045], INOX); s.box([a, 1.355, .035], [x1, 1.37, .05], INOX); }
    if (!small) for (let i = 0; i < 3; i++) s.box([a + .15 + i * .3, .5, .051], [a + .38 + i * .3, .8, .054], pick(r, [PAPER, dyed([.4, .05, .04]), dyed([.36, .28, .07])]), { skip: 'z' });
  }
  const X = left < 0 ? -w + .65 : w - .65; // the way in, its light and its short cloth
  if (!small) out.push({ at: [X, h - .2, -.05], far: .16, every: 2.6 + r(), seed: o.seed, draw: (q) => { const c = dyed(CLOTHS[(o.seed * 5) % 8]!); q.tube([[-.52, 0, 0], [.52, 0, 0]], .012, PALE, 6); for (let i = 0; i < 3; i++) hung(q, [-.5 + i * .34, -.18 + i * .34], .01, .5, 0, c, { folds: 1.5, deep: .012, seed: i }); } });
  const n = Math.max(1, Math.round(o.wide / 1.35)); for (let i = 0; i < n; i++) { const x = -w + o.wide * (i + .5) / n, bulb = plain(k.light, { glow: .75 }), shade = painted(pick(r, [[.3, .05, .03], [.05, .17, .11], [.06, .14, .22]] as RGB[]), { wet: .5 }), kind = r(); if (Math.abs(x - X) > .5 || i === 0) out.push({ at: [x, h - .16, .0 - .25], far: .05, every: 3 + i * .4, seed: o.seed + i, draw: (q) => { wire(q, [0, 0, 0], [0, -.34, 0], 0, .005); if (kind < .6) { turned(q, [0, -.5, 0], [[.18, 0], [.15, .06], [.05, .13], [.03, .17]], shade, 14); turned(q, [0, -.497, 0], [[.03, .13], [.165, .002]], ENAMEL, 14); } if (kind < .6) can(q, [0, -.5, 0], .036, .08, bulb, 9); else { turned(q, [0, -.44, 0], [[.02, 0], [.024, .02], [.02, .085], [.007, .11]], BLACK, 8); turned(q, [0, -.53, 0], [[0, 0], [.022, .006], [.038, .028], [.04, .045], [.032, .07], [.019, .095]], bulb, 10); } } }); if (i % 2 === 0) s.lamp({ at: [x, h - .75, -.15], colour: k.light, power: 34, reach: 7.5, kind: 'room' }); }
  if (r() < .7) { s.tube([[-w + .16, h - .24, .03], [w - .16, h - .24, .03]], .017, plain(k.colour, { glow: .8 }), 6, true); s.lamp({ at: [0, h - .4, .35], colour: k.colour, power: 18, reach: 6, kind: 'sign' }); }
  if (o.canopy !== false) canopy(s, r, w, h, !small); return out;
}
function canopy(s: Shape, r: Dice, w: number, h: number, near: boolean): void {
  const y = h + .28, W = w + .2, d = between(r, .8, 1.25), k = r();
  if (k < .5) {
    const c = dyed(pick(r, CLOTHS), { wet: .8 }), b = r() < .6 ? dye(c, .45) : dyed([.35, .32, .25], { wet: .8 }), m = Math.round(w * 5);
    cloth(s, (u, v) => [(u - .5) * W * 2, y - (1 - v) * .42 - Math.sin(u * w * 7) ** 2 * .03 * (1 - v), (1 - v) * d], near ? m * 2 : m, near ? 4 : 1, c, { stripes: b });
    cloth(s, (u, v) => [(u - .5) * W * 2, y - .42 - (1 - v) * (.16 + Math.abs(Math.sin(u * w * 8)) * .05), d + .008], near ? m * 2 : m, 1, c, { stripes: b });
    if (s.panels) {
      // He can land on these. Lay the canvas over a light timber frame,
      // with the slats following the mean of the scallops in the cloth.
      const drop = .435, run = d - .04, front = y - drop * run / d - .058;
      s.panel([0, y - drop * .5, d / 2], 2 * W, d, drop, .09, 'wood');
      for (let j = 0; j < 4; j++) {
        const z = .05 + (run - .05) * j / 3, top = y - drop * z / d - .025;
        s.box([-W, top - .033, z - .021], [W, top, z + .021], WOOD);
      }
      for (const x of [-W + .05, W - .05]) {
        s.tube([[x, y - .084, 0], [x, front - .023, run]], .028, WOOD, 5, true);
        s.tube([[x, y - .76, .02], [x, front - .023, run]], .014, STEEL, 5);
      }
      return;
    }
  } else {
    const c = p('roof-tin', [1.05, 1, .95], { wet: .8, grime: 1 }), n = Math.max(1, Math.round(w));
    for (let i = 0; i < n; i++) {
      const a = -W + 2 * W * i / n - .05, e = -W + 2 * W * (i + 1) / n + .05, q = i % 2 * .014, x = dye(c, between(r, .6, 1.15)), D = d + between(r, -.08, .08);
      s.quad([a, y - .3 + q, D], [e, y - .3 + q, D], [e, y + q, 0], [a, y + q, 0], x);
      const depth = s.panels ? .096 : .012, low = y + q - depth;
      s.quad([e, low - .3, D], [a, low - .3, D], [a, low, 0], [e, low, 0], dye(x, .5));
      if (s.panels) {
        s.panel([(a + e) / 2, y + q - .15, D / 2], e - a, D, .3, depth);
        // The folded face and side returns close the frame at the corners.
        s.quad([a, low - .3, D], [e, low - .3, D], [e, y + q - .3, D], [a, y + q - .3, D], STEEL);
        for (const u of [a, e]) {
          const l = u === a ? 0 : D, r = D - l;
          s.quad([u, low - .3 * l / D, l], [u, low - .3 * r / D, r], [u, y + q - .3 * r / D, r], [u, y + q - .3 * l / D, l], STEEL);
        }
      }
      // Hang the rigid roof from the lintel. A low strut crossed the lens at
      // the tea shop. Bolt each tie to its own sheet, including the stagger.
      const tie = (u: number): void => {
        const z = D - .04, v = y + q - .3 * z / D;
        s.tube([[u, y + .32, 0], [u, v, z]], .015, STEEL, 4);
        if (near) s.quad([u - .034, y + .26, .01], [u + .034, y + .26, .01], [u + .034, y + .38, .01], [u - .034, y + .38, .01], STEEL);
      };
      if (i === 0) tie(-W + .05);
      if (i === n - 1) tie(W - .05);
    }
    return;
  }
  for (const x of [-W + .05, W - .05]) s.tube([[x, y - .75, .02], [x, y - .36, d - .04]], .014, STEEL, 5);
}
/** A roller shutter that is down, `w` to each side and `h` high, with its box over it. The wall is at z = 0, it runs .12 behind it */
export function shutter(s: Shape, r: Dice, w: number, h: number): void { const z = -.12; s.quad([-w + .1, .06, z], [w - .1, .06, z], [w - .1, h - .18, z], [-w + .1, h - .18, z], p('metal-shutter', pick(r, [[.5, .6, .6], [.6, .42, .34], [.4, .5, .42]] as RGB[]), { wet: .7, grime: 1 })); s.box([-w + .1, .03, z - .02], [w - .1, .11, z + .035], STEEL, { bevel: .01 }); worn(s, [-w - .04, h - .1, -.1], [w + .04, h + .26, .17], p('metal-sheet', [.65, .66, .68], { wet: .7, grime: 1 }), RUB, .02); for (const x of [-w * .5, w * .5]) s.box([x - .05, .1, z + .03], [x + .05, .2, z + .07], BRASS, { bevel: .01 }); }
function shutUp(s: Shape, r: Dice, w: number, h: number, wood: Paint): void {
  const k = Math.floor(r() * 4), z = -.12; s.box([-w, 0, -.3], [w, h, -.28], BLACK, { skip: 'xXyYz' });
  if (k === 0) shutter(s, r, w, h);
  else if (k === 1) { const n = Math.round(w * 2 / .3); for (let i = 0; i < n; i++) { const a = -w + .1 + (2 * w - .2) * i / n, e = -w + .1 + (2 * w - .2) * (i + 1) / n; worn(s, [a + .004, .05, z - .04], [e - .004, h - .18, z + r() * .014], dye(i === 3 ? PALE : PLANK, between(r, .5, .95)), PLANK, .005, 'z'); } for (const y of [.7, 1.75]) s.box([-w + .06, y, z + .02], [w - .06, y + .08, z + .065], STEEL, { bevel: .008 }); s.box([-.06, .62, z + .065], [.06, .74, z + .1], BRASS, { bevel: .01 }); } // numbered boards set in a groove, and two bars across
  else { const g = k === 2 ? plain([.02, .026, .03], { wet: .8, metal: .2 }) : dyed([.2, .17, .11]), n = Math.max(2, Math.round(w * 2 / 1.1)); s.box([-w + .1, .05, z - .05], [w - .1, .6, z], wood, { skip: 'z' }); for (let i = 0; i < n; i++) { const a = -w + .1 + (2 * w - .2) * i / n, e = -w + .1 + (2 * w - .2) * (i + 1) / n; s.box([a + .04, .6, z - .04], [e - .04, h - .22, z - .03], g); s.box([a, .6, z - .06], [a + .04, h - .18, z + .01], wood); if (k === 3 && !least(s)) for (let j = 0; j < 5; j++) { const X = between(r, a + .06, e - .4), y = between(r, .65, h - .7); s.box([X, y, z - .03], [X + .32, y + .42, z - .026 + j * .001], pick(r, [PAPER, dyed([.28, .25, .18]), dyed([.4, .36, .26])]), { skip: 'zxXyY' }); } } gate(s, -w + .12, w - .12, h - .2, -.03, .2); s.box([-.06, .98, .0], [.06, 1.1, .045], BRASS, { bevel: .01 }); }
}

/** How wide a sign's art is for its height, as the sheet of signs draws it: a board drawn to another shape has stretched letters. */
export function signShape(id: string): number { const q = SIGNS.find((x) => x.id === id); if (!q) throw new Error(`no such sign: ${id}`); const n = [...q.text].length, m = q.style === 'neon' ? 34 : 22, en = q.en ? q.en.length * 34 : 0; return ((q.vertical ? 94 : Math.max(94 * n, en)) + m * 2) / ((q.vertical ? 94 * n : 94 + (q.en ? 74 : 0)) + m * 2); }
const lampOver = (s: Shape, x: number, y: number, out: number, on: boolean, power = 12): void => { s.tube([[x, y, 0], [x, y + .22, .06], [x, y + .22, out - .1], [x, y + .1, out]], .012, DARK, 5); turned(s, [x, y - .03, out], [[.11, 0], [.09, .05], [.03, .13]], painted([.05, .15, .1], { wet: .6 }), 10); if (on) { can(s, [x, y - .035, out], .035, .03, plain(WARM, { glow: .7 }), 7); s.lamp({ at: [x, y - .2, out], colour: WARM, power, reach: 3.5, kind: 'sign' }); } };
/** The long painted board over a front, on its own planks, with lamps bent over it. The origin is its lower middle at the wall. */
export function shopBoard(s: Shape, id: string, o: { wide: number; tall?: number; lit?: boolean; seed: number }): void {
  const r = dice(o.seed + 17), w = o.wide / 2, h = o.tall ?? .72, c = dyed(pick(r, [[.2, .03, .02], [.04, .12, .08], [.05, .06, .13], [.09, .05, .03]] as RGB[]), { wet: .5, grime: .8 }), W = Math.min(o.wide - .3, (h - .14) * signShape(id)), H = W / signShape(id), n = 3; for (let i = 0; i < n; i++) s.box([-w, i * h / n + .004, .05], [w, (i + 1) * h / n - .004, .1 + (i % 2) * .005], dye(c, between(r, .75, 1.2)), { bevel: .006, skip: 'z' });
  for (const y of [-.05, h]) worn(s, [-w - .05, y, .02], [w + .05, y + .05, .15], RED_WOOD, BARE, .008); for (const a of [-1, 1]) worn(s, [a > 0 ? w : -w - .05, -.05, .02], [a > 0 ? w + .05 : -w, h + .05, .15], RED_WOOD, BARE, .008); s.board({ id, at: [-W / 2, (h - H) / 2, .112], wide: W, tall: H, glow: 0 });
  if (o.lit === false) return;
  // On a roof people cross, set the lamp into a metal channel just
  // above the lettering. A gooseneck here would meet a runner's chest.
  if (s.panels) s.box([-w, h + .05, .07], [w, h + .101, .182], STEEL, { skip: 'z' });
  for (let i = 0, m = Math.max(1, Math.round(o.wide / 1.6)); i < m; i++) {
    const x = -w + o.wide * (i + .5) / m, on = i !== 1 || m < 3 || r() < .6;
    if (!s.panels) { lampOver(s, x, h + .05, .5, on); continue; }
    const d = o.wide / (2 * m) - .045;
    s.tube([[x - d, h + .044, .164], [x + d, h + .044, .164]], .011, on ? plain(WARM, { glow: .47 }) : DARK, 6, true);
    if (on) s.lamp({ at: [x, h - .035, .178], colour: WARM, power: 8, reach: 3.1, kind: 'sign' });
  }
}
/** Lit boxes one above another on one steel frame that stands out from the wall: grown there over the years, no two of a width. z runs away from the wall. */
export function signStack(s: Shape, ids: readonly { id: string; tall: number; wide: number; glow?: number; light?: RGB }[], o: { off?: number; seed: number }): number {
  const r = dice(o.seed + 3), off = o.off ?? .35, all = ids.reduce((n, q) => n + q.tall + .14, 0), far = off + Math.max(...ids.map((q) => q.wide)); let y = 0;
  for (const z of [off - .05, far + .05]) s.box([-.03, -.15, z - .025], [.03, all + .1, z + .025], STEEL); for (const Y of [-.05, all * .5, all]) { s.box([-.025, Y, 0], [.025, Y + .05, far + .05], STEEL); wire(s, [0, Y + .7, 0], [0, Y + .05, far], -.01, .007, STEEL, 2); }
  for (const q of ids) { s.at([0, y, off + q.wide / 2 + between(r, 0, far - off - q.wide)], 90, () => signBoard(s, q.id, { wide: q.wide, tall: q.tall, glow: q.glow ?? .5, both: true, light: q.light })); if (!least(s)) wire(s, [.1, y + .1, off], [.05, y + q.tall, .02], .1, .008); y += q.tall + .14; } return all;
}
/** One great character over a front, on a board of planks in a steel tray, with its transformer and wires. Its lower middle is the origin. */
export function bigNeon(s: Shape, text: string, o: { size: number; colour: RGB; edge?: RGB; seed: number; lean?: number }): void {
  const r = dice(o.seed + 41), W = o.size * [...text].length + o.size * .4; for (const x of [-W * .32, W * .32]) for (const y of [.15, o.size * 1.2]) s.box([x - .03, y, 0], [x + .03, y + .06, .3], STEEL);
  s.at([0, 0, .3], o.lean ?? 0, () => neonSign(s, text, { size: o.size, colour: o.colour, edge: o.edge, power: 17, glow: .5, board: p('wood-planks', [.62, .24, .18], { wet: .9, grime: 1 }), stand: .07 })); if (least(s)) return;
  s.box([W * .5 + .06, .2, 0], [W * .5 + .3, .55, .2], painted([.16, .18, .17]), { bevel: .012 }); for (let i = 0; i < 3; i++) wire(s, [W * .5 + .1 + i * .06, .55, .1], [W * between(r, .1, .45), o.size * 1.4 + .02, .28], -.12, .009); wire(s, [W * .5 + .18, .2, .1], [W * .5 + .24, -.7, .02], .02, .011);
}
/** A long cloth with a painted board's word, hung from a pole that stands out from the wall. Draws the pole; the cloth swings. */
export function banner(s: Shape, id: string, o: { long: number; wide?: number; seed: number }): Swing {
  const W = o.wide ?? .55, c = dyed(CLOTHS[(o.seed * 3) % 8]!, { wet: .7 }); s.tube([[0, 0, 0], [0, .06, W + .35]], .02, PALE, 7, true); s.tube([[0, .7, 0], [0, .06, W + .2]], .006, STEEL, 3);
  return { at: [0, .02, .22 + W / 2], far: .13, every: 3.4, seed: o.seed, draw: (q) => q.at([0, 0, 0], 90, () => { cloth(q, (u, v) => [(u - .5) * W, -(1 - v) * o.long, Math.sin(u * 7 + v * 5) * .014 * (1.2 - v)], 6, 7, c); for (const v of [0, -o.long]) q.tube([[-W / 2 - .02, v, 0], [W / 2 + .02, v, 0]], .013, PALE, 5, true); void id; }) };
}
/** Paper lanterns on a line between two points. */
export function lanterns(s: Shape, a: V3, b: V3, o: { seed: number; count?: number; lit?: boolean; /** one of them on a longer cord: which, and how many m */ low?: readonly [number, number] }): void {
  const n = o.count ?? 5, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), sag = L * .06; wire(s, a, b, sag, .008, DARK, 11); for (let i = 0; i < n; i++) { const t = (i + .5) / n, k = 1 + ((o.seed + i * 3) % 4) * .08, x = a[0] + (b[0] - a[0]) * t, high = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, y = high - (o.low?.[0] === i ? o.low[1] : 0), z = a[2] + (b[2] - a[2]) * t, on = o.lit !== false && (o.seed + i) % 6 !== 0, c = on ? plain(i % 3 === 1 ? [1, .5, .13] : [1, .15, .05], { glow: .24 }) : dyed([.14, .04, .03]);
    s.tube([[x, high, z], [x, y - .1, z]], .005, DARK, 3); { const m = least(s) ? 4 : 11, H = .34 * k; turned(s, [x, y - .1 - H, z], Array.from({ length: m + 1 }, (_, j) => { const f = j / m; return [.07 + .11 * k * Math.sin(f * Math.PI) ** .7 + (j % 2 ? .006 : 0), f * H] as const; }), c, least(s) ? 7 : 16, { paints: Array.from({ length: m + 1 }, (_, j) => dye(c, (j % 2 ? 1.1 : .62) * (.5 + .6 * Math.sin((j / m) * 2.6 + .35)))) }); } /* the hoops show dark through the paper */ for (const v of [-.1, -.1 - .34 * k]) can(s, [x, y + v - .01, z], .075, .025, BRASS, 9); s.tube([[x, y - .1 - .34 * k, z], [x, y - .3 - .34 * k, z]], .012, dyed([.42, .05, .03]), 4); if (on && i % 2 === 0) s.lamp({ at: [x, y - .3, z + .25], colour: [1, .3, .12], power: 13, reach: 5, kind: 'lamp' }); }
}
