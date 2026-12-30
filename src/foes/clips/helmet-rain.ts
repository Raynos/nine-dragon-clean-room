// Tangent slopes of rain caught on the helmet. Store in the spare
// blue and alpha channels of its half of the zinc and helmet map.
// Opposite slopes cancel in the lower mips, leaving only a wet sheen.
import { rng } from '../../look/rng';

export function helmetRain(form: Uint8ClampedArray): void {
  const w = 512, h = 128, rand = rng(2779);
  for (let i = w * h * 4; i < form.length; i += 4) form[i + 2] = form[i + 3] = 128;
  // Most beads on the crown are a few mm across. A few have slipped,
  // picking up the smaller beads below and leaving a tapering trail.
  for (let i = 0; i < 2410; i++) {
    const gutter = i < 186, running = i > 2380;
    const x = rand() * w, y = gutter ? rand.range(11, 23) : running ? rand.range(29, 70) : 30 + 86 * rand() ** 1.4;
    const r = running ? rand.range(1.52, 2) : .46 + 1.25 * rand() ** 4;
    // A texel on the curved shoulder of the dome covers less distance
    // along the parallel than it does near the brow.
    const a = r * (1 + Math.max(0, (y - 68) * .016));
    const b = r * (running ? 1.55 : 1 + .27 * rand());
    const run = running ? rand.range(5, 18) : 0;
    for (let j = Math.ceil(y - b); j <= y + b + run; j++) {
      const t = Math.max(0, j - y - b * .52), trail = t / (run + b);
      const mid = x + trail * (1.25 + Math.sin(t * .42) * .45);
      const half = t && running ? a * (.67 - .56 * trail) : a;
      for (let k = Math.ceil(mid - half); k <= mid + half; k++) {
        // The old masking tape takes the water up instead.
        if (Math.abs(k - 259) <= 20 && Math.abs(j - 43) <= 12) continue;
        const u = (k - mid) / half, v = (j - y - (running ? t : 0)) / b;
        const rr = u * u + v * v;
        if (rr >= 1) continue;
        const m = 4 * ((h + j) * w + (k & 511));
        const curve = (108 + 24 * rr) * (1 - .51 * trail);
        form[m + 2] = 128 + u * curve;
        form[m + 3] = 128 + v * curve;
      }
    }
  }
}
