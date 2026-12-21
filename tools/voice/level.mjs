// Brings every recording to one loudness, and says how it went. A quiet take is lifted; the hiss that would come up with
// it is held down between the words; a stray peak is limited so that it does not keep the rest quiet.
import { execFileSync } from 'node:child_process';

/** AAC, one channel: plays on every iPhone, and starts on its first sample (MP3 comes 13 ms late) */
const KBPS = 48;
/** LUFS, and never over this (dB) */
export const LOUD = -19, PEAK = -1.5;
/** noise under this (dB, after lifting) is not heard under the city's own sound */
const HISS = -56;

const run = (cmd, a) => execFileSync(cmd, a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
export function measure(file) {
  const r = run('bash', ['-c', 'ffmpeg -hide_banner -nostats -i "$1" -af ebur128=peak=true -f null - 2>&1', '-', file]), all = r.slice(r.lastIndexOf('Summary:'));
  const b = execFileSync('ffmpeg', ['-v', 'quiet', '-i', file, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), e = [];
  for (let i = 0; i + 320 <= x.length; i += 320) { let s = 0; for (let j = i; j < i + 320; j++) s += x[j] * x[j]; e.push(10 * Math.log10(s / 320 + 1e-12)); }
  e.sort((p, q) => p - q);
  return { loud: +/I:\s+(-?[\d.]+) LUFS/.exec(all)[1], peak: +/Peak:\s+(-?[\d.]+) dBFS/.exec(all)[1], floor: e[Math.floor(e.length * 0.05)] };
}

export function makeClip(src, out) {
  const { loud, peak, floor } = measure(src), gain = LOUD - loud, hiss = floor + gain, chain = ['aformat=channel_layouts=mono', `volume=${gain.toFixed(2)}dB`];
  // 2 to 1 under a little over the hiss, 12 dB at the most: a breath stays a breath
  if (hiss > HISS) chain.push(`agate=threshold=${(10 ** ((hiss + 9) / 20)).toFixed(5)}:ratio=2:range=0.25:attack=8:release=180:knee=4:detection=rms`);
  if (peak + gain > PEAK) chain.push(`alimiter=limit=${(10 ** (PEAK / 20)).toFixed(3)}:attack=3:release=60:level=disabled`);
  run('ffmpeg', ['-hide_banner', '-nostats', '-y', '-i', src, '-ac', '1', '-af', chain.join(','), '-c:a', 'aac_at', '-b:a', `${KBPS}k`, '-map_metadata', '-1', '-movflags', '+faststart', out]);
  return { gain, hiss, gated: hiss > HISS, limited: peak + gain > PEAK };
}
