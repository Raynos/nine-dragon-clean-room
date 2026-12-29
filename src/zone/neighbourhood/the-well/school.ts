// The latch and the clapper orbit the actual opening. Translate the carriage
// along the front, leaving its two metres of through traffic clear.
import { bell, local } from '../../../districts/bell-school/site';
import { brass, chalk, ink, linen, metal, paper, red, slate, teak } from '../../../districts/bell-school/ink';
import { BRASS, can, plain, turned } from '../../../look/things/make';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import type { Scenery } from '../scenery';
import { WINDOW } from './orders';

const rubber = plain([.021, .023, .035], { wet: .5 }), dye = plain([.022, .111, .415], { wet: .84 });
const lead = 'bell-school', face = bell.turn, axis = face * Math.PI / 180;
const beside = (x: number, y: number, z: number) => ({
  x: bell.sill.x + Math.cos(axis) * x + Math.sin(axis) * z,
  y: bell.sill.y + y,
  z: bell.sill.z - Math.sin(axis) * x + Math.cos(axis) * z,
});

export function wheel(s: Shape, r: number, rim: Paint): void {
  const at = (i: number, radius: number, z = 0): V3 =>
    [Math.sin(Math.PI * i / 8) * radius, Math.cos(Math.PI * i / 8) * radius, z];
  s.tube(Array.from({ length: 17 }, (_, i) => at(i, r)), .026, rim, 7);
  for (let i = 0; i < 16; i += 4) s.tube([[0, 0, 0], at(i, r)], .021, brass, 6);
  s.tube([[0, 0, -.065], [0, 0, .071]], .054, ink, 8, true);
  s.tube([[0, 0, .07], [0, 0, .098]], .03, BRASS, 7, true);
  s.tube([at(1, r, -.01), at(1, r, .078)], .024, red, 6, true);
}

function satchel(s: Shape): void {
  s.tube([[0, 0, -.058], [0, 0, .058]], .061, rubber, 9, true);
  s.tube([[0, 0, .053], [0, 0, .079]], .025, brass, 7, true);
  s.tube([[0, 0, .065], [0, -.14, .064], [-.038, -.22, .035], [0, -.257, .025], [.042, -.209, .012]], .014, BRASS, 5);
  s.tube([[-.16, -.515, -.028], [-.108, -.28, -.01], [0, -.236, .014], [.108, -.287, .01], [.16, -.507, .035]], .021, red, 5);
  s.box([-.203, -.797, -.064], [.203, -.46, .058], ink, { bevel: .023 });
  s.box([-.179, -.774, -.073], [.182, -.44, -.057], paper);
  s.box([-.149, -.774, -.083], [.16, -.427, -.074], chalk);
  s.box([-.198, -.609, .051], [.198, -.454, .083], linen, { bevel: .016 });
  for (const side of [-1, 1]) {
    const x = side * .124;
    s.box([x - .021, -.732, .059], [x + .021, -.453, .092], red);
    s.tube([[x - .03, -.618, .098], [x - .03, -.661, .098], [x + .022, -.661, .098],
      [x + .034, side < 0 ? -.626 : -.682, .098]], .009, BRASS, 5);
  }
  // The stain is blue even in the shadow of the hood. Two drops run down.
  s.tube([[.031, -.457, .091], [.045, -.506, .091], [-.021, -.561, .091]], .028, dye, 6, true);
  for (const x of [-.024, .019]) s.tube([[x, -.532, .096], [x, -.607 - x, .096]], .01, dye, 5);
}

export function school(street: Scenery): void {
  const state = () => street.life.read(WINDOW);
  const returned = () => ['pull', 'tie'].includes(state()?.step ?? '') || !!state()?.result;
  const caught = () => !!state() && state()?.step !== 'third' && state()?.step !== 'miss';
  street.add(lead, bell.sill, s => {
    for (const side of [-1, 1]) {
      const x = side * .252;
      for (const z of [-.432, -.018]) {
        s.box([x - .038, .026, z - .008], [x + .038, .931, z + .008], slate);
        const n = side < 0 && z > -.1 ? 3 : 6;
        for (let i = 0; i < n; i++) {
          const y = .124 + .086 * i, out = z + (z < -.1 ? -.013 : .013);
          s.tube([[x - .028, y, out], [x + .03, y + .009 * (i % 2 - .5), out]], .009, i === n - 1 ? linen : chalk, 5);
        }
      }
      const end = side * 3.41;
      s.tube([[end, 1.348, -.141], [end, 1.348, .309], [end, 1.728, -.116]], .033, metal, 6);
      s.tube([[end, 1.334, .211], [end, 1.334, .321]], .117, brass, 10, true);
      s.tube([[end, 1.334, .321], [end, 1.334, .389]], .039, BRASS, 6, true);
      for (let j = 0; j < 3; j++) {
        const px = side * (.49 + j * .072);
        s.tube([[px, 1.202, .264], [px + .019, .96 + .037 * j, .287]], .024, j ? paper : red, 4);
      }
    }
    for (const y of [1.216, 1.452]) s.tube([[-3.41, y, .267], [3.41, y, .267]], .014, ink, 5);
    s.box([-.098, .015, -.201], [.083, .046, -.076], ink);
    s.tube([[-.071, .06, -.17], [.031, .06, -.096]], .012, chalk, 6);
    s.tube([[0, 1.69, -.141], [0, 1.69, .374], [0, 1.642, .374]], .021, brass, 6);
  }, { face, range: 46 });
  const rail = beside(0, 1.284, .276);
  street.add(lead, rail, satchel, { face, range: 46, change(g, t) {
    if (returned()) return false;
    const hand = street.hand(WINDOW), stop = caught();
    const n = hand ? hand.value : t * .58;
    const x = stop ? 0 : Math.sin(n * Math.PI / 2) * 2.95;
    g.position.x = rail.x + x * Math.cos(axis);
    g.position.z = rail.z - x * Math.sin(axis);
    g.rotation.z = stop ? 0 : .093 * Math.cos(n * Math.PI / 2);
  } }).name = 'ink-stained satchel';
  street.add(lead, beside(0, 1.652, .375), s => {
    turned(s, [0, 0, 0], [[.148, -.308], [.167, -.27], [.127, -.224], [.093, -.064], [.038, -.018], [.025, 0]], BRASS, 14);
    turned(s, [0, 0, 0], [[.14, -.239], [.145, -.223]], red, 12);
    s.tube([[0, -.122, 0], [0, -.358, 0]], .017, brass, 6);
    can(s, [0, -.378, 0], .042, .062, ink, 8);
  }, { face, change(g, t) {
    const playing = state()?.step === 'pull' && street.hand(WINDOW)?.aligned;
    const shared = state()?.choice === 'shared';
    const moving = shared ? t % 23 < 3 : t % 18 < 1.2;
    g.rotation.x = playing || state()?.step === 'tie' || (state()?.result && moving) ? Math.sin(8 * t) * .48 : 0;
  } }).name = 'brass school bell';
  // The descending line is on the jamb, never over the walking lane below.
  const lower = local(-2.202, 2.04, .209);
  street.add(lead, lower, s => {
    s.box([-.174, -.203, -.24], [.182, .254, -.092], teak, { bevel: .027 });
    for (const x of [-.161, .161]) {
      s.tube([[x, .02, -.008], [x, 1.52, -.008]], .012, ink, 5);
      s.tube([[x, 1.52, -.008], [x, 1.631, -.198]], .018, brass, 5);
    }
    s.tube([[.17, .027, .01], [.229, -.57, .009], [.181, -.68, .009]], .018, red, 6);
    s.box([.107, -.726, -.018], [.277, -.667, .042], BRASS, { bevel: .012 });
  }, { face });
  street.add(lead, lower, s => wheel(s, .159, red), { face, change(g, t) {
    g.rotation.z = !caught() || state()?.step === 'basket' ? -.08 : t * 1.81;
  } });
  street.add(lead, { ...lower, y: lower.y - .16 }, s => {
    for (const x of [-.204, .204]) s.tube([[0, 0, 0], [x, -.35, 0]], .015, ink, 5);
    for (let i = 0; i < 4; i++) {
      const w = .19 + i * .012;
      s.box([-w, -.563 + i * .062, -.095], [w, -.51 + i * .062, .131], i === 2 ? red : teak);
    }
    s.box([-.17, -.343, -.076], [.17, -.307, .116], rubber);
  }, { face, change(g, t) {
    g.position.y = lower.y - .16 + (!caught() || state()?.step === 'basket' ? 0 : 1.16 * (.5 + .5 * Math.sin(t * 1.47)));
  } }).name = 'satchel return';
}
