import { BRASS, DARK, STEEL, dye, painted, plain, p } from '../../look/things/make';
import { edge } from '../../zone/city/edges';
import type { Shapes } from '../../zone/city/shapes';
import { StreetFrame, type Frame } from '../../zone/rooms/street/build';
import { windingTable } from './bench';
import { decks, end, flights, GO, HALF, HIGH, LOW, MID, NORTH, scissor, SOUTH, STEPS, TURN, X, yard } from './where';

const rail = painted([.043, .257, .216], { grime: .54, wet: .6 });
const tread = p('wood-planks', [1.38, 1.04, .72], { wet: .41, grime: .48 });
const stripe = painted([.78, .48, .14]);
const riser = p('wood-dark', [1.47, 1.36, 1.05], { wet: .38, grime: .42 });
const brassLip = plain([.68, .349, .09], { glow: .009, wet: .47, metal: .38 });
const copper = plain([.54, .223, .083], { metal: .83, wet: .42 });
const sides = [-1, 1] as const;

// The old steps have two surfaces. The stair file keeps the millimetre
// top. The drawn boards round their centres and thickness independently
// to centimetres. Put paint above the higher one on each individual step.
export function treadTop(floor: number, step: number, i: number): number {
  const top = floor + step * (i + 1), depth = step + .35;
  // The first three centres are inside Noodle Yard's unpainted strip
  // through x 64.2. Only the structural steps stand there.
  if (floor === yard.y && i < 3) return top;
  const board = Math.round((top - depth * .5) * 100 - 1e-6) / 100 + Math.round(depth * 100) / 200;
  return Math.max(board, top);
}

// Insulated feed on the existing dividing rail. The black joint wraps
// move from one bend to another. The feet leave bright spots on each
// change of direction, with shorter remnants between the turns.
function oldStair({ s, phone }: Frame): void {
  const glass = plain([1, .67, .33], { glow: .4, wet: .23 });
  const rubber = plain([.026, .024, .019], { wet: .32 });
  const sheath = plain([.56, .137, .032], { grime: .52, wet: .55, glow: .008 });
  for (const [i, { low, high, floor, top, east, step, n, bank }] of scissor.entries()) {
    const span = Math.hypot(high.x - low.x, high.z - low.z), rise = (n - 1) * step;
    s.at([low.x, floor + step, low.z], east ? TURN : TURN - 180, () => {
      const core = -1.12, up = .474;
      s.tube([[0, up, core], [span, rise + up, core]], .038, sheath, phone ? 5 : 7);
      for (const t of [.08, .46 + ((i * 5) % 9 - 4) * .035, .92]) {
        const x = span * t, y = up + rise * t;
        s.box([x - .046, y - .074, core - .117], [x + .046, y + .074, core + .043], rubber);
        if (!phone) s.box([x - .024, y - .026, core + .043], [x + .024, y + .026, core + .054], BRASS);
      }
      for (let k = 0; k < n; k++) {
        const lip = !k || k === n - 1;
        if (!lip && (i + k) % 4) continue;
        const x = span * k / (n - 1), y = treadTop(floor, step, k) - floor - step, wear = ((i * 9 + k * 7) % 16) / 16;
        for (const edge of sides) {
          const z = edge * .91;
          const ink = lip ? dye(brassLip, .83 + wear * .28) : dye(rail, 1.25 + wear * .55);
          s.box([x - .08, y - .016, z - .16], [x + .08, y + .004, z + .16 - wear * .096], ink, { skip: 'xXyzZ' });
          if (lip) s.box([x - .08, y - .016, z + .18], [x + .08, y + .004, z + .226], BRASS, { skip: 'xXyzZ' });
        }
      }
      // Walking the flight below gives a long view of these soffits.
      // The first run rests on the yard. Leave its low end unencumbered.
      if (i > 0) {
        const bed = -.596;
        for (const z of [-.8, .8]) {
          s.tube([[0, bed, z], [span, bed + rise, z]], .056, z > 0 ? rail : copper, phone ? 4 : 6);
        }
        for (const k of [4, n - 4]) {
          const x = span * k / (n - 1), y = bed + step * k;
          s.box([x - .051, y - .085, -.898], [x + .051, y + .12, .898], rail, { skip: 'Y' });
          for (const z of [-.8, .8]) {
            s.box([x - .057, y - .104, z - .074], [x + .057, y + .03, z + .074], BRASS, { skip: 'YzZ' });
          }
        }
      }
      if (!east) return;
      // The east return spans both flights. Turn the feed back along
      // the other rail through an iron junction box at the landing.
      s.at([span, top - floor - step, -1.395], 0, () => {
        s.tube([[0, up - step, 1.395 + core], [.144, up, .155], [.144, up, -.155], [0, up + step, -1.395 - core]], .038, sheath, 5);
        s.box([.036, .25, -.096], [.216, .51, .096], rail, { top: STEEL });
        s.box([.216, .28, -.067], [.228, .48, .067], DARK);
        s.box([.228, .399, -.053], [.236, .441, .053], stripe);
        // A 450 mm slab supports the hood. Opposite ends are folded
        // round the glass, so the lamp also reads from below.
        const edge = 1.208;
        s.box([edge - .185, -.533, -.474], [edge + .185, -.446, .474], rail, { skip: 'Y' });
        s.box([edge - .108, -.671, -.372], [edge + .108, -.533, .372], glass, { skip: 'Y' });
        for (const k of sides) {
          const z = k * .398;
          s.box([edge - .147, -.707, z - .043], [edge + .147, -.531, z + .043], DARK, { skip: 'Y' });
          if (!phone) s.box([edge + k * .136 - .014, -.653, -.39], [edge + k * .136 + .014, -.626, .39], BRASS);
        }
        for (const z of phone ? [-.18, .18] : [-.24, 0, .24])
          s.tube([[edge - .132, -.512, z], [edge - .132, -.702, z], [edge + .132, -.702, z], [edge + .132, -.512, z]], .014, STEEL, 4);
        if (i % 6 === 2 * (bank % 3))
          s.lamp({ at: [edge, -.733, 0], power: 1.8, reach: 3.1, kind: 'lamp', colour: [1, .67, .33], inside: true, few: true });
      });
    });
  }
}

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
    f.block([X - HALF, y - .194, z - GO], [X + HALF, y, z], dye(riser, .82 + (i * 7 % 5) * .075), true, false, ink);
    for (const k of sides) {
      const x = X + k * (HALF - .05);
      f.solid([x - .05, y, z - GO], [x + .05, y + 1.1, z]);
      f.street.bodies.push(edge([x, y + 1.094, z - GO / 2, GO / 2 + .025, 7, k * 90]));
      const a = X + k * 1.7;
      s.box([a - .21, y, z - .08], [a + .21, y + .004, z - .018], brassLip, { skip: 'y' });
      s.box([a - .21, y - .029, z], [a + .21, y, z + .005], brassLip, { skip: 'xXyYz' });
      if (!f.phone) for (const b of [-.16, .16]) s.box([a + b - .015, y, z - .068], [a + b + .015, y + .008, z - .037], DARK, { skip: 'y' });
    }
    if (!(i % 5)) {
      s.box([X - 1.487, y, z - .068], [X + 1.487, y + .004, z - .023], BRASS, { skip: 'y' });
      s.box([X - 1.487, y - .028, z], [X + 1.487, y, z + .005], brassLip, { skip: 'xXyYz' });
    }
  }
  f.handrail({ low: [X, floor, from], high: [X, floor + 3.5, north], steps: STEPS, width: HALF * 2 }, rail);
  // A guard at the middle catches the light as the stair rises
  // out of shadow. Recess the housing against an existing upright.
  const side = floor === LOW ? -1 : 1;
  s.at([X + side * (HALF - .045), floor + 3.5 * .5, from - STEPS * GO * .5], side * 90, () => {
    s.box([-.214, .57, -.096], [.214, .87, -.026], rail);
    s.box([-.23, .825, -.184], [.23, .895, .019], DARK, { top: rail });
    s.box([-.18, .625, -.153], [.18, .813, -.089], plain([1, .67, .33], { glow: .33 }), { skip: 'Z' });
    for (const x of [-.15, -.05, .05, .15])
      s.box([x - .009, .59, -.176], [x + .009, .83, -.154], STEEL, { skip: 'yY' });
    s.box([-.213, .572, -.18], [.213, .608, -.071], BRASS);
    s.lamp({ at: [0, .68, -.238], colour: [1, .67, .33], power: 2.1, reach: 3.5, inside: true, kind: 'lamp', few: true });
  });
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
    oldStair(f);
    platforms(f);
    for (const { from, floor } of flights) flight(f, from, floor);
    windingTable(f);
  });
  return street.finish('coil-steps', [64, 84, 104, 124, LOW, MID, HIGH]);
};
