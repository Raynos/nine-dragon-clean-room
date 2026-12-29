// Inspect the hems by their knots, including in the mixed light from the market tubes.
// All cloth and metalwork hang on the real hall, wheel and quay. No new post in the path.
import type { Shape, V3, Paint } from '../../../look/parts/shape';
import { BRASS, can, plain, turned, wire } from '../../../look/things/make';
import { BLUE, FLAME, IRON, JADE, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Scenery } from '../scenery';
import { CASE, FACES, RINSE, SLEEVE } from './orders';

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
    const shirt = [SILK, LIME, JADE, BLEED, FLAME][i];
    const y = -.447 - .05 * (i % 3);
    sample(s, x, .593, .957, OLD);
    // The little figures on this length of embroidery are all in work clothes.
    s.tube([[x, y, .087], [x, y, .105]], .121, MILK, 10, true);
    s.tube([[x - .146, y + .081, .126], [x + .146, y + .081, .126]], .031, DARK, 5);
    s.tube([[x - .147, y - .26, .106], [x, y - .197, .106], [x + .147, y - .26, .106]], .083, shirt, 5);
    for (const dx of [-.038, .038]) s.box([x + dx - .014, y - .02, .106], [x + dx + .012, y + .012, .127], DARK);
  }
  for (const x of [-1.65, 1.65]) s.tube([[x, 0, 0], [x, .967, 0]], .018, IRON, 5);
}

function weight(s: Shape): void {
  s.box([-.55, -.035, -.036], [.55, .037, .036], WOOD);
  for (const side of [-1, 1]) {
    const x = side * .489;
    s.tube([[x, -.191, -.15], [x, .023, 0], [x, -.191, .15]], .012, BRASS, 5);
    can(s, [x, -.236, 0], .21, .036, BRASS, 9);
    if (side === 1) for (let i = 0; i < 3; i++) s.box([x - .149, -.199 + i * .056, -.1], [x + .134, -.148 + i * .056, .1], i % 2 === 0 ? BLUE : MILK);
    else can(s, [x, -.2, 0], .092, .12, IRON, 8, WOOD);
  }
  s.tube([[0, 0, 0], [0, .32, 0]], .021, SILK, 5);
}

export function show(street: Scenery): void {
  const { life } = street;
  const stall = 'night-market', hall = 'dyers-hall', quay = 'gorge-lift';
  const tail = { x: -15.5, y: 229.36, z: 91 };
  street.add(stall, tail, (s) => {
    wire(s, [-1.78, .184, 0], [1.78, .184, 0], .184, .018, IRON);
    for (const x of [-1.78, 1.78]) s.tube([[x, .184, 0], [x, 6.82, 0]], .021, IRON, 5);
    for (const x of [-.25, .25]) sample(s, x, .41, .95, BLUE, x > 0);
  }, { change: (g, t) => { g.rotation.x = .002 * Math.sin(t * 1.1); } });
  street.add(stall, tail, (s) => {
    for (const x of [-1.42, -.915, 1, 1.49]) s.at([x, .184 * (x / 1.78) ** 2, 0], 0, () => sample(s, 0, .463, .745, x < 0 ? RED : LIME, x > 1));
  }, { change: () => life.read(SLEEVE)?.choice === 'credit' });
  street.add(stall, tail, (s) => {
    s.tube([[-1.5, .115, 0], [-1.5, -.24, .085], [-.718, -.24, .085], [-.718, .024, 0]], .021, BRASS, 5);
    s.at([-1.13, -.24, .085], 0, () => sample(s, 0, .685, .825, BLEED, true));
  }, { change: () => life.read(SLEEVE)?.choice === 'seconds' });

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
  street.add(hall, { x: -6.81, y: 222.65, z: 100.37 }, faces, { range: 23, change: () => life.read(FACES)?.step === 'step' });

  const scale = { x: -35.44, y: 65.53, z: 107.21 };
  street.add(quay, scale, (s) => {
    s.tube([[0, 0, -.106], [0, 2.61, -.106]], .035, JADE, 6);
    s.tube([[0, 0, -.154], [0, 0, .087]], .053, BRASS, 7, true);
    s.tube([[-.2, .32, -.034], [.2, .32, -.034]], .022, WOOD, 6);
    for (const i of [-.16, 0, .16]) s.box([i - .019, .273, -.03], [i + .019, .371, .01], i === 0 ? MILK : FLAME);
  }, { face: -90 });
  street.add(quay, scale, weight, { face: -90, change: (g, t) => {
    const hand = street.hand(RINSE), job = life.read(RINSE);
    const target = (job?.occurrence ?? 1) % 2 === 0 ? 1 : 3;
    g.rotation.z = hand?.tool.kind === 'dial' ? (hand.value - target) * .166 : job?.step === 'weigh' ? -.24 : .045 * Math.sin(t);
  } });
  street.add(quay, { x: -35.98, y: 67.32, z: 110.75 }, (s) => {
    turned(s, [0, 0, 0], [[0, 0], [.112, -.03], [.161, -.215], [.214, -.245], [.219, -.268], [.144, -.266], [.11, -.076], [0, -.064]], BRASS, 10);
    s.tube([[0, -.08, 0], [0, -.334, 0]], .025, IRON, 5);
  }, { change(g, t) { g.rotation.x = .46 * Math.sin(t * 6) * Math.max(0, 1 - (t % 32) / 1.73); } });

  street.add('under-market', { x: -18.56, y: 179, z: 118.38 }, (s) => {
    for (const x of [-.396, .386]) {
      s.box([x - .325, 0, -.212], [x + .325, .29, .208], OLD, { top: BLUE });
      s.tube([[x - .146, .132, .222], [x - .146, .213, .222], [x + .147, .213, .222], [x + .147, .132, .222]], .017, BRASS, 6);
      for (const q of [-1, 1]) s.box([x + .249 * q - .025, -.01, -.222], [x + .249 * q + .025, .297, .222], DARK);
    }
  }, { face: 90, change: () => !life.read(CASE)?.result });
}
