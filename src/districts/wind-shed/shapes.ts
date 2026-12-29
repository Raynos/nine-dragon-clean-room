// The workshop has the mended blade material in front, with a narrow
// folded draught strip on each edge. Spare battens hang under the hood.
import { BRASS, DARK, INOX, STEEL, WOOD, can, cloth, p, painted, plain, wire } from '../../look/things/make';
import { drawCourt, type CourtStyle, type Wear } from '../../zone/rooms/street/court-build';
import { STOREY } from '../../zone/rooms/street/gallery';
import { bridges, shed, street, wings } from './site';

const chalk = plain([.78, .726, .521]), tar = painted([.044, .086, .112], { wet: .7, grime: .21 });
const blue = p('metal-green', [.279, .51, .592], { grime: .33, wet: .73 });
const stripe = plain([.75, .278, .092], { glow: .33 }), white = plain([.888, .754, .437], { glow: .41 });
const plum = painted([.25, .092, .061], { wet: .34 }), panels = p('wood-planks', [.87, .91, .79], { wet: .43 });
const style: Wear = { paving: panels, body: blue, rim: tar, trim: plum, rear: panels, front: blue, roof: tar,
  lamp: [.723, .84, .96], warm: [.8, .915, 1], cloth: [.685, .756, .725], paint: [.119, .183, .214], lampSide: 1 };
const wind: CourtStyle = {
  finish: style,
  landing(f, { span }) {
    const { s } = f, { ends: [a, b], start } = span;
    if (!a || !b) return;
    for (const [end, side] of [[a, -1], [b, 1]] as const) {
      const x = end.x, z = end.z;
      s.box([x - .101, -.04, z - .21], [x + .101, 1.42, z + .091], blue);
      for (let n = 0; n < 3; n++)
        s.box([x - .103, .6 + .167 * n, z + .09], [x + .103, .67 + .167 * n, z + .106], n === (span.steps ? 2 : 1) ? white : stripe);
      // Bundles tied outboard run up the stair with the handrail and
      // along the plate as far as the first pair of inspection marks.
      for (const j of [0, 1]) {
        const u = x + side * (.086 + .046 * j);
        const r = .641 + j * .087;
        s.tube([[u, r, z], [u, r, start + span.run + .17], [u, r + span.rise, start]], .024, j ? tar : WOOD, 5);
      }
      if (span.steps) continue;
      const n = Math.floor((z - start) / 2.1);
      for (let i = 0; i < n; i++) {
        const v = start + 1.14 + 2.1 * i;
        const u = x + .103 * side;
        s.box([u - .067, .264, v - .031], [u + .067, 1.6, v + .032], plum);
        cloth(s, (a, b) => [u + side * (.037 + .167 * (1 - b)), 1.123 + b * .416,
          v + a * .616 + (1 - b) * .123], 4, 2, i % 3 ? chalk : stripe);
      }
    }
  },
  room(f, _house, q, index) {
    const { s } = f, left = -(q.wide + q.hole.wide) / 4, y = q.hole.high;
    const short = q.wide / 2, rear = -shed.depth;
    for (const sign of [-1, 1]) {
      const a = sign * (q.hole.wide / 2 + .123), b = sign * short;
      s.box([Math.min(a, b), .091, .003], [Math.max(a, b), 2.93, .033], blue);
    }
    // The manometer at each latch takes the air from a separate pipe.
    s.tube([[left, .258, .1], [left, 1.743, .1], [left + .186, 1.924, .1]], .034, BRASS, 6);
    s.box([left - .219, 1.259, .032], [left + .226, 1.834, .115], tar);
    s.tube([[left, 1.594, .109], [left, 1.594, .139]], .179, INOX, 13, true);
    s.tube([[left, 1.594, .135], [left, 1.594, .151]], .143, white, 12, true);
    const turn = index * 1.04 - .33;
    s.tube([[left, 1.566, .162], [left + Math.sin(turn) * .091, 1.596 + Math.cos(turn) * .101, .162]], .009, DARK, 5);
    for (const i of [-1, 1]) {
      s.box([left + i * .111 - .037, 1.313, .114], [left + i * .111 + .037, 1.362, .14], i < 0 ? stripe : white);
      const x = i * (short - .058);
      s.tube([[x, .204, rear], [x, y + .323, rear - .086], [x, y + .324, .082], [x, .207, .082]], .043, plum, 7);
    }
    if (q.purpose === 'secret') {
      // A feather vane and three lengths of cloth on a spring scale.
      const h = 1.76 + index % 3 * .153, side = index % 2 ? 1 : -1;
      const x = side * (short - .092);
      wire(s, [x, h, -1.18], [x, h, -3.69], .134, .012, INOX);
      for (let i = 0; i < 3; i++) {
        const z = -1.707 - i * .685;
        const drop = .134 * Math.sin((-z - 1.18) / 2.51 * Math.PI);
        cloth(s, (u, v) => [x - side * (.014 + (1 - v) * .111), h - drop - (.36 + i * .127) * (1 - v),
          z + (u - .5) * .311 + .019 * (1 - v)], 3, 3, i === index % 3 ? stripe : chalk);
      }
    }
  },
  floor(f, g, i) {
    const y = i * STOREY, { s } = f;
    for (const x of [-(g.length / 2 + 3.85), g.length / 2 + 3.85]) {
      s.tube([[x, y + 1.973, 0], [x, y + 2.746, .071], [x, y + 2.652, -g.depth - .109]], .058, BRASS, 5);
      for (const z of [-g.depth - .104, .103]) s.box([x - .121, y + 2.296, z - .113], [x + .121, y + 2.539, z + .112], white);
    }
    for (const z of [-g.depth - .109, .139]) {
      const p = g.length / 2;
      s.box([-p - .12, y + 2.932, z - .056], [p + .12, y + 3.104, z + .054], blue);
      for (let n = -p + .42; n < p; n += 1.61) s.box([n, y + 2.948, z - .061], [n + .188, y + 3.094, z + .06], INOX);
    }
  },
  roof(f, _wing, y) {
    const { s } = f;
    // Skylights and a row of oil-coloured windsocks at different angles.
    for (const x of [-8.7, 0, 7.1]) {
      f.block([x - 2.1, y, -4.15], [x + 2.1, y + .947, -1.72], tar);
      for (const z of [-4.15, -1.72]) for (let j = 0; j < 5; j++)
        s.box([x - 2.107, y + .175 + j * .144, z - .039], [x + 2.107, y + .211 + j * .144, z + .039], STEEL);
      const h = y + 2.59, z = -2.98;
      can(s, [x, y + .947, z], .042, h - y - .947, STEEL, 6, BRASS);
      for (let j = 0; j < 4; j++) {
        const start = j * .242, end = start + .242;
        s.tube([[x + start, h - start * start * .221, z - start * .25], [x + end, h - end * end * .221, z - end * .25]],
          .13 - j * .021, j % 2 ? chalk : stripe, 8);
      }
    }
  },
};
export const { shapes, houses } = drawCourt(street, wings, bridges, wind);
