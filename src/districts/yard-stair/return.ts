// The backs of the last four workshops. Their street rooms take the first
// 2.7 m of a 6.2 m shell. The water plant fits INSIDE the remaining 3.5 m.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { turned } from '../../look/things/make';
import { BLACK, GREEN, IRON, RUST, STEEL, TIN, WATER, WHITE, strokes } from '../edge-gate-yard/paint';
import { DEEP, FLOOR } from '../foundry/where';
import { SOOT } from '../foundry/works';
import { GROUND, SHOPS } from './where';

export const BRASS: Paint = { scan: 'plain', tint: [.76, .41, .11], metal: .65, wet: .4, grime: .38 };
export const BLUE: Paint = { ...GREEN, tint: [.38, .84, 1.34] };
export const ZINC: Paint = { ...IRON, tint: [1.06, 1.12, 1.15] };
// Bright edges on the faces that turn away from the furnace. Leave the
// castings dark. The replaced foot still shows its new rolled finish.
const ROLLED: Paint = { ...STEEL, tint: [.72, .78, .8], metal: .58, grime: .31 };
const SCALE: Paint = { scan: 'concrete-stained', tint: [.69, .63, .53], grime: .9, wet: .86 };
const DRY: Paint = { scan: 'paving-slabs', tint: [.83, .78, .7], grime: .64, wet: .22 };
const SAND: Paint = { scan: 'rock-dark', tint: [1.54, 1.22, .83], grime: .91, wet: .96 };
const MOSS: Paint = { scan: 'plaster-mossy', tint: [.42, .51, .31], grime: .84, wet: .92 };
export const BED = .012, STOP = 11.14;
/** Index of the broken tooth, counted clockwise from the seam. */
export const CHIP = 9;

/** Brass rubbed into the sand bed where the jackets are laid down. The
 * imprint on the turntable has the same missing piece as the test ring. */
function imprint(s: Shape, v: number, worn: boolean): void {
  const p = (i: number, r: number): V3 => [Math.sin(i * Math.PI / 14) * r, BED + .008, v - Math.cos(i * Math.PI / 14) * r];
  for (let i = -14; i < 14; i++) {
    if (worn && (i % 4 === 1 || i === -8)) continue;
    const outside = i === CHIP ? .66 : .79, inside = worn ? .61 : .555;
    s.quad(p(i, inside), p(i + 1, inside), p(i + 1, outside), p(i, outside), i < 0 ? BRASS : BLUE);
  }
}

/** Mill floor at 64. The diagonal edge dies into the existing 65 m plinth.
 * The stone changes at the back of the tin fence, where ground() begins. */
function paving(wet: Shape): void {
  const r = dice(19451), edge = (z: number): number => Math.min(-119, -124 - .423 * (z - 213));
  wet.at([0, GROUND + BED, 0], 0, () => {
    for (let z = 195; z < 230.89; z += 2.3) {
      const b = Math.min(230.9, z + 2.3);
      for (let x = -153.7; x < edge(z) - .005; x += 2.58) {
        const right = Math.min(edge(z), x + 2.58);
        const shade = .85 + .19 * r(), damp = z > 205 && z < 217 && x < -137;
        const coat: Paint = damp ? SCALE : { ...DRY, tint: [.86 * shade, .8 * shade, .73 * shade] };
        // The scan has real joints. Keep them in register across the
        // clipped slabs, especially where the street turns to meet them.
        const lip = Math.max(x + .04, Math.min(right, edge(b)));
        wet.quad([x, 0, b], [lip, 0, b], [right, 0, z], [x, 0, z], coat, { uv: [[x, -b], [lip, -b], [right, -z], [x, -z]] });
      }
    }
  });
}

/** Running surfaces are 160 mm wide, 12–20 mm proud. A sand-blackened
 * trench is kept to the shaded side, out of the path of the mould trolley. */
export function rails(s: Shape, wet: Shape, at: V3, yaw: number): void {
  paving(wet);
  s.at(at, yaw, () => {
    const r = dice(2071);
    for (const x of [-.94, .94]) {
      for (let i = 0; i < 7; i++) {
        const v = 4.57 + i * 2.83, y = BED + .012 + r() * .008;
        s.box([x - .08, BED - .001, v], [x + .08, y, v + 2.813], RUST, { top: i === 5 && x < 0 ? ZINC : STEEL, skip: 'y' });
        const u = x > 0 ? .88 : -.92;
        s.quad([u, y + .003, v + 2.72], [u + .043, y + .003, v + 2.66], [u + .037, y + .003, v + .05], [u, y + .003, v + .09], BRASS);
        for (const z of [v + .15, v + 2.66]) {
          const f = x * 1.18;
          s.box([f - .1, BED - .001, z - .087], [f + .1, y, z + .087], IRON, { skip: 'y' });
          s.tube([[f, y, z], [f, y + .005, z]], .036, STEEL, 6, true);
        }
      }
    }
    for (const v of [4.79, STOP, 18.14, 24.12]) {
      // The brass halves of the pattern sit above the two stops in the stone.
      s.box([-.86, BED - .001, v - .06], [.86, BED + .013, v + .06], v === STOP ? BRASS : IRON, { skip: 'xyX' });
      for (const k of [-1, 1]) s.box([k * .79 - .054, BED, v - .34], [k * .79 + .054, BED + .018, v + .34], v === STOP ? BLUE : RUST, { skip: 'y' });
    }
    imprint(s, STOP, false);
    imprint(s, 24.12, true);
    // A long trail of escaped sand, then the shoe of a square drain.
    let width = .57, stain = .21;
    for (let i = 0; i < 16; i++) {
      const v = 4.56 + .74 * i, d = .23 + .56 * r(), y = BED + .005;
      s.quad([-3.26, y, v + .74], [-3.26 + d, y, v + .74], [-3.26 + width, y, v], [-3.26, y, v], SAND, { v0: i * .74 });
      const edge = .094 + r() * .48;
      s.quad([-3.57 - edge, y, v + .74], [-3.57, y, v + .74], [-3.57, y, v], [-3.57 - stain, y, v], MOSS, { v0: i * .74 });
      width = d; stain = edge;
    }
    s.box([-3.57, BED - .003, 4.63], [-3.22, BED + .01, 16.57], SCALE, { skip: 'y' });
    for (const u of [-3.58, -3.24]) s.box([u, BED - .002, 4.63], [u + .042, BED + .016, 16.57], STEEL, { skip: 'y' });
    s.box([-3.6, BED - .004, 16.56], [-2.97, BED + .009, 17.75], BLACK, { skip: 'y' });
    for (let i = 0; i < 11; i++) s.box([-3.6, BED + .008, 16.59 + i * .11], [-2.97, BED + .018, 16.65 + i * .11], STEEL, { skip: 'y' });
  });
}

/** A trunnion seat. A piece of bright plate under the right leg takes the
 * place of the old casting. The shoe bears on the actual slab at 65. */
function saddle(s: Shape, x: number, renewed: boolean): void {
  const foot = renewed ? ROLLED : RUST;
  s.box([x - .35, 65 - FLOOR, -2], [x + .35, .13, -.25], foot, { bevel: .025, skip: 'y' });
  s.box([x - .22, .13, -1.84], [x + .22, .61, -.47], IRON);
  s.box([x - .29, .48, -1.91], [x + .29, .62, -.54], foot);
  if (renewed) {
    s.box([x - .24, .14, -.5], [x + .24, .34, -.45], BLUE);
    for (const side of [-.23, .23]) s.tube([[x + side, .13, -.37], [x + side, .21, -.37]], .055, STEEL, 6, true);
  }
}

function vessel(s: Shape, water: boolean): void {
  // The spun neck, both rolled beads and the dished underside are one skin.
  for (const x of [-.78, .78]) saddle(s, x, water && x > 0);
  const h = water ? 5.08 : 4.4;
  turned(s, [0, 0, -1.46], [[0, .38], [.67, .45], [1.19, .57], [1.31, .78],
    [1.31, 1.41], [1.38, 1.44], [1.38, 1.55], [1.31, 1.59],
    [1.31, h - .72], [1.38, h - .69], [1.38, h - .58], [1.31, h - .54],
    [1.31, h], [1.16, h + .19], [.36, h + .4], [0, h + .4]],
  water ? BLUE : RUST, 16, { paints: [IRON, IRON, ZINC, IRON, IRON, ROLLED, ZINC, water ? BLUE : RUST, IRON, ROLLED, ZINC] });
  s.tube([[0, h + .36, -1.46], [0, h + .85, -1.46], [0, h + 1.2, -1.82], [0, h + 1.2, -3.1]], .27, IRON, 10);
  s.tube([[0, h + .41, -1.46], [0, h + .56, -1.46]], .38, ZINC, 10, true);
  if (water) {
    // Water behind the scale, with a stain up to the old high-water line.
    s.box([-.23, 1.69, -.22], [.23, 4.25, -.05], BLACK);
    s.box([-.18, 1.73, -.06], [.18, 4.21, -.03], WHITE);
    s.box([-.13, 1.75, -.04], [.03, 3.19, -.02], BLUE);
    for (let n = 0; n < 12; n++) s.box([n % 3 ? .05 : -.04, 1.89 + n * .2, -.022], [.18, 1.92 + n * .2, -.006], n === 9 ? RUST : BLACK);
    for (const a of [-1, 1]) s.tube([[a * .25, 1.63, -.15], [a * .25, 4.32, -.15]], .047, BRASS, 6, true);
    s.box([.42, 2.42, -.58], [1.19, 3.32, -.24], BLUE, { bevel: .02 });
    strokes(s, WATER, [.47, 2.54, -.23], .66, .047, WHITE);
  } else {
    // Two sheets folded back 30 mm at the rim. Clear gaps at the ties so
    // the dented orange shell shows right through to the service side.
    for (const [x, y, wide] of [[-.78, 1.76, 1.5], [-.18, 2.7, 1.32]] as const) {
      s.box([x, y, -.22], [x + wide, y + .81, -.11], ROLLED, { bevel: .018 });
      for (const up of [y, y + .78]) s.box([x - .03, up, -.29], [x + wide + .03, up + .03, -.08], ZINC);
      for (const u of [x + .09, x + wide - .09]) s.tube([[u, y + .65, -.55], [u, y + .65, -.075]], .055, IRON, 6, true);
    }
  }
}

/** The old moulds cool here in their jackets. A collector above them takes
 * the vapour back through the rear wall. The last rack has been stripped. */
function collector(s: Shape, empty: boolean): void {
  const h = empty ? 2.83 : 3.62;
  for (const x of [-1.64, 1.64]) {
    saddle(s, x, false);
    s.box([x - .09, .61, -.92], [x + .09, h, -.7], GREEN);
  }
  for (const y of [.65, 1.64, 2.52]) {
    s.box([-1.78, y, -2.95], [1.78, y + .11, -.57], IRON, { top: ZINC });
    if (!empty) for (let i = 0; i < (y === 1.64 ? 4 : 6); i++) {
      const x = i * .49 - 1.44;
      s.box([x, y + .11, -1.67], [x + .39, y + .72, -.83], i === 3 && y === .65 ? BLUE : RUST);
      s.box([x + .07, y + .33, -.84], [x + .31, y + .38, -.77], STEEL);
    }
  }
  s.box([-2.05, h, -3.12], [2.05, h + .14, -.18], STEEL, { bevel: .028 });
  s.box([-1.94, h + .14, -2.96], [1.94, h + .48, -.26], empty ? TIN : GREEN);
  s.tube([[0, h + .46, -1.36], [0, h + 1.69, -1.36], [0, h + 2.21, -1.96], [0, h + 2.21, -3.11]], .45, ZINC, 10);
  s.box([-.64, h + 1.58, -3.17], [.64, h + 2.84, -2.92], RUST);
  for (const x of [-1.75, 1.75]) s.tube([[x, h + .45, -.49], [x, h + 1.8, -3.09]], .046, IRON, 5);
}

export function workshops(s: Shape): void {
  SHOPS.slice(0, 4).forEach(({ x, z, turn, wide, high }, i) => {
    const a = turn * Math.PI / 180, w = wide / 2;
    s.at([x - Math.sin(a) * DEEP / 2, FLOOR, z - Math.cos(a) * DEEP / 2], turn + 180, () => {
      s.box([-w, -.046, -3.34], [w, high, -3.12], i % 2 ? SCALE : SOOT);
      s.box([-w, -.053, -3.15], [w, 65 - FLOOR, 0], SCALE);
      for (const k of [-1, 1]) {
        const u = k * (w - .11);
        s.box([u - .13, -.04, -.32], [u + .13, high, .04], IRON);
        s.box([u - .18, -.04, -.4], [u + .18, .28, .09], i === 1 ? BLUE : RUST);
        s.tube([[u, high - 2.02, -.08], [k * 1.81, high - .31, -.08]], .09, RUST, 5);
      }
      // Raised skylight to the wall's narrow clerestory. Steel flats on top,
      // felt beneath the seam and a rain cap, seen from the freight bridge.
      const side = i % 2 ? 1 : -1;
      s.box([-w, high - 1.87, -.33], [w, high, -.13], i % 2 ? BLUE : TIN);
      s.box([-w, high - 2.05, -.41], [w, high - 1.85, .015], ZINC);
      s.box([-1.79, high - 1.71, -.16], [1.79, high - .34, -.06], BLACK);
      for (let j = 0; j < 5; j++) s.box([-1.73, high - 1.59 + j * .25, -.1], [1.73, high - 1.49 + j * .25, .07], i % 2 ? GREEN : RUST);
      const sx = side * 2.36;
      s.tube([[sx, .16, -2.89], [sx, .52, -.9], [sx, 1.18, -.66], [sx, high + .6, -.66]], .14, i % 2 ? RUST : BLUE, 9);
      for (const y of [1.36, 4.33, high + .11]) s.box([sx - .23, y, -1.04], [sx + .23, y + .12, -.44], ZINC);
      const top = high + .69 + (3 - i) * .36;
      turned(s, [sx, 0, -.66], [[.2, high + .26], [.21, top], [.43, top + .08], [.43, top + .16], [0, top + .23]], ZINC, 10);
      for (const u of [-2.87, -.54, 1.98]) s.box([u, high + .08, -DEEP - .13], [u + .06, high + .13, .09], STEEL);
      if (i < 2) vessel(s, i === 1);
      else collector(s, i === 3);
    });
  });
}
