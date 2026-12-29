// Inspect the hems by their knots, including in the mixed light from the market tubes.
// All cloth and metalwork hang on the real hall, wheel and quay. No new post in the path.
import type { Shape, V3, Paint } from '../../../look/parts/shape';
import { BRASS, plain, wire } from '../../../look/things/make';
import { BLUE, FLAME, IRON, JADE, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Scenery } from '../scenery';
import { luggage } from './cases';
import { hoist } from './hoist';
import { ratchet } from './ratchet';
import { SLEEVE } from './orders';

const BLEED = plain([.035, .19, .55], { wet: .9 });
const OLD = plain([.35, .25, .155], { wet: .56 });
const DARK = plain([.025, .026, .048], { wet: .72 });
const LIME = plain([.36, .47, .14]);
const RED = plain([.62, .069, .05]);

/** Fold back on the seam, so both faces have a front, and clip the upper edge round the line. */
function sample(s: Shape, x: number, width: number, length: number, paint: Paint, hook = false): void {
  const p = (k: number, end: boolean): V3 => [x + (k / 6 - .5) * width, end ? -length + .018 * (k % 2) : 0,
    (end ? .046 * Math.cos(k * 1.38) : .012 * Math.sin(k)) + (end ? .05 : 0)];
  for (let i = 0; i < 6; i++) {
    const a = p(i, false), b = p(i + 1, false), c = p(i + 1, true), d = p(i, true);
    s.quad(a, b, c, d, paint); s.quad(d, c, b, a, paint);
  }
  for (const side of [-.3, .3]) {
    const a = x + width * side;
    s.box([a - .019, -.074, -.033], [a + .016, .045, .033], WOOD);
    s.box([a - .022, -.028, -.038], [a + .021, -.011, .038], BRASS);
  }
  for (let i = -1; i <= 1; i++) {
    const a = x + width * .24 * i, y = -.68 * length;
    s.tube([[a, y + .092, .09], [a, y - .058, .09], [a + (hook && i === 1 ? -.072 : 0), y - (hook && i === 1 ? .069 : .091), .09]], .014, MILK, 5);
  }
}

function pulley(s: Shape): void {
  s.tube([[-.11, 0, 0], [.094, 0, 0]], .41, JADE, 16, true);
  for (let i = 0; i < 12; i++) {
    const a = i / 6 * Math.PI;
    const y = Math.cos(a), z = Math.sin(a);
    s.tube([[.103, y * .104, z * .104], [.103, y * .396, z * .396]], .023, i % 3 === 0 ? MILK : IRON, 5);
    if (!(i % 3)) s.tube([[.101, y * .31, z * .31], [.152, y * .31, z * .31]], .04, i === 6 ? RED : BRASS, 6);
  }
  // The hooked notch is on the underside until the gate turns half way.
  s.tube([[.164, -.34, .02], [.164, -.223, .02], [.164, -.206, -.05]], .021, MILK, 5);
  s.tube([[.125, .205, .154], [.348, .205, .154]], .034, WOOD, 6, true);
  s.tube([[-.218, 0, 0], [.193, 0, 0]], .09, BRASS, 9, true);
}

function faces(s: Shape): void {
  s.tube([[-1.71, .015, 0], [1.71, .015, 0]], .027, WOOD, 7);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * .64;
    const shirt = [SILK, LIME, JADE, BLEED, FLAME][i]!, hair = i === 3 ? OLD : DARK;
    const y = -.358 - .042 * (i % 3);
    sample(s, x, .593, .957, OLD);
    // Short overlapping stitches for the collars, sleeves, eyebrows and hair.
    // Even from the floor the foreman's cap and the knot read as different heads.
    const thread = (points: [number, number][], width: number, paint: Paint, depth = .12) =>
      s.tube(points.map(([dx, dy]): V3 => [x + dx, y + dy, depth]), width, paint, 5, true);
    const bead = (dx: number, dy: number, r: number, paint: Paint, depth = .121) =>
      s.tube([[x + dx, y + dy, depth - .016], [x + dx, y + dy, depth]], r, paint, 10, true);
    for (let j = 0; j < 12; j++) {
      const h = -.166 - j * .027, w = Math.min(.157, .119 + j * .019);
      thread([[-w, h - .036], [0, h], [w, h - .036]], .017, shirt, .104);
    }
    for (const side of [-1, 1]) {
      bead(.123 * side, 0, .029, MILK);
      thread([[.091 * side, -.15], [.219 * side, -.238], [.197 * side, -.377]], .042, shirt);
      thread([[.047 * side, -.182], [.164 * side, -.266], [.171 * side, -.446]], .012, BLUE, .146);
    }
    thread([[.099, -.151], [-.024, -.273], [-.024, -.437]], .015, MILK, .135);
    for (let j = 0; j < 3; j++) thread([[-.046, -.291 - .06 * j], [.024, -.291 - .06 * j]], .009, BRASS, .152);
    bead(0, .052, .142, hair, .102);
    bead(0, -.018, .123, MILK, .133);
    if (i === 0 || i === 4) bead(i ? -.098 : .073, .168, .063, hair, .107);
    if (i === 2) {
      thread([[-.114, .121], [.105, .121]], .042, BLUE, .14);
      thread([[-.168, .082], [.133, .082]], .016, MILK, .174);
    } else thread([[-.116, .03], [-.074, .091], [.041, .071], [.13, .105]], .031, hair, .146);
    for (const dx of [-.048, .048]) {
      if (i === 1) bead(dx, -.012, .037, DARK, .146);
      if (i === 1) bead(dx, -.012, .03, MILK, .154);
      bead(dx + (i % 2 ? .009 : -.007), -.016, .012, DARK, .162);
      thread([[dx - .019, .025], [dx + .014, .03]], .007, DARK, .163);
    }
    thread([[-.035, -.064], [0, i % 2 ? -.07 : -.082], [.028, -.066]], .008, RED, .157);
    if (i === 3) thread([[-.08, -.083], [0, -.053], [.076, -.081]], .013, hair, .178);
  }
  for (const x of [-1.65, 1.65]) s.tube([[x, 0, 0], [x, .831, 0], [x, .831, 3.63]], .023, IRON, 6);
  s.tube([[-1.75, .831, 0], [1.75, .831, 0]], .034, JADE, 6);
}

export function show(street: Scenery): void {
  const { life } = street;
  const stall = 'night-market', hall = 'dyers-hall';
  // The lamp aisle runs east. Show the stitches face on at the
  // first stop and keep the lowest fringe above the player's hat.
  const tail = { x: -13.68, y: 229.06, z: 91 };
  street.add(stall, tail, (s) => {
    wire(s, [-1.78, .184, 0], [1.78, .184, 0], .184, .018, IRON);
    for (const x of [-1.78, 1.78]) s.tube([[x, .184, 0], [x, 7.12, 0]], .021, IRON, 5);
    for (const x of [-.25, .25]) sample(s, x, .41, .95, BLUE, x > 0);
  }, { face: -90, change: (g, t) => { g.rotation.x = .002 * Math.sin(t * 1.1); } });
  street.add(stall, tail, (s) => {
    for (const x of [-1.42, -.915, 1, 1.49]) s.at([x, .184 * (x / 1.78) ** 2, 0], 0, () => sample(s, 0, .463, .745, x < 0 ? RED : LIME, x > 1));
  }, { face: -90, change: () => life.read(SLEEVE)?.choice === 'credit' });
  street.add(stall, tail, (s) => {
    s.tube([[-1.5, .115, 0], [-1.5, -.24, .085], [-.718, -.24, .085], [-.718, .024, 0]], .021, BRASS, 5);
    s.at([-1.13, -.24, .085], 0, () => sample(s, 0, .685, .825, BLEED, true));
  }, { face: -90, change: () => life.read(SLEEVE)?.choice === 'seconds' });

  street.add(stall, { x: 29, y: 226.012, z: 98 }, (s) => {
    for (let i = 0; i < 7; i++) {
      const x = .118 * (i % 2) + i * .46, z = .19 * (i % 2) + i * .206;
      for (const off of [.04, -.04]) s.tube([[x + off, 0, z + .034], [x + off - .023, 0, z], [x + off - .061, 0, z - .007]], .021, BLEED, 4);
    }
  }, { range: 14 });

  const axle = { x: 6.395, y: 212.52, z: 114 };
  street.add(hall, axle, (s) => {
    s.box([-.53, -.393, -.094], [-.128, .056, .094], IRON);
    s.tube([[-.33, .47, 0], [.19, .47, 0]], .034, FLAME, 6);
    s.tube([[-.33, 0, 0], [-.33, .47, 0]], .034, JADE, 6);
  });
  street.add(hall, axle, pulley, { change: (g, t) => {
    const hand = street.hand(SLEEVE), entry = life.read(SLEEVE);
    g.rotation.x = hand ? hand.tick * Math.PI / 2 : entry?.step === 'drum' ? 0 : .51 * t;
  } });
  street.add(hall, { x: -29.93, y: 214.293, z: 119 }, (s) => {
    for (const x of [-.9, .9]) s.tube([[x, 0, 0], [x, 9.33, 0]], .019, JADE, 5);
    s.tube([[-.97, 0, 0], [.97, 0, 0]], .026, WOOD, 6);
    sample(s, -.29, .473, 1.77, BLEED, true); sample(s, .29, .473, 1.73, BLUE);
  }, { face: 90, change: () => life.read(SLEEVE)?.step === 'settle' });
  street.add(hall, { x: -6.81, y: 222.65, z: 100.37 }, faces, { range: 25 });
  ratchet(street);

  luggage(street);
  hoist(street);
}
