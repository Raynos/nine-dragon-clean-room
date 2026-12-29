import { BRASS, DARK, INOX, PAPER, STEEL, WOOD, p, painted, plain, wire } from '../../look/things/make';
import { drawCourt, type CourtStyle, type Wear } from '../../zone/rooms/street/court-build';
import { STOREY } from '../../zone/rooms/street/gallery';
import { enamel, iron, supports, vermilion } from './girders';
import { moon, signal } from './hoops';
import { academy, bridges, makers, pastry, street, wings } from './site';

const stone = p('paving-slabs', [1.27, 1.16, .99], { grime: .71, wet: .54 });
const cream = p('tile-worn', [1.48, 1.27, 1.061], { grime: .38, wet: .67 });
const pine = p('wood-planks', [1.29, .93, .74], { grime: .32, wet: .38 });
const foil = p('metal-sheet', [.741, .822, .786], { grime: .67, wet: .72 });
const red = painted([.719, .219, .031], { wet: .33 });
const warm = plain([1, .689, .347], { glow: .51 });
const finish: Wear = { trim: vermilion, front: cream, paving: stone, body: iron, roof: foil, rim: enamel, rear: pine,
  lamp: [1, .739, .41], cloth: [.926, .756, .371], warm: [1, .671, .458], paint: [.317, .092, .036], lampSide: 1 };

const yard: CourtStyle = {
  finish,
  landing(f, { span, target }) {
    const { s } = f;
    const [a, b] = span.ends, end = (a!.z + b!.z) / 2, centre = (a!.x + b!.x) / 2;
    if (!target) {
      // Bare timber on the short spans between the two back doors.
      for (let z = span.start + .194; z < end; z += .311)
        s.box([a!.x + .134, span.bottom, z - .044], [b!.x - .134, span.bottom + .004, z + .044], WOOD);
      return;
    }
    for (const { x, z } of span.ends) {
      const h = span.rise + 2.81, u = x + (x > centre ? .052 : -.052);
      s.box([u - .059, .09, z - .118], [u + .059, 1.575, z + .054], vermilion);
      s.box([u - .065, 1.31, z - .121], [u + .065, 1.544, z + .059], warm);
      s.box([u - .07, span.rise + .025, span.start - .07], [u + .07, h, span.start + .07], enamel);
      wire(s, [u, h - .176, span.start], [u, 1.478, z], .22, .015, DARK);
    }
    s.box([a!.x - .157, span.rise + 2.78, span.start - .13], [b!.x + .157, span.rise + 2.89, span.start + .13], vermilion);
    for (let i = 0; i < 3; i++)
      s.box([centre - .155 + i * .155, span.rise + 2.758, span.start + .117], [centre - .081 + i * .155, span.rise + 2.92, span.start + .157], BRASS);
    s.lamp({ at: [a!.x + .14, 1.473, end - .51], kind: 'lamp', colour: finish.lamp, reach: 4.8, power: 21 });
  },
  room(f, _house, q, i) {
    const { s } = f, edge = q.wide / 2, gap = q.hole.wide / 2, half = (edge + gap) / 2;
    const paper = q.turn < 0, fit = Math.min(.478, (edge - gap) / 2 - .093);
    if (q.purpose === 'fight') {
      // The amber disc on the signal climbs with the practice floors.
      const level = Math.floor(i / 3);
      signal(s, -half, level);
      for (let j = 0; j <= level; j++) {
        const x = half - .277 + j * .178;
        s.box([x - .047, .948, -.009], [x + .047, 1.511, .054], BRASS);
      }
      for (const k of [-1, 1]) {
        const z = -1.491 - level * .733;
        s.box([k * (edge - .097) - .041, .298, z - .51], [k * (edge - .097) + .041, 1.884, z + .45], level % 2 ? red : enamel);
      }
    } else if (paper) {
      // The west stairs show cane, sizing and drying linen in sequence.
      const stage = Math.min(4, 1 + Math.floor((i - 12) / 2));
      const h = q.purpose === 'home' ? 1.426 : 1.696;
      s.box([-half - fit, h + fit, -.007], [-half + fit, h + fit + .065, .174], pine);
      moon(s, -half, h, .128, fit, stage, f.phone);
      if (stage === 4 && q.purpose === 'home') {
        s.box([half - .274, .766, 0], [half + .274, 1.242, .055], vermilion);
        s.box([half - .165, .998, .054], [half + .166, 1.049, .07], PAPER);
      }
    } else {
      const y = q.rear ? 1.681 : 1.166;
      const paint = i < 3 ? BRASS : i < 6 ? red : i < 9 ? enamel : foil;
      s.box([-half - fit, y - .333, -.003], [-half + fit, y + .332, .067], iron);
      for (let n = 0; n <= i % 3; n++) {
        const h = y - .199 + n * .153;
        s.box([-half - fit + .046, h, .067], [-half + fit - .051, h + .082, .1], paint);
      }
    }
    if (q.rear) {
      // The same fragment of moon or route colour at the other exit.
      s.at([0, 0, -6], 180, () => {
        if (paper) {
          s.box([-half - fit, 1.542 + fit, -.01], [-half + fit, 1.591 + fit, .107], WOOD);
          moon(s, -half, 1.54, .097, fit, i % 3 + 1, f.phone);
        } else {
          s.box([-half - .238, .68, -.003], [-half + .237, 1.698, .031], enamel);
          for (let n = 0; n <= Math.floor(i / 3); n++)
            s.box([-half - .185, .791 + n * .197, .031], [-half + .181, .851 + n * .197, .047], BRASS);
        }
      });
    }
  },
  floor(f, wing, level) {
    if (!level) supports(f, wing);
    const { s } = f, y = level * STOREY;
    if (wing === makers && level === 2) {
      // The story paints the pastry goods above this permanent top.
      // Local paper-wing +x points south and +z points west.
      const { centre, size } = pastry, x = centre.z - wing.at[2], z = wing.at[0] - centre.x;
      const a = size.width / 2, b = size.depth / 2, h = size.height;
      f.solid([x - b, y, z - a], [x + b, y + h, z + a], false, true);
      s.at([x, y, z], 90, () => {
        s.box([-a, h - .09, -b], [a, h, b], enamel);
        s.box([-a + .04, .098, -b + .034], [a - .04, h - .09, b - .052], iron);
        for (const side of [-1, 1]) {
          const u = (a - .081) * side;
          for (const d of [-.201, .201]) s.box([u - .041, 0, d - .036], [u + .041, h - .07, d + .036], pine);
          s.box([-.768, .107, side * .219 - .018], [.768, .181, side * .219 + .018], vermilion);
        }
        for (const u of [-.566, 0, .566]) {
          s.box([u - .261, .186, .214], [u + .261, .773, .241], pine);
          s.box([u - .097, .655, .24], [u + .097, .701, .27], BRASS);
        }
      });
    }
    const z = wing.walk + .063;
    for (const x of [-10.78, -7.57, -4.38, -1.31, 1.73, 4.67, 7.64, 10.85]) {
      if (wing.ports.some(g => g.level === level && g.side === 'front' && Math.abs(x - g.centre) < g.width / 2 + .61)) continue;
      if (wing === makers) {
        if (Math.abs(x - level * 2) < .84) continue;
        s.box([x - .03, y + .79, z - .078], [x + .03, y + .998, z + .126], BRASS);
        moon(s, x, y + .518, z + .095, .352, level === 2 ? 4 : 1 + (Math.floor(x + 14) + level) % 4, f.phone);
      } else {
        const redFlag = (x < 0) === (level % 2 === 0);
        const size = redFlag ? .75 : .413, h = y + .893;
        s.box([x - .588, h - .049, z - .05], [x + .588, h + .031, z + .102], STEEL);
        s.quad([x - .482, h - size, z + .139], [x + .399, h - size + .106, z + .179],
          [x + .482, h, z + .077], [x - .482, h, z + .077], redFlag ? vermilion : cream);
      }
    }
  },
  roof(f, wing, top) {
    const { s } = f;
    if (wing === academy) {
      for (const x of [-4.44, -.947, 2.52]) {
        const width = x < 0 ? 1.18 : 1.97;
        s.box([x - width, top, -4.398], [x + width, top + .85, -1.8], iron);
        s.box([x - width - .07, top + .809, -4.46], [x + width + .064, top + .899, -1.746], vermilion);
        for (let i = 0; i < 4; i++) {
          const y = top + .212 + i * .143;
          s.box([x - width + .134, y, -1.82], [x + width - .135, y + .052, -1.685], INOX);
        }
      }
      return;
    }
    // Flat stacks of hoops and a covered drying table on the low wing.
    for (const x of [-4.25, .41, 4.08]) {
      s.box([x - 1.256, top, -4.4], [x + 1.252, top + .249, -1.892], pine);
      const count = x < 0 ? 3 : x < 2 ? 4 : 6;
      for (let i = 0; i < count; i++) {
        const y = top + .31 + i * .095;
        s.tube([[x, y, -3], [x, y + .064, -3]], .975 - .045 * i, i % 2 ? WOOD : PAPER, f.phone ? 9 : 15, true);
      }
      for (const k of [-1, 1]) s.box([x + k - .042, top + .22, -3.05], [x + k + .042, top + .875, -2.958], enamel);
    }
  },
};
export const { shapes, houses } = drawCourt(street, wings, bridges, yard);
