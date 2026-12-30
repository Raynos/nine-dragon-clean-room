// Bougainvillea tied along the beams. Group the little cream flowers at
// the ends of the new wood. Each one is surrounded by three papery bracts.
// Local x follows the rail, +z faces into the square.
import { Rng } from '../../core/rng';
import type { Green, RGB } from '../../look/green/green';
import sheet from '../../look/green/leaves.json';
import type { V3 } from '../../look/parts/shape';

const BARK: RGB = [.126, .071, .033];
const [U, V] = sheet.plain;
const TAU = Math.PI * 2;

function cluster(g: Green, r: Rng, tip: V3, beat: number, close: boolean, tilt: number): void {
  const hue = r.range(.65, 1.17), spin = r.range(0, TAU);
  const size = r.range(.048, .086) * (close ? 1 : 1.18);
  for (let j = 0; j < 3; j++) {
    const angle = spin + TAU * j / 3;
    g.leaf({
      at: tip, yaw: angle, rise: r.range(.34, .89) - tilt * Math.sin(angle),
      droop: -.29, roll: tilt * Math.cos(angle) + r.range(-.2, .2), fold: r.range(.17, .44),
      tint: [hue, .57 * hue, .91 * hue], open: .82, beat, sway: .62,
      near: close ? 1 : 0, long: size * r.range(.83, 1.19), wide: 1.23,
      kind: r.chance(.18) ? 'pale' : 'bract',
    });
  }
  if (!close) return;
  const n: V3 = [0, Math.cos(tilt), Math.sin(tilt)];
  const centre = (x: number, z: number, up: number, tint: RGB) => g.point([
    tip[0] + x, tip[1] + n[1] * up - z * n[2], tip[2] + n[2] * up + z * n[1],
  ], n, U!, V!, tint, .9, .3, beat);
  const middle = centre(0, 0, .018, [.93, .43, .07]);
  let last = 0;
  for (let k = 0; k <= 8; k++) {
    const a = k * TAU / 8, d = k % 2 ? .006 : .011;
    const next = centre(d * Math.sin(a), d * Math.cos(a), .022, [1.33, 1.24, .84]);
    if (k) g.tri(middle, last, next);
    last = next;
  }
}

export function garden(g: Green, seed: number, close: boolean): void {
  const r = new Rng(5791 * seed);
  const count = 11;
  for (let i = 0; i < count; i++) {
    const root = (i - 5) * .302 + r.range(-.13, .13);
    const beat = r.next(), a = beat * TAU, bend = r.range(-.44, .44);
    const crown = r.range(.11, .42), reach = r.range(.26, .55);
    const length = i % 3 === seed % 3 ? r.range(2.05, 2.94) : r.range(.46, 1.97);
    const stem = (t: number): V3 => [
      root + bend * t + .074 * Math.sin(9.82 * t + a),
      crown * Math.sin(Math.min(1, t / .33) * Math.PI * .76) - Math.max(0, t - .28) * length / .72,
      -.18 + reach * Math.sin(Math.min(t / .51, 1) * Math.PI * .56) + .047 * Math.cos(11 * t + a),
    ];
    g.stem(Array.from({ length: 10 }, (_, j) => stem(j / 9)), .0083, BARK, { sides: 3, sway: .55, beat });
    const buds = r.range(.23, .86);
    // Alternate shoots in the sun. A bare section below the crown leads
    // to the longest strands. Older leaves lose the sheen of new growth.
    const nodes = 9 + Math.round(length * 2.4);
    for (let j = 0; j < nodes; j++) {
      const t = ((j + r.range(.22, .92)) / nodes) ** 1.44;
      const [x, y, z] = stem(t), sign = j % 2 ? -1 : 1;
      const s = r.range(.09, .231) * sign, up = r.range(.03, .16) - t * .264;
      const nose = r.range(.075, .29), turn = Math.atan2(nose, s);
      const branch = (k: number): V3 => [x + k * s, y + k * (up + (close ? (1 - k) * .27 : 0)), z + k * nose];
      const tip = branch(1);
      g.stem(close ? [[x, y, z], branch(.51), tip] : [[x, y, z], tip], .0043, BARK, { sides: 3, sway: .27, beat });
      const leaves = r.int(4, 7);
      for (let k = 0; k < leaves; k++) {
        const v = (k + .69) / leaves;
        const young = r.chance(.09), sheen = r.range(.58, 1.03) * (.43 + .57 * v);
        g.leaf({
          at: branch(v), yaw: turn + (k % 2 ? 1 : -1) * r.range(.56, 1.77),
          rise: r.range(.21, .95) - t * .58, droop: r.range(.59, 1.31), fold: r.range(.11, .44),
          roll: r.range(-.8, .95), long: r.range(.083, .152) * (young ? .72 : 1), wide: r.range(.93, 1.32),
          kind: young ? 'young' : r.chance(.2) ? 'old' : r.chance(.57) ? 'rubber' : 'small',
          near: v < .34 || (!close && j % 4) ? 0 : 1,
          tint: [.45 * sheen, .69 * sheen, .51 * sheen], open: .31 + v * .63,
          sway: .51 + t * .21, beat,
        });
      }
      if (r.chance(buds * (1.19 - t * .58))) {
        const tilt = r.range(.14, 1.12);
        cluster(g, r, tip, beat, close, tilt);
        if (r.chance(.59)) cluster(g, r, branch(.73), beat, close, tilt);
      }
    }
  }
}
