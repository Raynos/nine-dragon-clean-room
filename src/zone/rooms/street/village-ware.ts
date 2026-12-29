// The small sample outside the shop is the same scale as the tool in
// the worker's hands. It can hang on a jamb only sixty-five cm wide.
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, CHINA, DARK, STEEL, WOOD, can, p, painted, plain } from '../../../look/things/make';

export type Trade = 'balance' | 'seam' | 'kite' | 'weights' | 'loom' | 'rush' | 'brace' | 'filigree' | 'slats' | 'basket' | 'bell';
export const hemp = p('wood-planks', [1.83, 1.43, .95], { grime: .33 });
export const tea = painted([.12, .275, .214], { grime: .33, wet: .45 });
const copper = plain([.47, .189, .072], { metal: .8, wet: .62 });
const chalk = plain([.88, .756, .485]);
const wax = painted([.54, .073, .032], { wet: .24 });

// In the plane of a wall, like a nail through a coil of wire.
function coil(s: Shape, radius: number, y: number, z: number, thick: number, paint: Paint, n: number) {
  const line: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = 2 * Math.PI * i / n;
    line.push([Math.sin(a) * radius, y + Math.cos(a) * radius, z]);
  }
  s.tube(line, thick, paint, 5);
}

export function sample(s: Shape, close: Shape, trade: Trade, seed: number, trim: Paint, phone: boolean) {
  const bend = seed % 2 ? -1 : 1, ring = phone ? 7 : 10;
  const peg = (x: number, y: number, depth = .139) => s.tube([[x, y, -.012], [x, y, depth]], .021, STEEL, 5, true);
  if (trade === 'balance') {
    // A weight left in one pan brings one end of the beam down.
    peg(0, .64);
    const end = (d: number): V3 => [d * .176, .563 - d * bend * .055, .103];
    s.tube([end(-1), end(1)], .022, BRASS, 5, true);
    s.tube([[0, .644, .117], [0, .562, .103]], .012, copper, 5);
    for (const d of [-1, 1]) {
      const [x, y, z] = end(d), low = y - .265;
      s.tube([[x - .076, low, z], end(d), [x + .076, low, z]], .006, DARK, 4);
      can(s, [x, low - .017, z], .081, .024, BRASS, ring);
      if (d === bend) can(s, [x, low + .007, z], .036, .061, STEEL, 6);
    }
  } else if (trade === 'seam') {
    // Sheets of tissue are folded round a single square of beaten gold.
    s.box([-.245, .043, -.01], [.245, .659, .052], trim);
    s.box([-.201, .11, .052], [.201, .591, .074], chalk);
    s.box([-.165, .154, .074], [.166, .475, .083], BRASS);
    s.box([-.089, .571, .072], [.089, .643, .096], copper);
    close.box([bend * .107 - .029, .189, .083], [bend * .107 + .029, .254, .088], wax);
  } else if (trade === 'kite') {
    // A split bamboo frame and the bobbin with enough string to tie it.
    peg(0, .65);
    s.tube([[0, .65, .089], [.235, .479, .089], [0, .081, .089], [-.235, .479, .089], [0, .65, .089]], .016, hemp, 4);
    s.tube([[-.236, .479, .089], [.236, .479, .089]], .014, hemp, 5);
    s.tube([[0, .655, .102], [0, .033, .101]], .012, hemp, 5);
    s.box([-.053, .335, .071], [.053, .476, .136], seed % 2 ? wax : tea);
    close.tube([[0, .046, .087], [.04 * bend, -.007, .113], [.026 * bend, -.048, .123]], .009, chalk, 4);
  } else if (trade === 'weights') {
    // Sleeves cut at different lengths, one new, one with the patina on.
    for (const d of [-1, 1]) {
      const x = .103 * d;
      peg(x, .613);
      const y = d === bend ? .041 : .219;
      can(s, [x, y, .089], .048, .558 - y, d < 0 ? BRASS : copper, ring);
      for (const level of [y, .527]) can(s, [x, level, .089], .067, .038, trim, 6);
      s.tube([[x, .55, .09], [x, .615, .09]], .014, STEEL, 4);
    }
  } else if (trade === 'loom' || trade === 'slats') {
    s.box([-.249, .561, -.013], [.249, .646, .124], WOOD);
    const n = trade === 'loom' ? 3 : 7;
    for (let i = 0; i < n; i++) {
      const w = .463 / n, x = -.232 + i * w;
      const bottom = .045 + (i + seed) % 4 * .052;
      s.box([x, bottom, .058], [x + w * .79, .566, .095], trade === 'slats' ? (i % 2 ? WOOD : hemp) : [trim, tea, chalk][i]);
      close.box([x, bottom, .095], [x + w * .8, bottom + .033, .101], i % 2 ? wax : BRASS);
    }
  } else if (trade === 'brace') {
    peg(.053, .562);
    s.tube([[.055, .04, .084], [.055, .52, .084], [.039, .585, .084], [-.054, .607, .084],
      [-.122, .582, .084], [-.14, .505, .084]], .033, hemp, 6, true);
    can(s, [.055, .01, .084], .039, .079, BRASS, 6);
    can(s, [.055, .305, .084], .039, .085, trim, 6);
  } else if (trade === 'bell') {
    for (const d of [-1, 1]) {
      const x = d * .115, y = d === bend ? .162 : .303;
      peg(x, .634);
      s.tube([[x, .639, .103], [x, y - .047, .103]], .009, DARK, 4);
      can(s, [x, y, .103], .097, .037, BRASS, ring);
      can(s, [x, y + .037, .103], .076, .124, d === bend ? copper : tea, ring);
      can(s, [x, y - .047, .103], .027, .032, STEEL, 6);
    }
  } else if (trade === 'basket') {
    s.box([-.255, .059, -.007], [.255, .101, .198], WOOD);
    can(s, [0, .101, .098], .098, .26, CHINA, ring);
    can(s, [0, .361, .098], .094, .035, trim, ring);
    can(s, [0, .394, .098], .037, .04, BRASS, 6);
    for (const d of [-1, 1]) can(s, [d * .182, .101, .127], .052, .085, d === bend ? CHINA : tea, ring);
  } else {
    peg(0, .519);
    const wire = trade === 'filigree';
    coil(s, .178, .341, .071, wire ? .013 : .04, wire ? copper : hemp, ring);
    if (wire) coil(s, .117, .341, .102, .014, BRASS, ring);
    s.box([-.035, .462, .04], [.035, .566, .123], trim);
    close.tube([[.173 * bend, .364, .08], [.187 * bend, .19, .074], [.16 * bend, .046, .106]], .01, wire ? copper : hemp, 4);
  }
}
