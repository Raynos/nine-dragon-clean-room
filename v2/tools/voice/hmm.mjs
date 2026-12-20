// A small speech model: each sound is three states in a row, each state a handful of Gaussians. It is trained on
// voices that say where their words start, and then finds the sounds of a known text in a clip.
import { DIM } from './sound.mjs';

/** any voice at all fits everything a little: it pays this much a frame, so words are words where they can be */
const DULL = 2.5;
const STATES = 3, FLOOR = 0.02;
/** states of their own: quiet, and any voice at all (a cough, a sigh, a word not in the text) */
export const QUIET = 'sil', ANY = 'any';
const alone = (p) => p === QUIET || p === ANY;

export class Model {
  constructor(data) { this.g = new Map(Object.entries(data?.g ?? {}).map(([k, v]) => [k, v.map((m) => ({ w: m.w, m: Float32Array.from(m.m), v: Float32Array.from(m.v) })).map(ready)])); this.stay = data?.stay ?? {}; }
  toJSON() { return { stay: this.stay, g: Object.fromEntries([...this.g].map(([k, v]) => [k, v.map((m) => ({ w: +m.w.toFixed(4), m: [...m.m].map((x) => +x.toFixed(3)), v: [...m.v].map((x) => +x.toFixed(3)) }))])) }; }
  score(key, x) {
    const mix = this.g.get(key);
    if (!mix) return -200;
    let best = -Infinity;
    for (const c of mix) { let s = c.k; for (let i = 0; i < DIM; i++) { const d = x[i] - c.m[i]; s -= d * d * c.h[i]; } if (s > best) best = s; }
    return best;
  }
  /** the Gaussian of a state that fits best */
  nearest(key, x) {
    let best = null, bs = -Infinity;
    for (const c of this.g.get(key) ?? []) { let s = c.k; for (let i = 0; i < DIM; i++) { const d = x[i] - c.m[i]; s -= d * d * c.h[i]; } if (s > bs) { bs = s; best = c; } }
    return best;
  }
}
function ready(c) { let k = Math.log(c.w) - (DIM / 2) * Math.log(2 * Math.PI); c.h = new Float32Array(DIM); for (let i = 0; i < DIM; i++) { k -= 0.5 * Math.log(c.v[i]); c.h[i] = 0.5 / c.v[i]; } c.k = k; return c; }

/**
 * The ways through a text. `words`: [{ ways: [[sound, ...], ...], gap }] ; `gap`: what may stand before the word.
 * A node is one state; `from` are the nodes before it (-1: the start), with a cost each.
 */
export function graph(words, { start = [QUIET], end = [QUIET], costs = {} } = {}) {
  const nodes = [];
  let open = [[-1, 0]];
  const cost = (p) => costs[p] ?? 0;
  const gap = (kinds) => {
    // none, any one of them, or quiet, something, quiet
    if (!kinds.length) return;
    const came = open, out = [...open];
    const add = (p, from) => { nodes.push({ p, s: 0, key: p, w: -1, from }); return [nodes.length - 1, 0]; };
    if (kinds.includes(QUIET)) {
      const a = add(QUIET, came.map(([n, c]) => [n, c + cost(QUIET)])); out.push(a);
      if (kinds.includes(ANY)) { const b = add(ANY, [...came, a].map(([n, c]) => [n, c + cost(ANY)])), d = add(QUIET, [b]); nodes[b[0]].from.push([d[0], cost(ANY)]); out.push(b, d); }
    }
    open = out;
  };
  gap(start);
  words.forEach((word, w) => {
    if (w && word.gap?.length) gap(word.gap);
    const ends = [];
    for (const way of word.ways) {
      let from = open;
      way.forEach((p, i) => {
        for (let s = 0; s < STATES; s++) {
          nodes.push({ p, s, key: p + s, w, i, from });
          const n = nodes.length - 1;
          from = s === 0 ? [[n, 0]] : s === 1 ? [[n, 0], [n - 1, 1.5]] : [[n, 0]]; // (a quick sound may skip its middle)
        }
      });
      ends.push(...from);
    }
    open = ends;
  });
  gap(end);
  return { nodes, ends: new Map(open) };
}

/** the best path: one node a frame, or null when the text does not fit */
export function align(model, g, x, t0 = 0, t1 = x.length) {
  const N = g.nodes.length, T = t1 - t0, back = new Int32Array(N * T).fill(-2);
  let was = new Float64Array(N).fill(-Infinity), now = new Float64Array(N);
  const stay = g.nodes.map((n) => model.stay[n.key] ?? (alone(n.p) ? 0.97 : 0.75)), ls = stay.map(Math.log), lg = stay.map((p) => Math.log(1 - p));
  const cache = new Map();
  for (let t = 0; t < T; t++) {
    cache.clear();
    for (let n = 0; n < N; n++) {
      let best = t ? was[n] + ls[n] : -Infinity, b = n;
      for (const [f, c] of g.nodes[n].from) { const v = f === -1 ? (t ? -Infinity : -c) : f < n || t ? (t ? was[f] + lg[f] - c : -Infinity) : -Infinity; if (v > best) { best = v; b = f; } }
      if (best === -Infinity) { now[n] = best; continue; }
      const key = g.nodes[n].key;
      let s = cache.get(key);
      if (s === undefined) cache.set(key, (s = model.score(key, x[t0 + t])));
      now[n] = best + s - (g.nodes[n].p === ANY ? DULL : 0); back[t * N + n] = b;
    }
    [was, now] = [now, was];
  }
  let end = -1, best = -Infinity;
  for (const [n, c] of g.ends) if (n >= 0 && was[n] - c > best) { best = was[n] - c; end = n; }
  if (end < 0) return null;
  const path = new Int32Array(T);
  for (let t = T - 1, n = end; t >= 0; t--) { path[t] = n; n = back[t * N + n]; }
  return { path, score: best / T };
}

/** gathers frames by state and fits the Gaussians again; `mix`: how many there may be */
export class Fitter {
  bins = new Map(); runs = new Map();
  add(key, x) { let b = this.bins.get(key); if (!b) this.bins.set(key, (b = [])); b.push(x); }
  path(g, path, x, t0 = 0) {
    path.forEach((n, t) => { const key = g.nodes[n].key; this.add(key, x[t0 + t]); const r = this.runs.get(key) ?? [0, 0]; r[0]++; if (t === path.length - 1 || path[t + 1] !== n) r[1]++; this.runs.set(key, r); });
  }
  fit(mix, old, rand) {
    const m = new Model();
    for (const [key, xs] of this.bins) {
      const all = moments(xs), want = Math.min(mix, Math.max(1, Math.floor(xs.length / 60)));
      let c = old?.g.get(key)?.map((k) => ({ w: k.w, m: k.m, v: k.v })) ?? [all];
      while (c.length < want) { c.sort((a, b) => b.w - a.w); const s = c.shift(), e = s.v.map((v) => Math.sqrt(v) * 0.3 * (rand() < 0.5 ? -1 : 1)); c.push({ w: s.w / 2, m: s.m.map((v, i) => v + e[i]), v: s.v }, { w: s.w / 2, m: s.m.map((v, i) => v - e[i]), v: s.v }); }
      for (let it = 0; it < 4; it++) {
        c.forEach(ready);
        const own = c.map(() => []);
        for (const x of xs) { let b = 0, bs = -Infinity; c.forEach((k, j) => { let s = k.k; for (let i = 0; i < DIM; i++) { const d = x[i] - k.m[i]; s -= d * d * k.h[i]; } if (s > bs) { bs = s; b = j; } }); own[b].push(x); }
        c = own.filter((o) => o.length > 15).map((o) => ({ ...moments(o, all.v), w: o.length / xs.length }));
        if (!c.length) c = [all];
      }
      const sum = c.reduce((a, k) => a + k.w, 0);
      c.forEach((k) => { k.w /= sum; });
      m.g.set(key, c.map(ready));
      const r = this.runs.get(key);
      if (r) m.stay[key] = +Math.min(0.98, Math.max(0.3, 1 - r[1] / r[0])).toFixed(3);
    }
    return m;
  }
}
function moments(xs, floor) {
  const m = new Float32Array(DIM), v = new Float32Array(DIM);
  for (const x of xs) for (let i = 0; i < DIM; i++) m[i] += x[i] / xs.length;
  for (const x of xs) for (let i = 0; i < DIM; i++) v[i] += (x[i] - m[i]) ** 2 / xs.length;
  for (let i = 0; i < DIM; i++) v[i] = Math.max(v[i], floor ? floor[i] * 0.1 : FLOOR, FLOOR);
  return { w: 1, m, v };
}
