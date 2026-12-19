// Teaches the mouth timer: macOS's own voices speak known sentences and say where each word starts, and the
// speech model (hmm.mjs) learns the sounds from that. Nothing is downloaded. The models are kept out of the
// repo, in ~/.cache/nine-dragon-mouth.   node v2/tools/voice/train.mjs [--check]
// --check: first keeps two voices and every seventh sentence aside and says how near the word starts come.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { align, ANY, Fitter, graph, Model, QUIET } from './hmm.mjs';
import { decode, features, spectra, STEP } from './sound.mjs';
import { CACHE, tool, wordsOf } from './words.mjs';

const HERE = import.meta.dirname;
const V = 'com.apple.voice.', F = 'com.apple.speech.synthesis.voice.';
const SETS = {
  en: { text: 'sentences.txt', lang: 'en', voices: [`${V}compact.en-US.Samantha`, `${V}super-compact.en-GB.Daniel`, `${V}super-compact.en-AU.Karen`, `${V}super-compact.en-IE.Moira`, `${V}super-compact.en-IN.Rishi`, `${V}super-compact.en-ZA.Tessa`, `${F}Fred`, `${F}Ralph`, `${F}Kathy`, `${F}Junior`, `${F}Albert`], aside: ['Karen', 'Ralph'],
    ways: [[0.5, 1], [0.44, 0.85], [0.55, 1.2], [0.5, 1.5], [0.58, 1.75]] },
  zh: { text: 'sentences.zh.txt', lang: 'cmn', voices: [`${V}super-compact.zh-CN.Tingting`, `${V}super-compact.zh-TW.Meijia`], aside: ['Meijia'], ways: [[0.5, 1], [0.44, 0.8], [0.55, 1.25], [0.48, 1.6]] },
};
/** one voice stands in for other throats, a child's and a big man's */
const WARPS = [1, 0.88, 1.14, 1, 1.12];
let seed = 7;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

function corpus(name) {
  const set = SETS[name], dir = join(CACHE, `speech-${name}`), list = join(dir, 'list.jsonl');
  const lines = readFileSync(join(HERE, set.text), 'utf8').trim().split('\n');
  if (!existsSync(list)) {
    mkdirSync(dir, { recursive: true });
    const jobs = set.voices.flatMap((v) => lines.flatMap((t, i) => set.ways.map(([r, p], k) => [v, r, p, join(dir, `${v.split('.').pop()}-${i}-${k}.f32`), t].join('\t'))));
    writeFileSync(list, execFileSync(tool('speak'), { input: jobs.join('\n') + '\n', maxBuffer: 1 << 28 }));
  }
  return readFileSync(list, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).map((j) => { const [voice, i, way] = j.file.split('/').pop().replace('.f32', '').split('-'); return { ...j, voice, i: +i, way: +way, text: lines[+i] }; });
}

/** words with their known spans (frames), the marks' spans merged onto the words of the text */
function known(u, lang, words) {
  const spans = [];
  if (lang === 'en') {
    const real = u.words.filter(([, at, n]) => /[A-Za-z]/.test(u.text.slice(at, at + n)));
    if (real.length !== words.length) return null;
    real.forEach(([b]) => spans.push(b / 4 / u.rate / STEP));
    return words.map((w, i) => ({ words: [w], t0: Math.round(spans[i]), t1: Math.round(spans[i + 1] ?? u.samples / u.rate / STEP) }));
  }
  const out = [];
  let k = 0;
  const marks = u.words.filter(([, at, n]) => /[\u3400-\u9fff]/.test(u.text.slice(at, at + n)));
  marks.forEach(([b, at, n], i) => { const c = [...u.text.slice(at, at + n)].filter((x) => /[\u3400-\u9fff]/.test(x)).length; out.push({ words: words.slice(k, k + c), t0: Math.round(b / 4 / u.rate / STEP), t1: Math.round((marks[i + 1]?.[0] ?? u.samples * 4) / 4 / u.rate / STEP) }); k += c; });
  return k === words.length ? out : null;
}

export function train(name, use, log = console.log) {
  const { lang } = SETS[name], said = new Map(), data = [];
  let lost = 0;
  for (const u of corpus(name)) {
    if (!use(u)) continue;
    if (!said.has(u.i)) said.set(u.i, wordsOf(u.text, lang));
    const parts = known(u, lang, said.get(u.i));
    if (!parts) { lost++; continue; }
    const spec = spectra(decode(u.file, u.rate));
    data.push({ parts, x: features(spec, WARPS[u.way] * (0.98 + 0.04 * rand())) });
  }
  log(`${name}: ${data.length} sentences, ${(data.reduce((a, d) => a + d.x.length, 0) * STEP / 60).toFixed(0)} minutes${lost ? `, ${lost} left out (words did not match)` : ''}`);
  // a first guess: each word's sounds share its time evenly, and the quiet is what is quiet
  let f = new Fitter();
  for (const { parts, x } of data) for (const p of parts) {
    const frames = []; for (let t = p.t0; t < Math.min(p.t1, x.length); t++) if (x[t][0] < -2.6) f.add(QUIET, x[t]); else { frames.push(x[t]); f.add(ANY, x[t]); }
    const keys = p.words.flatMap((w) => w.ways[0].flatMap((s) => [s + 0, s + 1, s + 2]));
    frames.forEach((v, i) => f.add(keys[Math.floor((i * keys.length) / frames.length)], v));
  }
  let model = f.fit(1, null, rand);
  const any = () => { const a = new Fitter(); for (const { x } of data) x.forEach((v, t) => { if (t % 4 === 0 && v[0] > -2.6) a.add(ANY, v); }); return a.fit(8, null, rand).g.get(ANY); };
  const anyMix = any();
  for (const mix of [1, 1, 1, 2, 2, 4, 4, 8, 8, 8]) {
    f = new Fitter();
    let score = 0, n = 0;
    for (const d of data) d.parts.forEach((p, i) => {
      const t1 = Math.min(p.t1, d.x.length);
      if (t1 - p.t0 < 3) return;
      const key = p, g = (key.g ??= graph(p.words.map((w) => ({ ways: w.ways })), { start: i ? [] : [QUIET], end: [QUIET] }));
      const a = align(model, g, d.x, p.t0, t1);
      if (!a) return;
      score += a.score; n++;
      f.path(g, a.path, d.x, p.t0);
    });
    model = f.fit(mix, model, rand);
    model.g.set(ANY, anyMix);
    log(`  ${mix} a state: ${(score / n).toFixed(2)}`);
  }
  return model;
}

/** how far the word starts it finds are from the known ones, in seconds */
export function check(name, model, use) {
  const { lang } = SETS[name], off = [];
  for (const u of corpus(name)) {
    if (!use(u)) continue;
    const words = wordsOf(u.text, lang), parts = known(u, lang, words);
    if (!parts) continue;
    const x = features(spectra(decode(u.file, u.rate))), g = graph(words.map((w, i) => ({ ways: w.ways, gap: [QUIET] }))), a = align(model, g, x);
    if (!a) continue;
    const first = []; a.path.forEach((n, t) => { const w = g.nodes[n].w; if (w >= 0) first[w] ??= t; });
    let k = 0;
    parts.forEach((p, i) => { if (i) off.push((first[k] - p.t0) * STEP); k += p.words.length; });
  }
  return off;
}
export const spread = (off) => { const a = off.map(Math.abs).sort((x, y) => x - y), q = (p) => Math.round(a[Math.floor(p * (a.length - 1))] * 1000); return { n: a.length, half: q(0.5), most: q(0.9), worst: q(1), within50: Math.round((100 * a.filter((v) => v <= 0.05).length) / a.length), lean: Math.round((1000 * off.reduce((x, y) => x + y, 0)) / off.length) }; };

if (process.argv[1] === import.meta.filename) {
  for (const name of Object.keys(SETS)) {
    const { aside } = SETS[name];
    if (process.argv.includes('--check')) {
      const held = (u) => aside.includes(u.voice), kept = (u) => u.i % 7 === 3;
      const m = train(name, (u) => !held(u) && !kept(u));
      console.log(`  word starts (ms), voices and sentences it never heard:`, JSON.stringify(spread(check(name, m, (u) => held(u) && kept(u)))));
      console.log(`  voices it knows, sentences it does not:`, JSON.stringify(spread(check(name, m, (u) => !held(u) && kept(u)))));
    }
    writeFileSync(join(CACHE, `${name}.json`), JSON.stringify(train(name, () => true)));
    console.log(`  wrote ${join(CACHE, `${name}.json`)}`);
  }
}
