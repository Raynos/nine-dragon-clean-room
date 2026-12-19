// How good is the mouth timing on real clips? Nobody has marked them by hand, so this listens for what can be
// heard without knowing the text (a hiss, shut lips, a pause) and asks whether the track has it at that moment.
//   node v2/tools/voice/check.mjs out-dir clips-dir name-part=lang ...
// Writes a picture of each clip into out-dir: spectrum, waveform, words and the shapes over time.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { LEAD, MOUTH, mouthAt, mouthPose } from '../../src/scene/mouth.ts';
import { mouthTrack } from './mouth.mjs';
import { decode, RATE, STEP } from './sound.mjs';
import { spoken } from './words.mjs';

const HISS = new Set(['S', 'SH', 'CH', 's', 'sh', 'ch', 'x', 'q', 'c']), LIPS = new Set(['P', 'B', 'p', 'b']);
const at = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];

/** what the ear can tell without the text, beside what the track says. All in seconds. */
export function landmarks(r) {
  const top = at([...r.loud], 0.95), clampT = (t) => Math.max(0, Math.min(r.loud.length - 1, Math.round(t / STEP)));
  // how much of each frame lies over 3.5 kHz: a hiss is nearly all there, a vowel hardly
  const high = r.spec.map((p) => { let hi = 0, all = 1e-9; for (let k = 3; k < 256; k++) { all += p[k]; if (k > 112) hi += p[k]; } return hi / all; });
  const mean = (a, b) => { let v = 0, n = 0; for (let t = clampT(a); t <= clampT(b); t++) { v += high[t]; n++; } return v / n; };
  const res = { hiss: [], lips: [], quiet: [0, 0], shut: [] };
  r.list.forEach((x, i) => {
    if (HISS.has(x.p) && x.b - x.a >= 0.05 && x.a > 0.1) {
      // the sharpest rise near the start: the moment the hiss really begins. No rise: no hiss there at all
      let best = -9, when = 0;
      for (let t = x.a - 0.12; t <= x.a + 0.12; t += STEP) { const v = mean(t, t + 0.03) - mean(t - 0.04, t - 0.01); if (v > best) { best = v; when = t; } }
      res.hiss.push(best > 0.2 || mean(x.a, x.b) > 0.5 ? when - x.a : null);
    }
    // the lips shut on p and b: the quietest moment near is inside them
    if (LIPS.has(x.p) && x.a > 0.1 && r.list[i - 1]?.p !== 'sil') {
      const c = (x.a + x.b) / 2; let low = Infinity, when = 0;
      for (let t = clampT(c - 0.12); t <= clampT(c + 0.12); t++) if (r.loud[t] < low) { low = r.loud[t]; when = t * STEP; }
      res.lips.push(Math.max(0, x.a - when, when - x.b));
    }
  });
  const pose = mouthPose();
  for (let t = 0, a = -1; t <= r.loud.length; t++) {
    const still = t < r.loud.length && r.loud[t] < top - 34;
    if (still && a < 0) a = t;
    if (!still && a >= 0) { if ((t - a) * STEP > 0.25) for (let u = a * STEP + 0.08; u < t * STEP - 0.12; u += STEP) { res.quiet[0]++; if (mouthAt(r.track, u, pose).jaw < 0.12) res.quiet[1]++; } a = -1; }
  }
  for (const k of r.shapes) if (k.shape === 'mbp') { let v = 0; for (let t = k.a - LEAD; t < k.b; t += 0.005) { mouthAt(r.track, t, pose); v = Math.max(v, pose.press - pose.jaw); } res.shut.push(v); }
  return res;
}

function picture(file, clip, title, r) {
  const W = 1500, L = 60, PX = (W - L - 20) / r.length, X = (t) => L + t * PX, top = 66, SP = 170, WV = 70, ROW = 22, rows = MOUTH;
  const x = decode(clip), spec = join('/private/tmp', `nd-spec-${process.pid}.png`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', clip, '-lavfi', `aresample=16000,showspectrumpic=s=${Math.round(r.length * PX)}x${SP}:legend=0:color=intensity:scale=log:drange=70:fscale=lin,format=gray,negate`, '-frames:v', '1', '-update', '1', spec]);
  const peak = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0.01), wy = top + SP + 10 + WV / 2;
  let wave = '';
  for (let i = 0; i < r.length * PX; i++) { let m = 0; const a = Math.floor((i / PX) * RATE); for (let j = a; j < a + RATE / PX; j++) m = Math.max(m, Math.abs(x[j] ?? 0)); wave += `M${(L + i).toFixed(0)} ${(wy - (m / peak) * (WV / 2)).toFixed(1)}V${(wy + (m / peak) * (WV / 2)).toFixed(1)}`; }
  const y0 = top + SP + WV + 24, H = y0 + rows.length * ROW + 34;
  const text = (s, X0, Y, o = '') => `<text x="${X0}" y="${Y}" ${o}>${String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
  let g = text(title, L, 24, 'font-size="17" font-weight="600" fill="#191919"');
  const firsts = []; for (const s of r.list) if (s.word >= 0) firsts[s.word] ??= s.a;
  firsts.forEach((t, i) => { if (r.words[i]) g += `<path d="M${X(t)} ${top - 4}V${y0 + rows.length * ROW}" stroke="#191919" stroke-opacity=".25"/>` + text(r.words[i].word, X(t) + 3, top - (i % 2 ? 22 : 6), 'fill="#191919" font-size="13"'); });
  g += `<path d="${wave}" stroke="#666"/>` + text('8 kHz', 10, top + 10, 'fill="#666"') + text('0', 10, top + SP, 'fill="#666"') + text('wave', 10, wy + 4, 'fill="#666"');
  rows.forEach((s, j) => {
    const y = y0 + j * ROW, w = [];
    const pose = mouthPose();
    for (let t = 0; t < r.length; t += 0.005) w.push(`${X(t).toFixed(1)} ${(y + ROW - 3 - mouthAt(r.track, t - LEAD, pose)[s] * (ROW - 5)).toFixed(1)}`);
    g += text(s, 10, y + ROW - 6, 'fill="#191919"') + `<path d="M${L} ${y + ROW - 3}H${W - 20}" stroke="#ddd"/><path d="M${L} ${y + ROW - 3}L${w.join('L')}L${X(r.length)} ${y + ROW - 3}Z" fill="#257de0"/>`;
  });
  for (let t = 0; t <= r.length; t += 0.5) g += text(`${t.toFixed(1)} s`, X(t), H - 12, 'fill="#666" font-size="12"');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Helvetica, PingFang SC, sans-serif" font-size="13"><rect width="100%" height="100%" fill="#fff"/><image x="${L}" y="${top}" width="${r.length * PX}" height="${SP}" href="data:image/png;base64,${readFileSync(spec).toString('base64')}"/>${g}</svg>`;
  execFileSync('rsvg-convert', ['--unlimited', '-o', file], { input: svg });
}

if (process.argv[1] === import.meta.filename) {
  const [out, dir, ...sets] = process.argv.slice(2), guessed = new Set(), sum = { hiss: [], lips: [], quiet: [0, 0], shut: [] };
  mkdirSync(out, { recursive: true });
  for (const l of readFileSync(join(dir, 'results.jsonl'), 'utf8').trim().split('\n').map((s) => JSON.parse(s))) {
    const lang = sets.map((s) => s.split('=')).find(([k]) => l.file.includes(k))?.[1];
    if (!lang) continue;
    const clip = join(dir, l.file), r = mouthTrack(clip, l.text, lang, guessed), m = landmarks(r);
    for (const k of ['hiss', 'lips', 'shut']) sum[k].push(...m[k]);
    sum.quiet = sum.quiet.map((v, i) => v + m.quiet[i]);
    picture(join(out, `${basename(l.file, '.wav')}.png`), clip, `${l.file}: ${spoken(l.text)}`, r);
    console.log(`${l.file}: fit ${r.score.toFixed(1)} at ${r.warp}, ${r.track.keys.length} keys in ${r.length.toFixed(1)} s, ${JSON.stringify(r.track).length} bytes; hiss ${m.hiss.map((v) => (v === null ? 'none' : Math.round(v * 1000))).join(' ')}; lips ${m.lips.map((v) => Math.round(v * 1000)).join(' ')}`);
  }
  const got = sum.hiss.filter((v) => v !== null).map(Math.abs), ms = (v) => Math.round(v * 1000);
  console.log(`\nhisses in the track: ${sum.hiss.length}; heard there: ${got.length}; start off by ${ms(at(got, 0.5))} ms (half), ${ms(at(got, 0.9))} ms (nine in ten)`);
  console.log(`p and b: ${sum.lips.length}; the quietest moment is inside the shut lips or this far off: ${ms(at(sum.lips, 0.5))} ms (half), ${ms(at(sum.lips, 0.9))} ms (nine in ten)`);
  console.log(`lips shut on p, b, m: ${sum.shut.filter((v) => v > 0.9).length} of ${sum.shut.length} reach nine tenths`);
  console.log(`quiet: the mouth is shut ${Math.round((100 * sum.quiet[1]) / Math.max(1, sum.quiet[0]))}% of it`);
  if (guessed.size) console.log(`words worked out from their spelling, look at them: ${[...guessed].join(' ')}`);
}
