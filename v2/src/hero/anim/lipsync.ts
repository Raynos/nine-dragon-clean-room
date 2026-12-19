// Mouth timing taken from the sound itself. Sixty times a second we measure
// how loud the voice is and where its energy sits, and turn that into the
// mouth channels of a FacePose: jaw, wide, round, pressed shut, teeth on lip.
// No text is needed, so it works for any language and for coughs and laughs.
// It is not phoneme-exact: it gets open, shut, wide and round at the right
// moments, which is most of what an eye checks.
import type { FacePose } from './face';
import { clamp } from '../rng';

export interface MouthTrack { fps: number; n: number; jaw: Uint8Array; wide: Uint8Array; round: Uint8Array; press: Uint8Array; fv: Uint8Array; loud: Uint8Array }

function fft(re: Float32Array, im: Float32Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const a = re[i]; re[i] = re[j]; re[j] = a; const b = im[i]; im[i] = im[j]; im[j] = b; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

/** Measure a mono voice line. */
export function analyseSpeech(pcm: Float32Array, rate: number, fps = 60): MouthTrack {
  const N = 1024, hop = rate / fps, n = Math.ceil(pcm.length / hop) + 1, bin = rate / N;
  const re = new Float32Array(N), im = new Float32Array(N), win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
  const dB = new Float32Array(n), f1 = new Float32Array(n), f2 = new Float32Array(n), voiced = new Float32Array(n), lowMid = new Float32Array(n), cen = new Float32Array(n);
  const band = (p: Float32Array, a: number, b: number) => { let e = 0, m = 0; for (let k = Math.max(1, Math.round(a / bin)); k <= Math.min(N / 2 - 1, Math.round(b / bin)); k++) { e += p[k]; m += p[k] * k * bin; } return [e, e > 0 ? m / e : (a + b) / 2]; };
  const pw = new Float32Array(N / 2);
  for (let f = 0; f < n; f++) {
    const c = Math.round(f * hop) - N / 2;
    for (let i = 0; i < N; i++) { const s = c + i; re[i] = s >= 0 && s < pcm.length ? pcm[s] * win[i] : 0; im[i] = 0; }
    fft(re, im);
    for (let k = 0; k < N / 2; k++) pw[k] = re[k] * re[k] + im[k] * im[k];
    const [eAll] = band(pw, 80, 9000), [eLow, cLow] = band(pw, 200, 1000), [eMid, cMid] = band(pw, 900, 2800), [eHigh, cHigh] = band(pw, 3500, 9000);
    dB[f] = 10 * Math.log10(eAll + 1e-12);
    f1[f] = cLow; f2[f] = cMid; cen[f] = cHigh;
    voiced[f] = clamp((10 * Math.log10((eLow + 1e-12) / (eHigh + 1e-12)) + 4) / 14, 0, 1);
    lowMid[f] = 10 * Math.log10((eLow + 1e-12) / (eMid + 1e-12));
  }
  const sorted = Array.from(dB).sort((a, b) => a - b), top = sorted[Math.floor(n * 0.97)] ?? 0;
  const loud = new Float32Array(n);
  for (let f = 0; f < n; f++) loud[f] = clamp((dB[f] - (top - 34)) / 28, 0, 1);
  const jaw = new Float32Array(n), wide = new Float32Array(n), round = new Float32Array(n), press = new Float32Array(n), fv = new Float32Array(n);
  for (let f = 0; f < n; f++) {
    const l = loud[f], v = voiced[f], open = clamp((f1[f] - 400) / 300, 0, 1), fr = (1 - v) * l;
    const w = clamp((f2[f] - 1700) / 450, 0, 1), r = Math.max(clamp((1500 - f2[f]) / 350, 0, 1), clamp((lowMid[f] - 14) / 12, 0, 1));
    jaw[f] = Math.pow(l, 0.7) * (0.22 + 0.78 * open) * v + 0.1 * fr;
    wide[f] = v * l * w * 0.85 + 0.45 * fr * clamp((cen[f] - 4800) / 1500, 0, 1);
    round[f] = v * l * r * (1 - w) * 0.9;
    fv[f] = 0.7 * fr * clamp((5200 - cen[f]) / 1500, 0, 1);
  }
  // a short hush between two voiced stretches is a stop: the lips meet
  const quiet = (f: number) => loud[f] < 0.1;
  for (let f = 1; f < n - 1; f++) {
    if (!quiet(f) || quiet(f - 1)) continue;
    let e = f; while (e < n && quiet(e)) e++;
    if (e < n && e - f <= fps * 0.16 && e - f >= 2) for (let k = f; k < e; k++) press[k] = 1;
    f = e;
  }
  // ease, then lead the sound a little: the mouth is shaped before the voice comes
  const smooth = (a: Float32Array, k: number) => { for (let f = 1; f < n; f++) a[f] = a[f - 1] + (a[f] - a[f - 1]) * k; for (let f = n - 2; f >= 0; f--) a[f] = a[f + 1] + (a[f] - a[f + 1]) * k; };
  smooth(jaw, 0.55); smooth(wide, 0.45); smooth(round, 0.45); smooth(press, 0.7); smooth(fv, 0.6); smooth(loud, 0.4);
  const lead = Math.round(fps * 0.04);
  const pack = (a: Float32Array, gain = 1) => { const o = new Uint8Array(n); for (let f = 0; f < n; f++) o[f] = Math.round(clamp(a[Math.min(n - 1, f + lead)] * gain, 0, 1) * 255); return o; };
  return { fps, n, jaw: pack(jaw, 1.25), wide: pack(wide, 1.2), round: pack(round, 1.2), press: pack(press), fv: pack(fv), loud: pack(loud) };
}

/** Read the track at time t (seconds) into a pose's mouth channels. Returns how loud the voice is there, 0..1. */
export function sampleMouth(tr: MouthTrack, t: number, out: FacePose): number {
  const x = t * tr.fps;
  if (x < 0 || x >= tr.n - 1) { out.jaw = out.wide = out.round = out.press = out.fv = 0; return 0; }
  const i = Math.floor(x), u = x - i, at = (a: Uint8Array) => (a[i] + (a[i + 1] - a[i]) * u) / 255;
  out.jaw = at(tr.jaw); out.wide = at(tr.wide); out.round = at(tr.round); out.press = at(tr.press); out.fv = at(tr.fv);
  return at(tr.loud);
}

/** Decode a PCM or float WAV file to mono samples. */
export function decodeWav(buf: ArrayBuffer): { pcm: Float32Array; rate: number } {
  const d = new DataView(buf);
  let p = 12, fmt = 1, ch = 1, rate = 44100, bits = 16;
  while (p + 8 <= d.byteLength) {
    const id = String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3)), size = d.getUint32(p + 4, true);
    if (id === 'fmt ') { fmt = d.getUint16(p + 8, true); ch = d.getUint16(p + 10, true); rate = d.getUint32(p + 12, true); bits = d.getUint16(p + 22, true); }
    if (id === 'data') {
      const bytes = bits / 8, n = Math.floor(Math.min(size, d.byteLength - p - 8) / (bytes * ch)), pcm = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let c = 0; c < ch; c++) { const o = p + 8 + (i * ch + c) * bytes; s += fmt === 3 ? d.getFloat32(o, true) : bits === 16 ? d.getInt16(o, true) / 32768 : bits === 24 ? ((d.getInt8(o + 2) << 16) | d.getUint16(o, true)) / 8388608 : (d.getUint8(o) - 128) / 128; }
        pcm[i] = s / ch;
      }
      return { pcm, rate };
    }
    p += 8 + size + (size & 1);
  }
  return { pcm: new Float32Array(0), rate };
}
