// A split sorting office. Fresh slips go in the red slots. Under the
// bamboo hoods at the other end, a bundle comes out with its wax seal.
import { BRASS, DARK, PAPER, STEEL, WOOD, can, cloth, p, painted, plain, wire } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import { drawCourt, type CourtStyle, type Wear } from '../../zone/rooms/street/court-build';
import { endOf, STOREY } from '../../zone/rooms/street/gallery';
import { bridges, despatch, street, wings } from './site';

const post = painted([.566, .063, .044], { grime: .47, wet: .76 });
const tile = p('tile-worn', [.893, .731, .525], { grime: .27, wet: .69 });
const leaf = p('metal-green', [.47, .643, .526], { grime: .67, wet: .52 });
const straw = plain([.467, .284, .102], { grime: .28 }), yellow = plain([.952, .623, .154], { glow: .333 });
const sawn = p('wood-planks', [.886, .625, .47], { wet: .36 }), moss = painted([.056, .177, .137], { grime: .24 });
const lamp = plain([.987, .717, .358], { glow: .83 }), indigo = plain([.054, .079, .097]);
const finish: Wear = { paving: tile, body: sawn, rim: leaf, trim: post, rear: sawn, front: tile, roof: leaf,
  lamp: [1, .722, .424], warm: [1, .72, .438], cloth: [.803, .568, .275], paint: [.501, .111, .061], lampSide: 1 };

function slot(f: Frame, x: number, z: number, value: number): void {
  const { s } = f;
  s.box([x - .221, .857, z], [x + .221, 1.543, z + .159], post);
  s.box([x - .183, 1.321, z + .157], [x + .183, 1.386, z + .166], DARK);
  s.box([x - .181, 1.422, z + .164], [x + .181, 1.471, z + .186], BRASS);
  const arc = (t: number) => Math.sin(t * Math.PI) * .068;
  cloth(s, (u, v) => [x + .49 * (u - .5), 1.53 + arc(u) + .05 * v, z + .244 - .237 * v], 6, 1, post);
  s.tube(Array.from({ length: 7 }, (_, k) => [x + .49 * (k / 6 - .5), 1.53 + arc(k / 6), z + .244]), .014, BRASS, 4);
  for (let i = 0; i <= value % 3; i++) {
    const u = x - .127 + i * .113;
    s.box([u, .992, z + .158], [u + .07, 1.196, z + .176], indigo);
    if (!f.phone) s.box([u + .009, 1.099, z + .176], [u + .049, 1.137, z + .183], PAPER);
  }
  if (value % 4 === 1)
    cloth(s, (u, v) => [x - .087 + .194 * u, 1.34 - (1 - v) * .067 + .021 * u, z + .164 + (1 - v) * .134], 2, 2, PAPER);
}
function parcel(f: Frame, x: number, y: number, z: number, seed: number): void {
  const h = .083 + seed % 4 * .039;
  f.s.box([x - .133, y, z - .152], [x + .133, y + h, z + .151], seed % 3 ? PAPER : straw);
  f.s.box([x - .013, y, z - .155], [x + .011, y + h + .006, z + .156], post);
  f.s.box([x - .134, y + h - .013, z - .009], [x + .134, y + h + .004, z + .009], indigo);
}
function hood(f: Frame, span: number, reach: number, y: number, hue: boolean): void {
  const { s } = f;
  for (const x of [-span, span]) {
    s.tube([[x, y - .481, 0], [x, y - .183, reach], [x, y + .012, .018]], .027, straw, 6);
    if (!f.phone) for (const z of [.07, reach - .119]) can(s, [x, y - .193 * z / reach - .044, z], .048, .09, WOOD, 5);
  }
  const n = f.phone ? 5 : 11;
  cloth(s, (u, v) => [span * (u * 2 - 1), y - .16 * v - .053 * Math.sin(Math.PI * v) + .012 * Math.sin(n * u * Math.PI),
    v * reach], n, 3, hue ? leaf : straw);
  for (let i = 0; i <= n; i++) {
    const x = -span + 2 * i * span / n;
    s.tube([[x, y + .017, .003], [x, y - .136, reach * .61], [x, y - .15, reach + .054]], .017, straw, 5);
  }
  s.tube([[-span, y - .176, reach], [span, y - .176, reach]], .032, WOOD, 5);
}

const quay: CourtStyle = {
  finish,
  landing(f, { target, span: { ends: [a, b], start, rise, bottom } }) {
    if (!a || !b) return;
    const { s } = f, x = (a.x + b.x) / 2, stop = a.z, y = bottom + 2.583;
    if (!target) {
      // Mail on the upper bridge is covered. A bag travels beneath
      // the sheltered passage on the track between its two doorways.
      for (const q of [a, b]) {
        for (const z of [start + .08, stop - .08]) s.box([q.x - .066, bottom, z - .064], [q.x + .065, y, z + .065], moss);
        s.box([q.x - .077, y - .112, start], [q.x + .078, y, stop], WOOD);
      }
      // Clear 2.45 m overhead. The beam is under the next deck.
      f.block([a.x - .15, y, start - .219], [b.x + .151, y + .126, stop + .219], leaf);
      s.tube([[a.x + .232, y - .078, start - .443], [a.x + .232, y - .078, stop + .451]], .034, BRASS, 6);
      s.box([x - .259, y - .077, (start + stop) / 2 - .085], [x + .269, y, (start + stop) / 2 + .092], lamp);
    } else {
      const n = Math.ceil((stop - start) / 6);
      for (const q of [a, b]) for (let i = 0; i <= n; i++) {
        const z = start + .153 + (stop - start - .347) * i / n;
        const h = bottom + 1.75 + rise * Math.max(0, 1 - (z - start) / 6.2);
        s.box([q.x - .063, h - .979, z - .061], [q.x + .066, h, z + .062], moss);
        s.box([q.x - .114, h - .302, z - .107], [q.x + .114, h - .08, z + .112], lamp);
        s.box([q.x - .167, h - .084, z - .161], [q.x + .165, h, z + .157], post);
        if (i && i < n && !rise) {
          for (let j = 0; j < 3; j++) {
            const xx = q.x + (q.x < x ? -.183 : .183);
            s.box([xx - .093, 1.105 - j * .132, z - .275], [xx + .093, 1.196 - j * .132, z + .27], j ? post : PAPER);
          }
        }
      }
    }
  },
  room(f, house, q, i) {
    const { s } = f, w = q.wide / 2, x = (w + q.hole.wide / 2) / 2;
    const n = house.made.line.seed;
    slot(f, -x, .041, i);
    if (!(i % 2) || q.purpose === 'trade') hood(f, w - .045, .794 + (n % 4) * .127, 2.918, !!(i % 3));
    else {
      s.box([-w, 2.679, .041], [w, 2.901, .124], moss);
      for (let k = 0; k < 4; k++) s.box([k * .186 - .345, 2.714, .124], [k * .186 - .224, 2.855, .15], k === 1 ? yellow : PAPER);
    }
    if (q.purpose === 'route') {
      const hand = n % 2 ? 1 : -1, side = (w - .266) * hand, z = -2.87 + ((i % 3) - 1) * .604;
      f.block([side - .228, .023, z - .904], [side + .229, .848, z + .904], sawn, false, true, WOOD);
      for (let k = 0; k < 3; k++) parcel(f, side, .85, z + (k - 1) * .352, i + k);
      can(s, [side, .847, z + .723], .092, .121, DARK, 8, indigo);
      s.tube([[side, .917, z + .723], [side + hand * .134, 1.287, z + .771]], .013, BRASS, 6);
      if (i % 3) {
        const h = 1.84;
        s.box([side - .116, h - .126, z - .713], [side + .119, h + .154, z - .467], lamp);
        s.tube([[side, h + .15, z - .586], [side, q.high, z - .586]], .016, indigo, 5);
      }
      const other = -hand * (w - .082);
      s.box([other - .065, 1.143, -4.721], [other + .065, 2.42, -1.082], moss);
      for (let k = 0; k < 5; k++) {
        const u = other + .073 * hand, tall = (n + k) % 4 * .12;
        s.box([u - .01, 1.356 + tall, -4.474 + k * .652], [u + .01, 2.298, -4.01 + k * .652], k === i % 5 ? post : PAPER);
      }
    }
  },
  floor(f, wing, level) {
    const y = level * STOREY, { s } = f, z = -wing.depth - .357;
    for (const end of [-1, 1]) {
      const x = (endOf(wing) - .23) * end;
      s.tube([[x, y, z], [x, y + 2.75, z], [x, y + 2.77, .35]], .072, post, 6);
      s.box([x - .104, y + 2.254, z - .103], [x + .104, y + 2.636, z + .107], lamp);
      for (let j = 0; j <= level; j++) s.box([x - .109, y + 1.38 + j * .129, z - .118], [x + .109, y + 1.437 + j * .129, z + .118], BRASS);
    }
    for (const x of [-wing.length / 2, 0]) {
      const span = wing.length / 2;
      wire(s, [x, y + 2.904, z], [x + span, y + 2.906, z], .183, .016);
      for (let k = 0; k < 8; k++) {
        const t = (k + .5) / 8, u = x + t * span, v = y + 2.904 - .183 * Math.sin(t * Math.PI);
        cloth(s, (a, b) => [u + (a - .5) * .394, v - (.244 + .118 * a) * (1 - b), z - .095 * (1 - b)], 2, 2,
          (k + level) % 2 ? PAPER : wing === despatch ? post : moss);
      }
    }
  },
  roof(f, wing, y) {
    const { s } = f, pitch = wing === despatch ? 3.96 : 5.82;
    for (const k of [-1, 0, 1]) {
      const x = k * pitch, z = -2.947, h = y + 1.707 + (k === 0 ? .238 : -.158);
      f.block([x - .523, y, z - .538], [x + .527, y + .762, z + .536], leaf, false, true, STEEL);
      s.tube([[x, y + .762, z], [x, h, z]], .048, BRASS, 6);
      cloth(s, (u, v) => [x + 1.648 * u, h - (1 - v) * (.66 - .284 * u) - .21 * u,
        z + .219 * Math.sin(6 * u) - .084 * v], f.phone ? 5 : 11, 3, k === 0 ? post : yellow);
    }
  },
};
export const { shapes, houses } = drawCourt(street, wings, bridges, quay);
