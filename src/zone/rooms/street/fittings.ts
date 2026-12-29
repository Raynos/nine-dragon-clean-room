// The scaffold crews work on the public side of the lock. A trial leaf
// only reaches to a worker's shoulder. The walk-in beside it is full size.
import type { Shape } from '../../../look/parts/shape';
import { BRASS, CHINA, DARK, INOX, PAPER, WOOD, p, painted, plain } from '../../../look/things/make';
import type { StreetBlock } from './block';
import type { Finish } from './shopfront';
import { clad } from './walls';
import { fitted } from './workshops';

const pale = p('paving-slabs', [.97, .91, .77], { grime: .15, wet: .18 });
const frame = painted([.13, .105, .063], { grime: .13, wet: .37 });
const copper = painted([.51, .298, .119], { grime: .19, wet: .49 });
const panel = p('wood-planks', [.96, .64, .37], { wet: .22, grime: .13 });
const jade = p('metal-green', [.87, .87, .72], { grime: .14, wet: .42 });
const reed = plain([.61, .507, .232]), blue = plain([.26, .432, .49]);
const glass = plain([.716, .69, .537], { wet: .6 });
const skin: Omit<Finish, 'pattern'> = {
  front: pale, rear: jade, roof: copper, trim: frame, colour: [.28, .216, .097],
  cloth: [.94, .79, .54], warm: [1, .784, .561], lamp: [1, .791, .553], lampSide: 1, sideBench: true,
};

// The back of each sample is physically supported by the left jamb. No
// extrapolated glow. The pale rebate catches the shop's existing light.
function trial(s: Shape, name: string, phone: boolean) {
  s.box([-.366, -.602, 0], [.366, .641, .047], frame, { skip: 'z' });
  s.box([-.317, -.539, .047], [.316, .573, .097], name === 'glaze' ? glass : panel, { skip: 'z' });
  s.box([-.316, -.567, .047], [.316, -.541, .081], CHINA, { skip: 'z' });
  s.box([-.381, -.443, .081], [.381, -.38, .269], jade, { skip: 'z' });
  for (const y of [-.232, .421]) {
    s.box([-.341, y, .046], [-.208, y + .078, .122], BRASS, { skip: 'z' });
    if (!phone) s.box([-.321, y - .016, .122], [-.288, y + .094, .151], INOX, { skip: 'z' });
  }
  switch (name) {
    case 'lined':
    case 'hem':
    case 'cloth': {
      const short = name === 'cloth', colour = short ? copper : name === 'hem' ? blue : reed;
      s.tube([[-.28, .457, .103], [-.28, .457, .209], [.28, .457, .209], [.28, .457, .103]], .018, BRASS, 5);
      const ends = short ? [.08, .056, .153, .167] : name === 'lined' ? [-.315, -.295, -.334, -.31] : [-.14, -.18, -.123, -.04];
      for (let i = 0; i < 4; i++) {
        const x = -.236 + i * .118, z = i % 2 ? .225 : .15, next = .375 - z;
        const low = ends[i], high = ends[(i + 1) % ends.length];
        s.quad([x, low, z], [x + .118, high, next], [x + .118, .45, .207], [x, .45, .207], i === 3 ? PAPER : colour);
        s.quad([x, low, z + .001], [x + .118, high, next + .001],
          [x + .118, high + .028, next + .001], [x, low + .028, z + .001], i === 3 ? colour : PAPER);
      }
      if (short) for (const x of [-.172, .173])
        s.box([x - .067, -.379, .117], [x + .067, -.234, .252], frame);
      break;
    }
    case 'rail':
      s.box([-.264, .282, .097], [.269, .361, .176], frame, { skip: 'z' });
      for (let i = 0; i < 5; i++) {
        const x = -.202 + i * .101, end = i === 4 ? .097 : .046;
        s.box([x - .025, .245, .173], [x + .025, .303, .218], i === 4 ? CHINA : BRASS);
        s.tube([[x, .252, .194], [x, end, .194], [x, end, .244], [x, end + .049, .244]], .011, BRASS, 4);
      }
      break;
    case 'blank':
      for (const x of [-.154, .135]) {
        // Hung by the heads. The last cut on the filed blank is high.
        s.box([x - .026, -.284, .118], [x + .026, .295, .169], BRASS);
        s.box([x - .083, .261, .11], [x + .083, .411, .18], BRASS);
        s.box([x - .032, .316, .097], [x + .032, .36, .211], DARK);
        if (x > 0) for (const y of [-.24, -.161, -.041])
          s.box([x + .026, y, .122], [x + (y > -.06 ? .106 : .079), y + .036, .165], BRASS, { skip: 'x' });
      }
      break;
    case 'shoes':
      for (const k of [-1, 1]) {
        const x = .141 * k, edge = x + k * .083;
        s.box([x - .105, -.379, .119], [x + .105, -.347, .249], BRASS);
        s.box([edge - .022, -.347, .119], [edge + .022, -.091, .249], BRASS, { skip: 'y' });
        if (!phone) for (const y of [-.268, -.143])
          s.box([edge - .01, y, .249], [edge + .01, y + .02, .256], DARK, { skip: 'z' });
      }
      break;
    case 'glaze':
    case 'burn': {
      const shade = name === 'burn';
      s.box([-.074, .372, .096], [.074, .464, .24], shade ? DARK : copper, { skip: 'z' });
      s.tube([[0, .398, .217], [-.158, .24, .218], [-.124, -.054, .217], [.1, -.184, .216], [.14, .108, .215]],
        .012, DARK, 4);
      s.box([.089, .064, .097], [.193, .169, .231], shade ? reed : INOX, { skip: 'z' });
      s.box([.122, .107, .23], [.16, .149, .258], shade ? frame : CHINA, { skip: 'z' });
      break;
    }
    case 'parcel':
      for (const i of [0, 1, 2]) {
        const y = -.379 + i * .163, z = i === 1 ? .218 : .176;
        s.box([-.202, y, .101], [.204, y + .161, z], i ? WOOD : frame);
        s.box([-.073, y + .047, z], [.073, y + .117, z + .022], i === 1 ? PAPER : BRASS, { skip: 'z' });
      }
      s.tube([[-.074, -.157, .243], [.077, -.102, .243]], .007, DARK, 4);
      break;
    case 'fold':
      s.box([-.224, -.379, .113], [.226, -.297, .234], PAPER);
      s.tube([[0, -.298, .167], [0, .128, .167]], .012, BRASS, 4);
      for (const k of [-1, 1]) {
        const wing = (x: number, y: number, z: number) => [k * x, y, z] as const;
        const a = wing(0, .094, .171), b = wing(.238, .286, .137), c = wing(.14, .316, .216), d = wing(0, .152, .215);
        s.quad(a, b, c, d, PAPER);
        s.quad(b, a, d, c, PAPER);
      }
      break;
    default:
      throw new Error('Missing fitting sample ' + name);
  }
}

export function fitters(b: StreetBlock) {
  return fitted(b, skin, (f, room, q, style) => {
    clad(f, room, q, style);
    const name = q.id.slice(b.card.id.length + 1), x = -(q.hole.wide + q.wide) / 4;
    f.s.at([x, 1.286, 0], 0, () => trial(f.s, name, f.phone));
    // A strip of brass returns through the reveal and carries the number
    // of the sample at both ends. Keep it out of the clear walking height.
    const width = q.hole.wide / 2, h = q.hole.high;
    for (const k of [-1, 1]) {
      const v = k * (width + .157);
      f.s.box([v - .023, .246, 0], [v + .023, h + .084, .051], copper, { skip: 'z' });
    }
    const count = b.rooms.indexOf(q) + 1;
    for (let n = 0; n < count; n++) {
      const slot = (n - (count - 1) / 2) * .123;
      f.s.box([slot - .036, h + .036, -.319], [slot + .036, h + .086, .128], BRASS);
    }
  });
}
