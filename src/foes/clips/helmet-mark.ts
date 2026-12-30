// On his first week Ho has written his surname, 何, on a piece of masking
// tape. The strokes are in texels of the helmet's 512 × 128 strip, y up.
const strokes = [
  [-3.9, 6.5, -8.4, .35], [-5.8, 3.2, -6.4, -6.7],
  [-2, 5.3, 8.1, 5.8], [-2.3, 2, -2.2, -3.2],
  [-2.3, 1.8, 2.2, 2], [2.2, 2, 1.8, -2.5], [-2.2, -2.4, 1.8, -2.2],
  [6, 5.5, 5.5, -6.5], [5.5, -6.5, 3.4, -5.3],
];

/** Burn into the existing pair of maps once. Paper scatters the high
 * narrow shine of the plastic, and two lifted edges catch the light. */
export function helmetMark(paint: Uint8ClampedArray, form: Uint8ClampedArray): void {
  for (let j = -12; j <= 12; j++) for (let i = -21; i <= 21; i++) {
    const x = i + j * .037, y = j - i * .049;
    const fibre = Math.sin(i * 41 + j * 53), fold = Math.max(0, x + y - 24);
    const across = 18 - Math.abs(x) + .61 * fibre - fold, up = 10 - Math.abs(y) + .17 * fibre - fold;
    const edge = Math.min(across, up), at = 4 * ((128 + 43 + j) * 512 + 259 + i);
    if (edge < 0) {
      if (edge > -1.2) { paint[at] *= .75; paint[at + 1] *= .71; }
      continue;
    }
    let distance = Infinity;
    for (const [a, b, c, d] of strokes) {
      const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
      distance = Math.min(distance, Math.hypot(x - a - u * t, y - b - v * t));
    }
    const paper = Math.min(1, Math.max(0, distance - .36 + fibre * .09)) * (.94 + .036 * fibre - .06 * fold);
    paint[at] = 3 + 172 * paper; paint[at + 1] = 5 + 156 * paper; paint[at + 2] = 9 + 99 * paper;
    paint[at + 3] = 126 + 51 * paper;
    form[at] = 128 + fibre * 5 + Math.sign(x) * Math.max(0, 1 - across) * 42;
    form[at + 1] = 128 - fibre * 4 + Math.sign(y) * Math.max(0, 1 - up) * 36;
  }
}
