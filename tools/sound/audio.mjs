// What the sound tools share: reading a file with ffmpeg, measuring it, and writing it small.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const RATE = 48000;

/** every sample, one channel, -1 to 1 */
export function samples(file) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
}

const db = (x) => 20 * Math.log10(Math.max(x, 1e-9));

/**
 * secs; loud: LUFS (null when it is too short to say); peak: true peak, dB; clipped: samples at the very top, three or
 * more in a row; head, tail: seconds of silence at each end; gap: the longest silence inside; voiced: level of the loud half, dB
 */
export function measure(file) {
  const x = samples(file), step = RATE / 100, frames = [];
  let run = 0, clipped = 0;
  for (let i = 0; i < x.length; i++) {
    run = Math.abs(x[i]) > 0.999 ? run + 1 : 0;
    if (run === 3) clipped += 3; else if (run > 3) clipped++;
  }
  for (let i = 0; i + step <= x.length; i += step) { let sum = 0; for (let j = 0; j < step; j++) sum += x[i + j] ** 2; frames.push(Math.sqrt(sum / step)); }
  const top = Math.max(...frames), quiet = frames.map((f) => f < top * 0.01), first = quiet.indexOf(false), last = quiet.lastIndexOf(false);
  let gap = 0, now = 0;
  for (let i = first; i <= last; i++) { now = quiet[i] ? now + 1 : 0; gap = Math.max(gap, now); }
  const loudest = [...frames].sort((a, b) => b - a).slice(0, Math.ceil(frames.length / 2)), voiced = Math.sqrt(loudest.reduce((s, f) => s + f * f, 0) / loudest.length);
  const said = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const last_ = (re) => { const all = [...said.matchAll(re)]; return all.length ? Number(all.at(-1)[1]) : null; };
  const loud = last_(/I:\s+(-?[\d.]+) LUFS/g);
  return { secs: x.length / RATE, loud: loud === null || loud <= -69 ? null : loud, peak: last_(/Peak:\s+(-?[\d.]+) dBFS/g) ?? db(Math.max(...frames)),
    clipped, head: Math.max(0, first) / 100, tail: (frames.length - 1 - last) / 100, gap: gap / 100, voiced: db(voiced) };
}

/** Writes a small AAC file, with nothing in it that says where it was made. `filters`: an ffmpeg chain */
export function write(from, to, filters, { kbps = 64, channels = 1 } = {}) {
  mkdirSync(dirname(to), { recursive: true });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', from, '-af', filters, '-ac', String(channels), '-ar', String(RATE), '-c:a', 'aac', '-b:a', `${kbps}k`,
    '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-movflags', '+faststart', to]);
}
