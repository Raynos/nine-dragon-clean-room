// How loud a take is, as an ear hears it (ITU-R BS.1770: weighted for the head and the low end, and the pauses don't count), and what brings it to the
// common mark. The takes lie between -27 and -17 LUFS, each speaker's middle between -24.4 and -19.1: so nobody mumbles beside one who shouts.
// Measured once, when a take is decoded: about 2 ms for one of 4 s.

/** LUFS: a little over the middle of all takes (-21.2) */
export const MARK = -20;
/** dB: no take is moved further, whatever the measure says; and how high its highest point may come */
export const MOST = 6; const TOP = 0.9;
/** s: so long a piece is looked at, and how far the next one is from it */
const PIECE = 0.4, NEXT = 0.1;

type Biquad = readonly [b0: number, b1: number, b2: number, a1: number, a2: number];
const shelf = (rate: number): Biquad => {
  const k = Math.tan(Math.PI * 1681.974450955533 / rate), q = 0.7071752369554196, h = 10 ** (3.999843853973347 / 20), b = h ** 0.4996667741545416, a0 = 1 + k / q + k * k;
  return [(h + b * k / q + k * k) / a0, 2 * (k * k - h) / a0, (h - b * k / q + k * k) / a0, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0];
};
const low = (rate: number): Biquad => {
  const k = Math.tan(Math.PI * 38.13547087602444 / rate), q = 0.5003270373238773, a0 = 1 + k / q + k * k;
  return [1, -2, 1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0];
};
const lufs = (energy: number): number => -0.691 + 10 * Math.log10(energy);

/** LUFS of one channel; null when nothing in it is loud enough to be heard */
export function loudness(x: Float32Array, rate: number): number | null {
  const [a, b, c, d, e] = shelf(rate), [, g, h, i, j] = low(rate), step = Math.max(1, Math.round(rate * NEXT)), sums: number[] = []; let s0 = 0, s1 = 0, t0 = 0, t1 = 0, sum = 0;
  for (let n = 0; n < x.length; n++) {
    const v = x[n]!, y = a * v + s0; s0 = b * v - d * y + s1; s1 = c * v - e * y;
    const z = y + t0; t0 = g * y - i * z + t1; t1 = h * y - j * z; sum += z * z;
    if ((n + 1) % step === 0) { sums.push(sum); sum = 0; }
  }
  if (x.length % step) sums.push(sum);
  const many = Math.round(PIECE / NEXT), pieces: number[] = [];
  for (let n = 0; n + many <= Math.max(many, sums.length); n++) pieces.push(sums.slice(n, n + many).reduce((p, q) => p + q, 0) / (step * many));
  const mean = (l: number[]): number => l.reduce((p, q) => p + q, 0) / l.length, heard = pieces.filter((p) => lufs(p) > -70); if (!heard.length) return null;
  const least = lufs(mean(heard)) - 10; return lufs(mean(heard.filter((p) => lufs(p) > least)));
}

/** what a take is multiplied by */
export function evens(x: Float32Array, rate: number): number {
  const is = loudness(x, rate); if (is === null) return 1;
  let top = 0; for (const v of x) top = Math.max(top, Math.abs(v));
  return Math.min(10 ** (Math.max(-MOST, Math.min(MOST, MARK - is)) / 20), TOP / top);
}
