// The railway’s lost luggage rooms. Most of the painted work is fixed
// to the door jamb or the inner wall, clear of the real hand stations.
import type { Paint } from '../../../look/parts/shape';
import { BRASS, CHINA, DARK, INOX, STEEL, WOOD, can, p, painted, plain, type RGB } from '../../../look/things/make';
import type { BuiltRoom } from '../open/sites';
import type { StreetBlock } from './block';
import type { Frame } from './build';
import { depthOf, type StreetSite } from './plan';
import type { Finish } from './shopfront';
import { ticket } from './waybill';
import { clad } from './walls';
import { fitted } from './workshops';

const timber = p('wood-planks', [1.23, 1.06, .86], { wet: .41, grime: .55 });
const blue = painted([.033, .166, .234], { wet: .46, grime: .34 });
const milk = p('tile-worn', [1.16, 1.2, 1.08], { wet: .67, grime: .37 });
const steel = p('metal-sheet', [.64, .63, .58], { wet: .78, grime: .86 });
const rose = p('plaster-pink', [1.23, .98, .94], { wet: .29, grime: .71 });
const iron = p('metal-green', [1.22, 1.49, 1.37], { wet: .49, grime: .7 });
const orange = painted([.73, .2, .039], { grime: .56 });
const leather = p('wood-dark', [1.26, .81, .6]);
const linen = plain([.67, .543, .317]);
type Row = 'baggage' | 'signal' | 'beds' | 'bakery' | 'clinic' | 'timing';
interface Style extends Omit<Finish, 'pattern'> { row: Row }
function style(row: Row, front: Paint, rear: Paint, colour: RGB, cloth: RGB, warm: RGB): Style {
  return { row, front, rear, roof: steel, colour, cloth, trim: painted(colour, { grime: .57, wet: .58 }),
    warm, lamp: warm, footway: row === 'baggage' };
}
const rows = {
  baggage: style('baggage', milk, timber, [.052, .157, .213], [.83, .76, .49], [1, .74, .39]),
  signal: style('signal', iron, steel, [.44, .089, .029], [.87, .69, .46], [1, .63, .37]),
  bakery: style('bakery', timber, rose, [.3, .128, .069], [.95, .84, .74], [1, .77, .53]),
  beds: style('beds', rose, timber, [.219, .157, .101], [.66, .74, .77], [1, .69, .39]),
  clinic: style('clinic', milk, iron, [.049, .274, .177], [.81, .93, .89], [.89, 1, .78]),
  timing: style('timing', steel, iron, [.097, .159, .28], [.66, .77, .86], [.81, .89, 1]),
};

function cupboard(f: Frame, q: StreetSite, x: number, n: number, skin: Style) {
  const { s, near } = f;
  const posts = q.purpose === 'home' ? 1 : 3;
  s.box([x - .265, .695, 0], [x + .265, 1.621, .035], steel);
  for (let k = 0; k < posts; k++) {
    const y = .716 + k * .294;
    const top = y + (posts === 1 ? .865 : .269);
    s.box([x - .24, y, .035], [x + .24, top, .073], k === n % 3 ? skin.trim : timber);
    s.box([x + .106, y + .11, .071], [x + .19, y + .176, .102], BRASS);
    if (posts === 1) for (let i = 0; i < 3; i++) {
      s.box([x - .141, top - .14 - i * .081, .071], [x + .143, top - .102 - i * .081, .094], DARK);
    }
    if (k === n % posts) ticket(near, x - .087, y + .016, .075, n);
  }
  if (q.purpose !== 'home') return;
  const h = 1.73, e = -.214;
  s.box([x + e, h, .016], [x - e, h + .039, .113], WOOD);
  for (let i = 0; i < n % 4 + 1; i++) {
    const u = x + e + .05 + .103 * i;
    s.tube([[u, h, .092], [u, h - .064, .107]], .018, BRASS, 5);
  }
}

// The old stair has a 1 m solid return beside the larder which is
// hidden with the rest of its sleeve. Trace its real forward face.
// The gauge flanges stop before the first stair tread and handrail.
function returnPlate(f: Frame) {
  const { s } = f;
  s.box([1.959, .044, -6.627], [2.962, 2.519, .121], iron);
  for (const z of [-.36, -1.832, -3.31, -4.787, -6.241]) {
    s.box([2.961, .061, z - .038], [2.985, 2.517, z + .038], steel);
    for (const y of [.382, 1.925]) s.box([2.985, y, z - .021], [3, y + .041, z + .021], BRASS);
  }
  for (const y of [.061, 1.017, 2.487])
    s.box([1.965, y, .118], [2.946, y + .049, .151], STEEL);
  s.tube([[2.641, .16, .152], [2.641, 2.386, .152]], .037, BRASS, 7);
  for (let i = 0; i < 6; i++) {
    const h = 1.197 + .143 * i;
    s.box([2.571 - (i % 2 ? .107 : 0), h, .125], [2.638, h + .029, .147], CHINA);
  }
  ticket(f.near, 2.161, 1.242, .123, 1);
}

// The front of the range is solid right up to the hood. A brass bar
// and its ladles put the hot clearance at the lip above the woks.
function hood(f: Frame) {
  const { s } = f;
  for (const x of [-.489, 1.446])
    s.tube([[x, 1.599, -3.191], [x, 1.599, -2.717]], .026, STEEL, 6);
  s.box([-.53, 1.513, -2.736], [1.48, 1.623, -2.69], BRASS);
  for (const x of [-.274, -.161, 1.138]) {
    const h = x < 0 ? 1.301 : 1.222;
    s.tube([[x, 1.556, -2.694], [x, h, -2.682]], .013, INOX, 5);
    s.tube([[x, h, -2.715], [x, h, -2.671]], .048, INOX, 7, true);
  }
}

function counter(f: Frame, q: StreetSite, n: number, skin: Style) {
  const { s } = f;
  const side = q.purpose === 'secret' ? -1 : n % 2 ? 1 : -1;
  const x = side * (q.hole.wide + q.wide) / 4;
  if (q.purpose === 'route') {
    // The lower shelf at Claim is the place where a returned case
    // changes hands. The moving case and its receipt live in the scene.
    for (const k of [-1, 1]) {
      const u = k * (q.hole.wide + q.wide) / 4;
      s.box([u - .35, .908, -.007], [u + .35, .997, .245], timber);
      for (const dx of [-.216, .216])
        s.tube([[u + dx, .57, .008], [u + dx, .913, .208]], .025, BRASS, 5);
      if (k === 1) {
        s.box([u - .327, 1.017, -.001], [u + .328, 1.862, .023], skin.trim);
        s.box([u - .29, 1.689, .023], [u + .296, 1.735, .1], BRASS);
      } else {
        s.box([u - .29, .997, .001], [u + .29, 1.621, .214], iron);
        for (const dx of [-.13, .127]) for (const y of [1.084, 1.344]) {
          s.box([u + dx - .102, y, .214], [u + dx + .102, y + .181, .241], timber);
          s.box([u + dx - .041, y + .04, .241], [u + dx + .041, y + .066, .274], INOX);
        }
      }
    }
    const back = -depthOf(q);
    s.at([0, 0, back], 180, () => {
      const x = -(q.hole.wide + q.wide) / 4;
      s.box([x - .231, 1.02, 0], [x + .231, 1.692, .041], skin.trim);
      ticket(s, x, 1.26, .044, n);
    });
  } else if (q.purpose === 'fight') {
    const slot = q.id.endsWith('stop') ? 1 : q.id.endsWith('skate') ? 2 : 0;
    for (const e of [-1, 1]) {
      const u = e * (q.hole.wide / 2 + .603);
      s.box([u - .27, .307, -.012], [u + .27, 1.858, .093], steel);
      for (let i = 0; i < 3; i++) {
        const y = .419 + i * .45;
        s.box([u - .189, y, .093], [u + .189, y + .299, .138], i === slot ? orange : DARK);
        if (i === slot) s.box([u - .25, y + .297, .087], [u + .25, y + .349, .282], iron);
      }
    }
  } else cupboard(f, q, x, n, skin);
}

// The original cabinet and the resident must be able to use their space.
function panel(q: StreetSite, room: BuiltRoom) {
  const { made } = room;
  for (const z of [-1.84, -.965, -2.66]) for (const side of [-1, 1]) {
    const x = side * (q.wide / 2 - .055);
    if (made.solids.some(({ at: [u, v, w], half: [a, b, c] }) =>
      Math.abs(x - side * .085 - u) < .12 + a && Math.abs(v - 1.66) < .455 + b &&
      Math.abs(z - w) < .385 + c)) continue;
    if (made.stands.some(p => Math.abs(p.at[0] - x) < .51 && Math.abs(p.at[2] - z) < .61)) continue;
    return { x, z, side };
  }
}

function inside(f: Frame, room: BuiltRoom, q: StreetSite, skin: Style) {
  const fit = panel(q, room);
  if (!fit || q.id === 'lost-luggage-recut') return;
  const { s } = f, { x, z, side } = fit, n = room.made.line.seed;
  s.at([x, 1.25, z], -side * 90, () => {
    s.box([-.364, 0, -.062], [.364, .817, .004], skin.rear);
    s.box([-.365, 0, .004], [.365, .054, .17], WOOD);
    if (skin.row === 'baggage' || skin.row === 'clinic') {
      const clips = [.457, .286, .34];
      for (const [i, height] of clips.entries()) {
        const x = (i - 1) * .222;
        s.box([x - .086, .058, .004], [x + .086, height, .108], i === 2 ? iron : leather);
        s.box([x - .031, height, .043], [x + .031, height + .06, .087], CHINA);
      }
      ticket(s, .07, .526, .006, n);
    } else if (skin.row === 'beds') {
      // At one landing, a uniform waits on its hanger. At another,
      // the rolled night blanket is still tied for the journey.
      const jacket = q.id.endsWith('borrowed') || q.id.endsWith('early');
      if (jacket) {
        s.tube([[0, .792, 0], [0, .712, .086], [-.24, .606, .087], [.24, .606, .087], [0, .712, .086]], .014, BRASS, 5);
        s.quad([-.199, .097, .122], [.203, .108, .12], [.227, .616, .091], [-.226, .616, .089], q.id.endsWith('early') ? linen : blue);
        for (const v of [.221, .32, .419, .518]) s.box([-.012, v, .121], [.012, v + .027, .146], BRASS);
      } else {
        const paint = q.id.endsWith('pole') ? leather : linen;
        for (let i = 0; i < 2; i++) {
          const y = .14 + .18 * i;
          s.tube([[-.288, y, .09], [.294, y, .09]], .09, paint, f.phone ? 6 : 10, true);
          for (const u of [-.146, .146]) s.tube([[u - .02, y, .09], [u + .02, y, .09]], .094, blue, 6);
        }
      }
    } else if (skin.row === 'timing') {
      s.tube([[0, .469, 0], [0, .469, .062]], .256, DARK, 12, true);
      s.tube([[0, .469, .063], [0, .469, .071]], .233, CHINA, 12, true);
      s.tube([[.09, .368, .079], [0, .469, .079], [n % 2 ? .137 : -.121, .589, .079]], .013, steel, 5);
    } else if (skin.row === 'bakery') {
      for (const x of [-.224, 0, .224]) {
        can(s, [x, .054, .094], .091, .312, milk, 8);
        can(s, [x, .366, .094], .075, .029, blue, 8);
      }
    } else {
      for (const x of [-.175, .176]) {
        const y = x < 0 ? .238 : .384;
        s.tube([[x, .76, 0], [x, .76, .093], [x, y, .111]], .014, BRASS, 5);
        s.box([x - .087, y - .128, .036], [x + .087, y + .057, .159], x < 0 ? orange : blue);
      }
    }
  });
}

export function railStreet(block: StreetBlock, row: Row) {
  return fitted(block, rows[row], (frame, room, site, style) => {
    clad(frame, room, site, style);
    if (site.id === 'loop-steps-larder') returnPlate(frame);
    if (site.id === 'whistle-court-steam') hood(frame);
    counter(frame, site, room.made.line.seed, style);
    inside(frame, room, site, style);
  });
}
