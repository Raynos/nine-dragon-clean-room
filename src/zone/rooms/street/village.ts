// The cliff workshops trade examples across narrow streets. Look from
// the high landing for the family colours, from the road for the brace
// under each sill and from the second opening for the tool in use.
import { hang } from '../../../look/green/washing';
import type { Paint } from '../../../look/parts/shape';
import { BRASS, DARK, STEEL, WOOD, p, painted, type RGB } from '../../../look/things/make';
import type { BuiltRoom } from '../open/sites';
import type { StreetBlock } from './block';
import type { Frame } from './build';
import { depthOf, type StreetSite } from './plan';
import type { Finish } from './shopfront';
import { clad } from './walls';
import { fitted } from './workshops';
import { hemp, sample, type Trade } from './village-ware';

const boards = p('wood-planks', [1.31, 1.05, .75], { grime: .71, wet: .47 });
const zinc = p('metal-sheet', [.73, .775, .749], { grime: .65, wet: .85 });
const tile = p('tile-worn', [1.04, 1.1, .99], { grime: .41, wet: .54 });
const red = p('wood-dark', [1.66, .8, .53], { grime: .32, wet: .36 });
const rose = p('plaster-pink', [1.12, .94, .79], { grime: .82 });
const green = p('metal-green', [1.27, 1.39, 1.27], { wet: .71, grime: .61 });
const tar = p('metal-sheet', [.328, .38, .412], { wet: .79 });
interface Style extends Omit<Finish, 'pattern'> { trade: Trade }
function dress(trade: Trade, front: Paint, rear: Paint, colour: RGB, cloth: RGB, warm: RGB): Style {
  return { trade, front, rear, roof: front === zinc ? green : tar, colour, cloth,
    trim: painted(colour, { grime: .46, wet: .42 }), warm, lamp: warm, footway: true };
}
const skins: Record<Trade, Style> = {
  balance: dress('balance', rose, boards, [.25, .047, .018], [.81, .65, .51], [1, .66, .32]),
  seam: dress('seam', zinc, tar, [.46, .16, .027], [.97, .86, .44], [1, .74, .34]),
  kite: dress('kite', boards, green, [.11, .226, .22], [.57, .88, .82], [.84, .98, .94]),
  weights: dress('weights', tile, red, [.12, .153, .203], [.72, .8, .89], [1, .79, .45]),
  loom: dress('loom', green, boards, [.33, .043, .082], [.86, .72, .81], [1, .7, .63]),
  rush: dress('rush', boards, rose, [.106, .175, .045], [.81, .76, .49], [1, .93, .64]),
  brace: dress('brace', red, tar, [.32, .14, .049], [.88, .69, .5], [1, .55, .27]),
  filigree: dress('filigree', zinc, boards, [.039, .223, .194], [.48, .85, .93], [.68, .89, 1]),
  slats: dress('slats', boards, zinc, [.144, .137, .236], [.87, .69, .84], [1, .87, .68]),
  basket: dress('basket', rose, red, [.153, .254, .117], [.72, .826, .57], [1, .74, .52]),
  bell: dress('bell', green, red, [.54, .183, .039], [.88, .75, .41], [.85, .96, 1]),
};

// Through the working door, the light falls across a second sample.
// Reject fittings where the original racks, cashier or chair stand.
function rack(f: Frame, room: BuiltRoom, q: StreetSite, skin: Style) {
  const { s } = f, { made } = room, seed = made.line.seed;
  const side = seed % 2 ? 1 : -1;
  const jamb = (q.hole.wide + q.wide) / 4;
  const at = q.purpose === 'secret' ? -jamb : side * jamb;
  const show = () => sample(s, f.near, skin.trade, seed, skin.trim, f.phone);
  if (!q.rear) s.at([at, 1.077 + (seed % 3) * .074, .017], 0, show);
  for (const d of [side, -side]) for (const along of [-.927, -q.deep * .63, -q.deep + .198]) {
    const x = d * (q.wide / 2 - .019);
    const full = made.solids.some(({ at: [a, b, c], half }) =>
      Math.abs(x - d * .139 - a) < half[0] + .138 && Math.abs(1.557 - b) < half[1] + .479 &&
      Math.abs(along - c) < half[2] + .398);
    if (full || made.stands.some(p => Math.abs(p.at[0] - x) < .54 && Math.abs(p.at[2] - along) < .69)) continue;
    s.at([x, 1.171, along], -90 * d, () => {
      s.box([-.313, -.054, -.032], [.313, .767, .004], q.rear ? skin.trim : red);
      if (q.rear) show();
      else {
        const n = seed % 4 + 2;
        for (let i = 0; i < n; i++) {
          const x = -.24 + i * .48 / (n - 1);
          const low = .021 + (seed + i * 3) % 5 * .087, wood = i % 2 ? hemp : WOOD;
          s.tube([[x, .627, 0], [x, .627, .113]], .018, BRASS, 5, true);
          s.tube([[x, .639, .089], [x, low, .081]], .026, wood, 5, true);
          s.box([x - .045, low - .023, .045], [x + .045, low + .057, .129], i % 2 ? STEEL : skin.trim);
        }
      }
    });
    return;
  }
  if (q.rear) s.at([at, 1.136, .014], 0, show);
}

// Two iron flitches fix the overhanging floor to the old ledge. Keep
// above the next storey's heads, including on the 3.125 m terraces.
function foot(f: Frame, q: StreetSite, skin: Style, seed: number) {
  const { s } = f, d = depthOf(q), width = q.wide / 2 + .106;
  if (q.construction === 'rim' || q.construction === 'right' || q.construction === 'back') {
    const n = q.purpose === 'fight' ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const x = (.341 - width) * (1 - 2 * i / (n - 1));
      s.box([x - .068, -.321, -d], [x + .068, -.141, .456], tar);
      for (const z of [-d + .174, -.215])
        s.box([x - .097, -.329, z - .056], [x + .097, -.122, z + .056], BRASS);
    }
    s.box([-width, -.297, -d - .023], [width, -.132, -d + .095], skin.trim);
    const h = q.high + .07;
    for (const side of [-1, 1]) {
      const x = side * (width - .084);
      s.tube([[x, -.272, -d - .047], [x, h, -d - .047], [x, h + .062, -.066]], .046, STEEL, 5);
      s.box([x - .061, -.28, -d - .095], [x + .061, -.141, -d + .041], DARK);
    }
  }
  if (q.rear || q.construction === 'cut' || q.purpose === 'fight') return;
  const y = 2.224 + seed % 3 * .061;
  for (const x of [-.838, .838])
    s.tube([[x, y, -d + .009], [x, y, -d - .327]], .031, STEEL, 5, true);
  s.tube([[-.838, y, -d - .301], [.838, y, -d - .301]], .018, hemp, 4);
  hang(f.cloth, q.purpose === 'home' ? 'shirt' : seed % 2 ? 'check' : 'towel', [seed % 2 ? -.227 : .227, y, -d - .301],
    { seed, size: .73, dye: skin.cloth, patch: seed % 3 === 0, near: f.phone ? 0 : 1, pegs: { to: s } });
}

export function splice(block: StreetBlock, family: Trade) {
  return fitted(block, skins[family], (frame, room, site, skin) => {
    clad(frame, room, site, skin);
    foot(frame, site, skin, room.made.line.seed);
    rack(frame, room, site, skin);
  });
}
