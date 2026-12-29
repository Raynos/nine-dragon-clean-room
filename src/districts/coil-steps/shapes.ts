import { BRASS, DARK, STEEL, WOOD, dye, painted, plain, p } from '../../look/things/make';
import { edge } from '../../zone/city/edges';
import type { Shapes } from '../../zone/city/shapes';
import { StreetFrame, type Frame } from '../../zone/rooms/street/build';
import { windingTable } from './bench';
import { decks, end, flights, GO, HALF, HIGH, LOW, MID, NORTH, SOUTH, STEPS, X } from './where';

const rail = painted([.043, .257, .216], { grime: .54, wet: .6 });
const tread = p('wood-planks', [1.38, 1.04, .72], { wet: .41, grime: .48 });
const stripe = painted([.78, .48, .14]);
const copper = plain([.54, .223, .083], { metal: .83, wet: .42 });
const sides = [-1, 1] as const;

function platforms(f: Frame): void {
  for (const { south, north, y, west, east } of decks) {
    f.block([west, y - .24, north], [east, y, south], DARK, true, true, tread);
    for (const [x, drop] of [[west, 'x'], [east - .1, 'X']] as const)
      f.rail([x, y, north], [x + .1, y + 1.1, south], rail, drop);
    if (y === MID) {
      for (const [z, drop] of [[north, 'z'], [south - .1, 'Z']] as const) {
        f.rail([west + .1, y, z], [X - HALF + .1, y + 1.1, z + .1], rail, drop);
        f.rail([X + HALF - .1, y, z], [east - .1, y + 1.1, z + .1], rail, drop);
      }
    }
    // Bands of end grain cross the stringers. The two shoes lap over the old slabs.
    for (const z of [north + .06, south - .06]) {
      f.s.box([west + .105, y, z - .05], [east - .105, y + .006, z + .05], BRASS, { skip: 'y' });
      f.s.box([west, y - .353, z - .061], [east, y - .24, z + .061], rail);
    }
  }
  // Short returns protect the old slab just beside the mouth, never across it.
  f.rail([60.04, HIGH, NORTH + .14], [X - HALF, HIGH + 1.1, NORTH + .24], rail, 'Z');
  f.rail([X + HALF, HIGH, NORTH + .14], [65.26, HIGH + 1.1, NORTH + .24], rail, 'Z');
  f.rail([60.09, LOW, SOUTH - .11], [X - HALF, LOW + 1.1, SOUTH - .01], rail, 'z');
}

function flight(f: Frame, from: number, floor: number): void {
  const north = end(from), rise = 3.5 / STEPS, { s } = f;
  for (let i = 0; i < STEPS; i++) {
    const z = from - i * GO, y = floor + (i + 1) * rise;
    const ink = dye(tread, .84 + ((i * 13 + Math.round(floor)) % 17) * .021);
    f.block([X - HALF, y - .194, z - GO], [X + HALF, y, z], DARK, true, false, ink);
    for (const k of sides) {
      const x = X + k * (HALF - .05);
      f.solid([x - .05, y, z - GO], [x + .05, y + 1.1, z]);
      f.street.bodies.push(edge([x, y + 1.094, z - GO / 2, GO / 2 + .025, 7, k * 90]));
      const a = X + k * 1.7;
      s.box([a - .21, y, z - .08], [a + .21, y + .004, z - .018], stripe, { skip: 'y' });
      if (!f.phone) for (const b of [-.16, .16]) s.box([a + b - .015, y, z - .068], [a + b + .015, y + .008, z - .037], DARK, { skip: 'y' });
    }
    if (!(i % 5)) s.box([X - 1.487, y, z - .068], [X + 1.487, y + .004, z - .023], BRASS, { skip: 'y' });
  }
  f.handrail({ low: [X, floor, from], high: [X, floor + 3.5, north], steps: STEPS, width: HALF * 2 }, rail);
  // The service lines run under the walking surface. Paired tubes pick up
  // the treads and the diagonal ties leave the underside open to view.
  for (const k of sides) {
    const x = X + k * 1.68, wire = X + k * 1.38;
    const bar = (a: number, h: number, r: number, paint = rail) =>
      s.tube([[a, floor - h, from], [a, floor + 3.5 - h, north]], r, paint, f.phone ? 5 : 8, true);
    bar(x, .154, .123, DARK); bar(x, .48, .059);
    bar(wire, .3, .053, copper); bar(wire - .1, .3, .028, STEEL);
    for (let j = 0; j < 8; j++) {
      const z = from - j * GO * 2.5, y = floor + j * 3.5 / 8;
      s.tube([[x, y - .16, z], [x, y - .48, z], [x, y + .28, z - GO * 2.5]], .047, rail, 5);
      if (j % 2 === 0) s.box([wire - .19, y - .389, z - .036], [wire + .09, y - .17, z + .03], DARK);
    }
  }
}

export const shapes: Shapes = ({ phone }) => {
  const street = new StreetFrame(phone);
  street.local([0, 0, 0], 0, f => {
    platforms(f);
    for (const { from, floor } of flights) flight(f, from, floor);
    windingTable(f);
  });
  return street.finish('coil-steps', [LOW, MID, HIGH]);
};
