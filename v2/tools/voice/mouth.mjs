// From a clip and its text to a mouth track (src/scene/mouth.ts): find the sounds (hmm.mjs), then say what the face
// rig's own channels do for each. The table below is where a look at the mouth gets tuned; then bake again.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MOUTH } from '../../src/scene/mouth.ts';
import { align, ANY, graph, Model, QUIET } from './hmm.mjs';
import { decode, features, loudness, spectra, STEP } from './sound.mjs';
import { CACHE, wordsOf } from './words.mjs';

/** what the rig does at full strength. mbp: lips shut. l, th, s, sh, k, r are made by the tongue or the teeth. */
export const SHAPES = {
  rest: {}, mbp: { press: 1 }, fv: { fv: 1, jaw: 0.08 }, th: { jaw: 0.22, lower: 0.2 }, l: { jaw: 0.26, upper: 0.1 }, s: { jaw: 0.05, wide: 0.35, upper: 0.15, lower: 0.35 },
  sh: { jaw: 0.1, funnel: 0.8, lower: 0.2 }, k: { jaw: 0.3 }, r: { jaw: 0.2, round: 0.4, funnel: 0.25 }, u: { jaw: 0.22, round: 1 }, o: { jaw: 0.55, round: 0.55, funnel: 0.3 },
  a: { jaw: 0.85 }, e: { jaw: 0.5, wide: 0.4 }, i: { jaw: 0.22, wide: 0.9 },
};
/** the lips go on from the vowel before one of these to the vowel after */
const INSIDE = new Set(['l', 's', 'sh', 'k', 'r', 'th']);
/** sound: [shape, strength], or two of them gone through one after the other */
const EN = {
  P: ['mbp', 1], B: ['mbp', 1], M: ['mbp', 1], F: ['fv', 1], V: ['fv', 1], TH: ['th', 0.9], DH: ['th', 0.7],
  T: ['l', 0.6], D: ['l', 0.6], N: ['l', 0.6], L: ['l', 0.8], S: ['s', 0.9], Z: ['s', 0.9], SH: ['sh', 1], ZH: ['sh', 0.9], CH: ['sh', 1], JH: ['sh', 0.9],
  K: ['k', 0.6], G: ['k', 0.6], NG: ['k', 0.6], R: ['r', 0.9], ER: ['r', 0.9], W: ['u', 1], Y: ['i', 0.8], HH: null,
  IY: ['i', 1], IH: ['i', 0.7], EH: ['e', 0.85], AE: ['e', 1], AA: ['a', 1], AH: ['a', 0.6], AX: ['e', 0.45], AO: ['o', 1], UH: ['u', 0.7], UW: ['u', 1],
  EY: [['e', 0.9], ['i', 0.8]], AY: [['a', 1], ['i', 0.7]], OY: [['o', 1], ['i', 0.8]], OW: [['o', 0.9], ['u', 0.8]], AW: [['a', 1], ['u', 0.8]],
};
const ZH = {
  b: ['mbp', 1], p: ['mbp', 1], m: ['mbp', 1], f: ['fv', 1], d: ['l', 0.6], t: ['l', 0.6], n: ['l', 0.6], l: ['l', 0.8], g: ['k', 0.6], k: ['k', 0.6], h: null, ng: ['k', 0.6],
  j: ['sh', 0.6], q: ['sh', 0.6], x: ['s', 0.8], zh: ['sh', 1], ch: ['sh', 1], sh: ['sh', 1], r: ['r', 0.8], z: ['s', 0.9], c: ['s', 0.9], s: ['s', 0.9],
  a: ['a', 1], o: ['o', 0.9], e: ['e', 0.6], E: ['e', 0.85], i: ['i', 0.95], u: ['u', 1], v: ['u', 0.8], er: ['r', 0.9], ih: ['s', 0.6],
};
const VOWELS = new Set(['u', 'o', 'a', 'e', 'i', 'r']);
/** words for a noise: the actor may make the noise instead of saying the word */
const NOISE = /^(a+h*e?m+|a+r*g+h*|u+g+h*|h+m+|a+h+|o+h+|呀+|啊+|喂|唉)$/i;

/** long to short: a big man, a child */
const THROATS = [0.82, 0.9, 1, 1.1, 1.2, 1.3];

const models = {};
export function model(name) {
  const f = join(CACHE, `${name}.json`);
  if (!existsSync(f)) throw new Error('no speech model here yet: run node v2/tools/voice/train.mjs first (a few minutes)');
  return (models[name] ??= new Model(JSON.parse(readFileSync(f, 'utf8'))));
}

/** the sounds of a clip: [{ p, a, b, word }], times in seconds; word -1 for what the text does not have */
export function sounds(clip, text, lang, guessed) {
  const x = decode(clip), spec = spectra(x), loud = loudness(x), length = x.length / 16000;
  let words = [], g, m;
  if (lang === 'yue') {
    // no Cantonese readings are installed: Mandarin's sounds, in any order, are near enough for a mouth in the street
    m = model('zh');
    g = loop(Object.keys(ZH));
  } else {
    m = model(lang === 'en' ? 'en' : 'zh');
    words = wordsOf(text, lang, guessed);
    const gaps = [QUIET, ANY];
    const list = words.map((w, i) => ({ ways: NOISE.test(w.word) ? [...w.ways, [ANY]] : w.ways, gap: words[i - 1]?.pause ? gaps : [QUIET] }));
    g = graph(list, { start: gaps, end: gaps, costs: { [ANY]: 25 } });
  }
  // the throat that fits this voice best
  let a = null, f = null;
  for (const warp of THROATS) { const x = features(spec, warp), b = align(m, g, x); if (b && (!a || b.score > a.score)) { a = { ...b, warp }; f = x; } }
  // and then the voice itself: what it has more or less of than the model's, all through the clip, is taken off
  for (let again = 0; a && again < 3; again++) { f = nearer(m, g, a.path, f); a = { ...a, ...align(m, g, f) }; }
  if (!a) throw new Error(`the text does not fit the clip ${clip}`);
  const out = [];
  let was = null, before = -1;
  a.path.forEach((n, t) => {
    const { p, w, i, s } = g.nodes[n], id = `${p}/${w}/${i ?? ''}`;
    if (was === id && !(lang === 'yue' && s === 0 && n !== before)) out.at(-1).b = (t + 1) * STEP;
    else out.push({ p, a: t * STEP, b: (t + 1) * STEP, word: w });
    was = id; before = n;
  });
  return { list: out, words, loud, spec, length, score: a.score, warp: a.warp };
}
/** the features moved by the one shift that brings this clip nearest to the model, along the path found so far */
function nearer(m, g, path, x) {
  const D = x[0].length, up = new Float64Array(D), down = new Float64Array(D).fill(1e-6);
  path.forEach((n, t) => {
    const c = m.nearest(g.nodes[n].key, x[t]);
    if (!c || g.nodes[n].p === QUIET || g.nodes[n].p === ANY) return;
    for (let i = 0; i < D; i++) { up[i] += (c.m[i] - x[t][i]) / c.v[i]; down[i] += 1 / c.v[i]; }
  });
  return x.map((v) => v.map((y, i) => y + up[i] / down[i]));
}
/** any sound after any other */
function loop(ps) {
  const nodes = [{ p: QUIET, s: 0, key: QUIET, w: -1, from: [[-1, 0]] }], lasts = [0];
  for (const p of ps) for (let s = 0; s < 3; s++) { nodes.push({ p, s, key: p + s, w: 0, i: p, from: s ? [[nodes.length - 1, 0]] : [[-1, 4]] }); if (s === 2) lasts.push(nodes.length - 1); }
  for (const n of nodes) if (n.s === 0) for (const l of lasts) if (nodes[l] !== n) n.from.push([l, 6]);
  return { nodes, ends: new Map(lasts.map((l) => [l, 0])) };
}

/** the track of a clip (src/scene/mouth.ts), and what it was made from */
export function mouthTrack(clip, text, lang, guessed) {
  const s = sounds(clip, text, lang, guessed), map = lang === 'en' ? EN : ZH, raw = [];
  const top = [...s.loud].sort((a, b) => a - b)[Math.floor(s.loud.length * 0.95)];
  /** 0 at 25 dB under the clip's loud parts, 1 at them */
  const level = (a, b) => { let v = -99; for (let t = Math.floor(a / STEP); t < b / STEP; t++) v = Math.max(v, s.loud[t] ?? -99); return Math.min(1, Math.max(0, 1 + (v - top) / 25)); };
  const put = (a, b, shape, k) => raw.push({ a, b, shape, k });
  const first = (e) => (Array.isArray(e[0]) ? e[0] : e);
  s.list.forEach((x, i) => {
    if (x.p === QUIET && x.b - x.a < 0.12) { put(x.a, x.b, 'rest', 1); return; }
    if (x.p === QUIET || x.p === ANY) {
      // between the words: a cough, a laugh, a sigh opens the mouth as far as it is loud; a breath does not
      for (let t = x.a; t < x.b - 1e-6; t += 0.05) { const b = Math.min(x.b, t + 0.05), v = level(t, b); if (v > 0.3) raw.push({ a: t, b, shape: 'a', k: v * v * 0.8, noise: true }); else raw.push({ a: t, b, shape: 'rest', k: 1, noise: true }); }
      return;
    }
    let e = map[x.p];
    // h is the next sound, breathed
    if (e === null) { const n = map[s.list[i + 1]?.p]; e = n ? [first(n)[0], 0.5] : ['e', 0.4]; }
    const v = level(x.a, x.b);
    const say = ([shape, k], a, b) => put(a, b, shape, VOWELS.has(shape) ? k * (0.5 + 0.5 * v) * Math.min(1, 0.6 + (b - a) * 4) : k);
    if (!Array.isArray(e[0])) { say(e, x.a, x.b); return; }
    const mid = x.a + (x.b - x.a) * 0.55;
    say(e[0], x.a, mid); say(e[1], mid, x.b);
  });
  const keys = [];
  for (const r of raw) {
    const was = keys.at(-1);
    // a stop in the breath shorter than this is not a closed mouth
    if (r.shape === 'rest' && r.b - r.a < 0.12 && was && !r.noise) { was.b = r.b; continue; }
    const same = was?.shape === r.shape && !(r.noise && Math.abs(r.k - was.k) > 0.08), blink = !r.noise && r.b - r.a < 0.025 && r.shape !== 'mbp' && r.shape !== 'fv';
    if (was && (same || blink)) { was.b = r.b; if (same) was.k = Math.max(was.k, r.k); continue; }
    keys.push({ ...r });
  }
  // lips stay shut long enough for the rig to get there; the sounds next to them give the time
  keys.forEach((k, i) => {
    const want = k.shape === 'mbp' ? 0.08 : k.shape === 'fv' ? 0.06 : 0, lack = want - (k.b - k.a);
    if (lack <= 0) return;
    const before = keys[i - 1], after = keys[i + 1], give = (n) => (n && n.shape !== 'mbp' && n.shape !== 'fv' ? Math.max(0, n.b - n.a - 0.03) : 0);
    const a = Math.min(give(before), Math.max(lack / 2, lack - give(after))), b = Math.min(give(after), lack - a);
    if (before && a > 0) { before.b -= a; k.a -= a; }
    if (after && b > 0) { after.a += b; k.b += b; }
  });
  const starts = [];
  if (lang !== 'yue') for (const x of s.list) if (x.word >= 0) starts[x.word] ??= +x.a.toFixed(2);
  const channels = (k, i) => {
    const v = MOUTH.map((c) => (SHAPES[k.shape][c] ?? 0) * k.k);
    // what the tongue leaves free, the vowels next to it fill
    if (INSIDE.has(k.shape)) for (const n of [keys[i - 1], keys[i + 1]]) if (n && !INSIDE.has(n.shape) && n.shape !== 'rest') MOUTH.forEach((c, j) => { if (c !== 'press' && c !== 'fv') v[j] += (SHAPES[n.shape][c] ?? 0) * n.k * (1 - k.k) * 0.5; });
    return v.map((x) => Math.round(100 * Math.min(1, x)));
  };
  return { ...s, shapes: keys, track: { length: +s.length.toFixed(3), keys: keys.map((k, i) => [+k.a.toFixed(2), ...channels(k, i)]), words: starts } };
}
