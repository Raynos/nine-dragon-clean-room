// Copper turns from the unwound shop run into a set of sparring bays.
// The top intake is a row of individually angled vanes, behind a cage.
import type { CourtStyle, Wear } from '../../zone/rooms/street/court-build';
import { drawCourt } from '../../zone/rooms/street/court-build';
import { STOREY } from '../../zone/rooms/street/gallery';
import { BRASS, DARK, INOX, STEEL, can, p, painted, plain, wire } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import { bridges, street, wings } from './site';

const copper = plain([.53, .208, .08], { wet: .45, metal: .73, grime: .3 });
const tar = p('metal-sheet', [.28, .361, .422], { grime: .78, wet: .51 });
const lead = painted([.037, .09, .111], { wet: .517 });
const rust = painted([.543, .186, .057], { wet: .33, grime: .53 });
const green = painted([.09, .311, .276], { wet: .37 });
const enamel = p('tile-worn', [.67, .799, .808], { grime: .4 });
const yellow = plain([.853, .649, .16], { glow: .28 }), cold = plain([.186, .737, .873], { glow: .64 });
const finish: Wear = { trim: rust, front: tar, paving: tar, body: lead, roof: tar, rim: green, rear: enamel,
  lamp: [.707, .86, 1], cloth: [.7, .85, .73], warm: [.735, .94, .91], paint: [.043, .218, .233], lampSide: 1 };

function spindle(f: Frame, x: number, y: number, z: number, r: number, long: number): void {
  const { s, phone } = f, h = long / 2;
  s.tube([[x, y - h, z], [x, y + h, z]], r * .81, copper, phone ? 7 : 12, true);
  for (const dy of [-h, h]) can(s, [x, y + dy - .028, z], r, .056, lead, 9, STEEL);
  const n = phone ? 4 : 10;
  for (let k = 0; k < n; k++)
    can(s, [x, y - h + (.4 + k) * long / n, z], r * .838, .017, k % 5 ? copper : BRASS, phone ? 6 : 10);
  can(s, [x, y + h, z], r * .224, .113, BRASS, 6);
}

const winding: CourtStyle = {
  finish,
  landing(f, { span }) {
    const { s } = f;
    for (const { x, z } of span.ends) {
      const side = Math.sign(x - (span.ends[0]!.x + span.ends[1]!.x) / 2);
      const a = x + side * .07;
      s.box([a - .067, 0, z - .107], [a + .067, 1.64, z + .087], tar);
      s.box([a - .049, 1.34, z + .085], [a + .049, 1.569, z + .108], span.steps ? cold : yellow);
      const y = span.rise + 2.22;
      s.tube([[a, span.rise + .04, span.start], [a, y, span.start], [x - side * .377, y, span.start]], .051, copper, 7);
      s.box([a - .102, span.rise + .16, span.start - .14], [a + .102, span.rise + .39, span.start + .13], lead);
      wire(s, [a, y - .002, span.start], [a, 1.52, z], .18, .018, DARK);
    }
    if (!span.steps) {
      // The narrow steel gratings share the slip marks left by cable drums.
      for (let z = span.start + .146; z < span.ends[0]!.z; z += .297)
        s.box([span.ends[0]!.x + .14, 0, z - .025], [span.ends[1]!.x - .14, .005, z + .022], STEEL);
    }
  },
  room(f, _house, q, i) {
    const { s } = f, edge = q.wide / 2, y = q.hole.high, hot = q.purpose === 'fight';
    const left = -(edge + q.hole.wide / 2) / 2;
    // A room with a live coil reads green. A practice court is grounded,
    // painted orange, with the needles at zero.
    const sign = hot ? rust : green;
    for (const u of [-1, 1]) {
      const a = u * (q.hole.wide / 2 + .13), b = u * edge;
      s.box([Math.min(a, b), .03, 0], [Math.max(a, b), 2.95, .036], tar);
      for (const h of [.121, .856, 2.54]) s.box([Math.min(a, b), h, .036], [Math.max(a, b), h + .063, .06], sign);
    }
    s.box([left - .223, 1.233, .059], [left + .223, 1.72, .127], lead);
    s.tube([[left, 1.497, .118], [left, 1.497, .154]], .181, INOX, 11, true);
    s.tube([[left, 1.497, .15], [left, 1.497, .163]], .147, hot ? yellow : cold, 12, true);
    const angle = hot ? -1.22 : -.82 + (i % 5) * .43;
    s.tube([[left, 1.45, .173], [left + .102 * Math.sin(angle), 1.45 + .146 * Math.cos(angle), .173]], .011, DARK, 4);
    // Insulated loops and ceramic caps stand clear of the opening.
    const x = edge - .166;
    for (let k = 0; k < 2; k++) {
      const z = .059 + k * .066;
      s.tube([[x, .512, z], [x, y + .354, z], [-x, y + .354, z], [-x, 2.255, z]], .021, k ? copper : lead, 5);
    }
    if (hot) {
      for (let k = 0; k < 5; k++) s.box([edge - .72, 1.12 + k * .14, .06],
        [edge - .299, 1.172 + k * .14, .097], k === (i % 5) ? yellow : lead);
      return;
    }
    const side = i % 2 ? 1 : -1, h = i % 3 ? .86 : .72, z = -1.61 - i % 4 * .71;
    const x0 = side * (edge - .257);
    f.block([x0 - .233, .02, z - .63], [x0 + .233, h, z + .635], lead, false, true, enamel);
    for (const c of [-.422, 0, .422]) spindle(f, x0, h + .285, z + c, .174, c ? .379 : .49);
    const opp = -side * (edge - .091);
    for (let line = 0; line < 3; line++) {
      const from = -q.deep + .4, to = -.768;
      s.tube([[opp, .14, from], [opp, .961 + line * .142, from], [opp, .961 + line * .142, to],
        [opp, 2.467, to]], .032, line ? copper : green, 6);
    }
  },
  floor(f, g, level) {
    const { s } = f, y = level * STOREY, edge = g.length / 2;
    for (const z of [-g.depth - .547, .559]) {
      s.box([-edge - 2, y + 2.81, z - .085], [edge + 2, y + 2.882, z + .086], lead);
      for (const x of [-edge, -.64, edge]) {
        wire(s, [x, y + 2.831, z], [x + 1.89, y + 2.831, z], .175, .027, copper);
        s.box([x + .434, y + 2.613, z - .057], [x + 1.02, y + 2.679, z + .052], level % 2 ? yellow : cold);
      }
    }
    const low = y + .14, z = -g.depth - g.walk;
    for (let i = -6; i < 7; i++) {
      const x = i * 1.38, up = i % 2 ? .29 : .86;
      for (let k = 0; k < 3; k++) s.tube([[x, low + up - k * .039, z - .112], [x + .691, low + 1 - up - k * .039, z + .113],
        [x + 1.381, low + up - k * .039, z - .112]], .024, k % 2 ? lead : copper, 4);
    }
  },
  roof(f, _wing, y) {
    const { s } = f;
    for (const [x, size] of [[-7.92, 1.18], [-4.6, 1.53], [6.42, 1.44]] as const) {
      const z = -3.12;
      f.block([x - .84, y, z - .769], [x + .84, y + size, z + .769], tar);
      for (const k of [-1, 1]) {
        s.box([x - .811, y + .184, z + k * .771 - .027], [x + .811, y + size - .131, z + k * .771 + .028], DARK);
        for (let i = -4; i <= 4; i++)
          s.tube([[x + i * .165 - .1, y + .235, z + k * .82], [x + i * .165 + .077, y + size - .165, z + k * .82]], .04, INOX, 4);
        for (const j of [-1, 1]) s.tube([[x + .784 * j, y, z + k * .78], [x + .784 * j, y + size + .21, z + k * .78],
          [x - .784 * j, y + size + .21, z + k * .78]], .058, copper, 6);
      }
    }
  },
};
export const { shapes, houses } = drawCourt(street, wings, bridges, winding);
