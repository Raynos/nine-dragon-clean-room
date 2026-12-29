// The cold end of the pour. Coordinates on the low house are those of
// 19451 / 2071. The sloping returns follow the two houses behind the yard.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { BLACK, GREEN, IRON, RUST, STEEL, STONE, TIN, WHITE, WOOD } from '../edge-gate-yard/paint';
import { SOOT } from '../foundry/works';
import { FENCES } from './plan';
import { BLUE, BRASS, CHIP, ZINC, rails, workshops } from './return';
import { GROUND } from './where';

export const HOUSE: V3 = [-135.166, GROUND, 202.14], TURN = -7;
export const AXLE: V3 = [-2.53, 1.24, 4.51], DECK = 2.48;

/** Two pieces held up to a fan. The matching chip at four o'clock is
 * cast right through the blue side. The collar is visible edge on. */
export function half(s: Shape, moving: boolean): void {
  const colour = moving ? BLUE : BRASS;
  const p = (t: number, r: number, z: number): V3 => [Math.sin(t) * r, Math.cos(t) * r, z];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14 - (moving ? 0 : 1)) * Math.PI, b = a + Math.PI / 14, cut = moving && i === CHIP;
    const out = cut ? .66 : .79, inner = .555, front = .103, back = .045;
    s.quad(p(a, inner, front), p(b, inner, front), p(b, out, front), p(a, out, front), cut ? BRASS : colour);
    s.quad(p(a, out, front), p(b, out, front), p(b, out, back), p(a, out, back), STEEL);
    s.quad(p(a, inner, back), p(b, inner, back), p(b, inner, front), p(a, inner, front), IRON);
    if (i % 4 === 1 && !cut) s.tube([p(a, .677, .095), p(a, .677, .128)], .036, STEEL, 6, true);
  }
  const x = moving ? .06 : -.06;
  for (const y of [-.86, .86]) s.box([x - .054, y - .12, .025], [x + .054, y + .12, .114], colour);
}

function testBed(s: Shape): void {
  s.box([-4.67, .11, 4.234], [4.67, 2.014, 4.33], SOOT);
  s.box([-4.43, .13, 4.34], [-.36, 2.02, 4.442], IRON);
  s.box([-3.71, .28, 4.439], [-1.42, 2.02, 4.461], BLACK);
  s.at(AXLE, 0, () => {
    half(s, false);
    s.tube([[0, 0, -.096], [0, 0, .064]], .127, STEEL, 12, true);
    s.tube([[0, 0, .06], [0, 0, .093]], .074, BRASS, 6, true);
    for (const y of [-.92, .92]) {
      s.box([-1.24, y - .07, -.1], [1.91, y + .07, .025], RUST);
      s.box([-1.24, y + .03, .023], [1.91, y + .07, .053], STEEL);
    }
  });
  // Mouth of the narrow checking light on the worn line of brass.
  s.box([.48, .11, 4.37], [1.36, .51, 4.59], RUST, { bevel: .023 });
  s.box([.67, .02, 4.553], [1.17, .33, 4.611], BLACK);
  for (const x of [.7, 1.01]) s.box([x, .04, 4.58], [x + .12, .318, 4.625], BRASS);
}

/** b280 was a bare green canopy. Use it as the hood. The new sill and
 * crossbars start 2.4 m up, with room behind the rail for a worker. */
function drying(s: Shape): void {
  s.box([.33, .14, 4.361], [4.55, 2.32, 4.438], BLUE);
  for (let i = 0; i < 11; i++) s.box([.35, .32 + .171 * i, 4.43], [4.56, .37 + .171 * i, 4.464], i === 2 ? RUST : GREEN);
  s.box([.35, 2.19, 4.32], [4.55, 2.34, 4.65], IRON);
  // One part of an old jacket left in the rack, hung up to drip.
  for (const x of [1.88, 3.92]) {
    s.box([x, .2, 4.453], [x + .09, 2.24, 4.562], STEEL);
    s.tube([[x, 1.45, 4.52], [x, 1.39, 4.606], [x + .34, 1.39, 4.606], [x + .34, 1.45, 4.52]], .029, BRASS, 5);
  }
  s.box([2.09, .58, 4.471], [3.68, 1.96, 4.522], SOOT);
  for (let i = 0; i < 5; i++) {
    const x = 2.21 + i * .281;
    s.box([x, .74 + (i % 3) * .071, 4.51], [x + .19, 1.84, 4.594], i === 3 ? BRASS : RUST, { bevel: .018 });
  }
  // The crossbar seats the sill on the ribs, above 2.40 m clear. Its
  // flange is visible from under the worker even on the narrow lens.
  s.box([-.25, 2.443, 4.32], [2.88, DECK, 5.72], STEEL, { bevel: .012 });
  s.box([-.216, 2.4, 5.01], [2.85, 2.447, 5.11], ZINC);
  s.box([-.19, 2.414, 5.59], [2.824, 2.455, 5.711], GREEN);
  for (const x of [.04, .84, 1.68, 2.61]) {
    s.box([x - .057, 2.405, 4.38], [x + .057, 2.445, 5.69], RUST);
    for (const z of [4.61, 5.44]) s.box([x - .072, 2.401, z], [x + .072, 2.448, z + .058], ZINC);
    s.box([x - .047, 2.48, 5.49], [x + .047, 3.28, 5.58], GREEN);
  }
  for (const y of [2.73, 3.29]) s.tube([[.035, y, 4.49], [.035, y, 5.56], [2.62, y, 5.56], [2.62, y, 4.49]], .036, y > 3 ? BRASS : GREEN, 7);
  s.box([-.34, 4.18, 5.58], [2.89, 4.32, 5.77], BLUE);
  s.box([.12, DECK, 4.21], [2.81, 4.34, 4.46], SOOT);
  for (const x of [.03, 2.69]) {
    s.box([x - .062, DECK, 5.58], [x + .062, 4.27, 5.72], IRON);
    s.tube([[x - .074, 4.089, 5.66], [x + .074, 4.089, 5.66]], .096, BRASS, 9, true);
  }
  s.box([-.27, 2.46, 5.44], [-.1, 4.22, 5.57], IRON);
  s.tube([[-.2, 2.47, 5.6], [-.2, 4.12, 5.6], [.12, 4.18, 5.67]], .014, STEEL, 5);
}

/** The east wall of 19441 has two warm grilles and a painted circle for an
 * extractor. Keep the glazing and the light between them uncovered. */
function wash(s: Shape): void {
  for (const [x, bottom, width] of [[-1.61, .22, 1.16], [2.16, .71, .83], [-1.28, 2.86, 1.3]] as const) {
    s.box([x - width / 2, bottom - .095, -.03], [x + width / 2, bottom, .134], STONE, { bevel: .015 });
    for (const u of [x - width / 2 + .08, x + width / 2 - .08]) {
      s.tube([[u, bottom, .077], [u, bottom + .39, .077]], .022, GREEN, 5);
    }
    s.tube([[x - width / 2, bottom + .39, .077], [x + width / 2, bottom + .39, .077]], .028, STEEL, 6, true);
  }
  // A drain off the first floor comes down beside the low window, then
  // over the casing of the fan into a sleeve in the retaining wall.
  s.tube([[1.16, 5.87, 0], [1.16, 5.87, .096], [.35, 5.68, .096], [.26, 5.38, .096],
    [.26, .68, .096], [.42, .44, .096], [1.38, .4, .096], [1.42, .19, .096]], .047, ZINC, 6);
  for (const h of [.84, 1.9, 3.14, 4.96]) s.box([.16, h, -.02], [.36, h + .062, .178], RUST);
  s.box([1.66, .16, -.025], [2.49, .604, .108], IRON);
  for (let i = 0; i < 5; i++) s.box([1.73, .22 + i * .071, .1], [2.41, .251 + i * .071, .135], STEEL);
  // One repaired drying bar. The end nearest the living room is wrapped.
  for (const u of [-2.16, -.4]) s.tube([[u, 2.37, 0], [u, 2.79, .49], [u, 2.79, 0]], .032, IRON, 5);
  s.tube([[-2.35, 2.79, .49], [-.21, 2.79, .49]], .045, GREEN, 7, true);
  s.tube([[-1.96, 2.79, .49], [-1.58, 2.79, .49]], .052, WHITE, 7, true);
}

/** Used jackets hang back to back on the solid tin fence. From the street
 * the blue half hangs by itself. The trolley side has the matching brass. */
function stopBoard(s: Shape): void {
  const [[a, b], [c, d], h] = FENCES[0]!, wide = Math.hypot(c - a, d - b);
  s.at([(a + c) / 2, h, (b + d) / 2], -Math.atan2(d - b, c - a) * 180 / Math.PI, () => {
    s.box([-wide / 2, -.02, -.109], [wide / 2, .123, .102], STONE);
    for (const y of [.39, 1.97]) s.box([-wide / 2, y, -.093], [wide / 2, y + .082, -.042], IRON);
    for (const k of [-1, 1]) {
      for (const x of [1.89, 4.03, 6.15]) s.box([k * x - .045, 0, -.11], [k * x + .045, 2.18, -.025], GREEN);
      s.tube([[k * 1.89, .44, -.098], [k * 4.03, 2.03, -.098], [k * 6.15, .44, -.098]], .036, RUST, 5);
      s.at([.26, 1.21, k * .113], k > 0 ? 0 : 180, () => {
        s.box([-.99, -.96, -.086], [1.01, .96, .025], k > 0 ? WOOD : SOOT);
        half(s, k > 0);
        for (const x of [-.86, .86]) s.box([x - .05, -.93, .017], [x + .05, .93, .048], STEEL);
      });
    }
  });
}

/** The shutter panels in the old bake stop 102 mm off the ground. The
 * coping wraps their backs too. Plinths and top plates pick up the posts. */
function base(s: Shape, half: number, face: number, kind: 'works' | 'wash' | 'home' | 'rear'): void {
  for (const x of [-half, 0, half]) {
    s.box([x - .397, -.04, face - .48], [x + .397, .195, face + .287], STONE, { bevel: .026, skip: 'y' });
    s.box([x - .388, .194, face - .45], [x + .388, .258, face + .278], IRON);
    s.box([x - .37, .45, face - .44], [x + .37, .53, face + .267], RUST);
  }
  s.box([-.01 - half, -.033, face - .412], [half + .01, .18, face + .126], STONE, { bevel: .016, skip: 'y' });
  s.box([-half, .16, face + .08], [half, .207, face + .154], STEEL);
  if (kind === 'works' || kind === 'home') return;
  // Two municipal wash screens facing the drip trench. The south face is
  // kept for the existing street doors and the people at them.
  for (const k of [-1, 1]) {
    const c = half * k / 2, w = half / 2 - .31, wet = kind === 'wash' && k < 0;
    s.box([c - w, .19, face - .047], [c + w, 1.951, face + .032], wet ? GREEN : k < 0 ? WOOD : TIN);
    for (const h of [.31, 1.81]) s.box([c - w, h, face + .025], [c + w, h + .11, face + .104], wet ? ZINC : IRON);
    for (const u of [-.82, 0, .82]) {
      const x = c + u * w;
      s.box([x - .045, .401, face + .026], [x + .045, 1.82, face + .074], RUST);
      if (wet) s.tube([[x, 1.74, face + .055], [x, 1.74, face + .187], [x, .93, face + .187]], .051, STEEL, 6, true);
    }
    if (!wet) s.box([c - w + .176, .58, face + .075], [c - w + .68, .79, face + .091], k < 0 ? WHITE : BLUE);
  }
}

function lowHouse(s: Shape, center: V3, turn: number, half: number, face: number, height: number, kind: 'works' | 'wash' | 'home'): void {
  s.at(center, turn, () => {
    base(s, half, face, kind);
    s.at([0, 0, 0], 180, () => base(s, half, face, 'rear'));
    for (const k of [-1, 1]) {
      const x = k * half;
      s.box([x - .113, -.04, -face], [x + .113, .184, face], STONE, { skip: 'y' });
      // Old roof upstands, with a folded zinc top and a downpipe clipped
      // to a post, clear of the window cages.
      s.box([x - .1 * k - .168, height + .87, -face + .24], [x - .1 * k + .168, height + .934, face - .24], STEEL);
    }
    const u = kind === 'works' ? -half : half;
    s.tube([[u, height + .872, face - .32], [u, height + .872, face + .3], [u, height + .61, face + .36], [u, .32, face + .36], [u, .128, face + .21]], .073, kind === 'wash' ? BLUE : RUST, 7, true);
    for (let y = .56; y < height; y += 2.62) s.box([u - .108, y, face + .211], [u + .108, y + .09, face + .436], IRON);
    if (kind === 'works') { testBed(s); drying(s); }
    if (kind === 'wash') s.at([half, 0, 0], 90, () => wash(s));
  });
}

export function cooling(s: Shape, wet: Shape): void {
  rails(s, wet, HOUSE, TURN);
  lowHouse(s, HOUSE, TURN, 4.888, 4.4, 12, 'works');
  lowHouse(s, [-145.8, GROUND, 214.22], -7, 4.992, 3.59, 15, 'wash');
  lowHouse(s, [-149.479, GROUND, 226.707], 4, 4.093, 4.46, 12, 'home');
  stopBoard(s);
  workshops(s);
}
