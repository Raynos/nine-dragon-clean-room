// Sound in, numbers out: decoding (ffmpeg) and the features the mouth timer listens to, 100 a second.
import { execFileSync } from 'node:child_process';

export const RATE = 16000, HOP = 160, STEP = HOP / RATE;
const WIN = 400, FFT = 512, MEL = 26, CEP = 13;
export const DIM = CEP * 3;

export function decode(file, raw) {
  const from = raw ? ['-f', 'f32le', '-ar', String(raw), '-ac', '1'] : [];
  const b = execFileSync('ffmpeg', ['-v', 'error', ...from, '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
}

const HAM = Float64Array.from({ length: WIN }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (WIN - 1)));
const COS = Array.from({ length: CEP }, (_, k) => Float64Array.from({ length: MEL }, (_, m) => Math.cos((Math.PI * k * (m + 0.5)) / MEL)));
const mel = (f) => 2595 * Math.log10(1 + f / 700), hz = (m) => 700 * (10 ** (m / 2595) - 1);
const banks = new Map();
/** `warp` stretches the frequency axis: one voice stands in for a longer or shorter throat */
function bank(warp) {
  if (banks.has(warp)) return banks.get(warp);
  const lo = mel(80), hi = mel(7400), at = Array.from({ length: MEL + 2 }, (_, i) => Math.min((hz(lo + ((hi - lo) * i) / (MEL + 1)) * warp * FFT) / RATE, FFT / 2 - 1));
  const b = Array.from({ length: MEL }, (_, m) => { const w = []; for (let k = Math.ceil(at[m]); k <= at[m + 2]; k++) w.push([k, k < at[m + 1] ? (k - at[m]) / (at[m + 1] - at[m] || 1) : (at[m + 2] - k) / (at[m + 2] - at[m + 1] || 1)]); return w; });
  banks.set(warp, b);
  return b;
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
/** the power spectrum of every frame (FFT/2 bins) */
export function spectra(x) {
  const n = Math.max(1, Math.floor(x.length / HOP)), out = [];
  for (let f = 0; f < n; f++) {
    // each frame is centred on its time
    const re = new Float64Array(FFT), im = new Float64Array(FFT), s = f * HOP + HOP / 2 - WIN / 2;
    for (let i = 0; i < WIN; i++) { const a = x[s + i] ?? 0, b = x[s + i - 1] ?? 0; re[i] = (a - 0.97 * b) * HAM[i]; }
    fft(re, im);
    const p = new Float32Array(FFT / 2);
    for (let k = 0; k < FFT / 2; k++) p[k] = re[k] * re[k] + im[k] * im[k];
    out.push(p);
  }
  return out;
}
/** loudness per frame, dB */
export function loudness(x) {
  return Float32Array.from({ length: Math.max(1, Math.floor(x.length / HOP)) }, (_, f) => { let e = 1e-9; const s = f * HOP + HOP / 2 - WIN / 2; for (let i = 0; i < WIN; i++) e += (x[s + i] ?? 0) ** 2; return 10 * Math.log10(e / WIN); });
}
/** the peaks of the voice joined up: a high voice has its harmonics so far apart that the gaps would read as sounds */
function envelope(p) {
  const out = new Float32Array(p.length), W = 6;
  for (let k = 0; k < p.length; k++) { let m = 0; for (let j = Math.max(0, k - W); j <= Math.min(p.length - 1, k + W); j++) if (p[j] > m) m = p[j]; out[k] = m; }
  return out;
}
/** features of a whole clip, one Float32Array(DIM) a frame, evened out over the voiced part of the clip */
export function features(spec, warp = 1) {
  const bk = bank(warp), T = spec.length, c = [];
  for (const raw of spec) {
    const p = envelope(raw);
    const l = bk.map((w) => { let e = 1e-10; for (const [k, g] of w) e += p[k] * g; return Math.log(e); });
    c.push(COS.map((r, k) => { let v = 0; for (let m = 0; m < MEL; m++) v += l[m] * r[m]; return k ? v : v / MEL; }));
  }
  const loud = c.map((r) => r[0]), top = [...loud].sort((a, b) => a - b)[Math.floor(T * 0.95)];
  const on = c.filter((r) => r[0] > top - 6), mean = new Float64Array(CEP), sd = new Float64Array(CEP);
  for (const r of on) for (let k = 0; k < CEP; k++) mean[k] += r[k] / on.length;
  for (const r of on) for (let k = 0; k < CEP; k++) sd[k] += (r[k] - mean[k]) ** 2 / on.length;
  const z = c.map((r) => r.map((v, k) => (k ? (v - mean[k]) / Math.sqrt(sd[k] + 1e-3) : (Math.max(v, top - 12) - top) / 2)));
  const d = (a, t, k) => { const g = (i) => a[Math.min(T - 1, Math.max(0, i))][k]; return (g(t + 1) - g(t - 1) + 2 * (g(t + 2) - g(t - 2))) / 4; };
  const d1 = z.map((_, t) => z[t].map((_, k) => d(z, t, k)));
  return z.map((r, t) => Float32Array.from([...r, ...d1[t], ...r.map((_, k) => d(d1, t, k))]));
}
