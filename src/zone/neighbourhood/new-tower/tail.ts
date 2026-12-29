// The broken corner is just where the maker’s rail turns. The second
// strip leads across the yard. Its last fold points inland, up the lid.
import { BLUE, INK, IRON, JADE, MILK, PLANK, SILK, TILE, WOOD } from '../../../districts/meal-rail/kit';
import { levelOf, RAIL, X1 } from '../../../districts/tower-stair/plan';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { MAP, taken } from './fitter';
import { blue, chalk, fitting, wear } from './joinery';
import { district, stops } from './stops';

function cloth(s: Shape, a: V3, b: V3, c: V3, d: V3, paint: Paint) {
  s.quad(a, b, c, d, paint);
  s.quad(d, c, b, a, paint);
}
function paper(s: Shape) {
  const corners: V3[] = [[0, .635, 0], [.404, .249, -.105], [.086, -.27, -.044], [-.091, -.27, -.044], [-.421, .249, -.105]];
  const middle: V3 = [0, .203, .034];
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i], b = corners[(i + 1) % corners.length];
    const point = (p: V3, u: number): V3 => [p[0] * u, .203 + (p[1] - .203) * u, .034 + (p[2] - .034) * u];
    const band = (u: number, v: number, paint: Paint) => cloth(s, point(a, u), point(b, u), point(b, v), point(a, v), paint);
    band(.025, .29, i === 2 ? BLUE : BRASS);
    band(.29, .663, i % 2 ? blue : MILK);
    band(.663, .75, BLUE);
    band(.75, 1, i % 2 ? SILK : blue);
  }
  s.tube([corners[4], middle, corners[1]], .011, wear, 5);
  s.tube([[0, -.317, -.044], middle, corners[0]], .012, wear, 5);
  s.tube([[0, 0, -.037], [0, 0, .083]], .011, MILK, 5);
  for (const side of [-1, 1]) {
    const a: V3 = [side * .037, -.255, -.04], b: V3 = [side * .093, -.546, -.041], c: V3 = [side * .14, -.86, .036];
    s.tube([a, b, c], .012, chalk, 5);
    for (const p of [b, c]) s.at(p, 12, () =>
      cloth(s, [-.126, .055, 0], [.107, -.029, .01], [.125, .065, 0], [-.083, .108, -.019], side > 0 ? SILK : blue));
  }
}

function chip(s: Shape) {
  // Two broken edges, a copper dowel and the thread beneath the chip.
  s.box([-.123, -.155, -.792], [.117, .015, -.228], TILE, { bevel: .017 });
  s.box([-.125, -.156, -.225], [.037, -.02, .093], TILE, { bevel: .023 });
  s.box([.042, -.156, -.119], [.13, -.049, .083], TILE);
  s.box([-.032, -.156, -.087], [.604, -.031, .086], JADE, { bevel: .008 });
  s.box([-.081, -.121, -.244], [.071, .005, -.157], WOOD);
  s.tube([[.046, -.011, -.274], [.046, -.011, -.094]], .019, BRASS, 6, true);
  s.tube([[-.119, -.034, -.155], [.012, .03, -.168], [.141, -.025, -.13], [.197, .046, .098]], .009, MILK, 5);
  s.tube([[-.027, -.084, -.37], [.093, -.266, .067], [.09, -.893, .113]], .021, IRON, 6);
}

function fragments(s: Shape) {
  const strip = (x: number, z: number, angle: number) => s.at([x, .018, z], angle, () => {
    s.box([-.164, 0, -.054], [.163, .003, .045], blue);
    s.box([-.067, .003, -.052], [-.012, .005, .046], chalk);
    s.box([.102, .003, -.052], [.161, .005, .046], SILK);
  });
  for (let i = 0; i < 6; i++) strip(3.03 - i * .58, -4.01 + Math.sin(i) * .084, Math.sin(i * .5) * 10);
  for (let i = 0; i < 5; i++) strip(-.134 + .147 * Math.cos(i), -3.47 + i * .68, -92 + i * .8);
  strip(.146, -.122, -11);
  strip(.619, -.014, 0);
  strip(.962, -.112, -36);
  strip(.967, .103, 35);
}
function lid(s: Shape) {
  // The existing stack contains three 28 cm crates. The fitted cap
  // finishes exactly at its original 1.2 m standing surface.
  s.box([-.328, -.367, -.282], [.337, -.03, .266], PLANK, { bevel: .013 });
  for (const sign of [-1, 1]) {
    const x = .251 * sign;
    s.box([x - .027, -.391, -.293], [x + .027, -.024, .276], WOOD);
    s.tube([[x, -.19, -.305], [x, -.19, .278]], .018, BRASS, 6, true);
  }
  s.box([-.349, -.042, -.29], [.348, .001, .275], wear, { bevel: .004 });
  fitting(s, [0, -.181, -.288], 180);
  s.box([-.202, .001, -.189], [.223, .005, .115], MILK);
  for (const x of [-.209, .207]) s.box([x - .011, .005, -.238], [x + .011, .009, .209], SILK);
  for (const x of [-.095, -.029, .037]) s.box([x, .006, -.144], [x + .029, .009, x > 0 ? .103 : -.004], INK);
}

export function snag(street: Scenery) {
  const clear = () => !taken(street.o.visit.quests);
  const k = district('kite'), chipAt = { x: X1, y: levelOf('kites') + RAIL, z: 104.4 };
  street.add(k, chipAt, chip, { change: clear }).name = 'Chipped stair';
  street.add(k, { ...chipAt, x: X1 + .197, y: chipAt.y + .046, z: 104.498 }, paper, { change(g, now) {
    if (!clear()) return false;
    const tug = street.life.read(MAP) ? -.23 : 0;
    g.rotation.set(.044 * Math.sin(.93 * now), -.45 + .112 * Math.cos(now * 1.71), tug + .074 * Math.sin(now));
  } });
  street.add(k, { x: 58.67, y: levelOf('yard'), z: 123.37 }, fragments, { range: 29, change: clear });
  street.add(k, { ...stops.crate, y: stops.crate.y - .05 }, lid, { change: clear }).name = 'Marked lid';
}
