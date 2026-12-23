// Wind, war drums and two hums for the first mission, computed here: no recording and no model in them. The wind and the drums give way to
// better ones as soon as there are files (sound.ts); the hums stay, because one of them has to stop to the tenth of a second while the other goes on.
export const RATE = 24000;
type Mono = Float32Array<ArrayBuffer>;
const TAU = 2 * Math.PI;
/** the same grains every time */
function noise(seed: number): () => number { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2147483648 - 1; }; }
/** the end melts into the beginning over `melt` seconds, at the same power */
function round(x: Mono, melt: number): Mono {
  const m = Math.round(melt * RATE), n = x.length - m, out = x.slice(0, n);
  for (let i = 0; i < m; i++) { const k = i / m; out[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k); }
  return out;
}
/** high over the city: gusts, and the cable that sings in them */
function wind(): Mono {
  const n = 19 * RATE, x = new Float32Array(n), grain = noise(7); let a = 0, b = 0, low = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, gust = 0.55 + 0.25 * Math.sin(TAU * t / 6.1) * Math.sin(TAU * t / 3.7 + 1) + 0.2 * Math.sin(TAU * t / 9.3 + 2), f = 0.02 + 0.07 * gust * gust;
    a += (grain() - a) * f; b += (a - b) * f * 1.6; low += (b - low) * 0.006;
    x[i] = (b - low) * 2.6 * gust + 0.012 * gust * gust * Math.sin(TAU * 187 * t + 3 * Math.sin(TAU * 0.4 * t));
  }
  return round(x, 3);
}
/** big drums, 126 to the minute, eight bars; the last bar is a fill, and none of it is quite even, because ten men play it */
export const DRUMS = { bpm: 126, bars: 8, secs: (8 * 4 * 60) / 126 } as const;
function drums(): Mono {
  const n = Math.round(DRUMS.secs * RATE), x = new Float32Array(n), step = 60 / DRUMS.bpm / 4, grain = noise(11), wander = noise(3);
  const hit = (at: number, f: number, gain: number, fast: number, skin: number): void => {
    const from = Math.round(at * RATE), long = Math.round(1.1 * RATE); let l = 0;
    for (let i = 0; i < long; i++) { const t = i / RATE, soft = Math.min(1, t / 0.002) * Math.min(1, (long - i) / 900); l += (grain() - l) * 0.3; x[(from + i + n) % n] += gain * soft * (Math.exp(-t * fast) * Math.sin(TAU * (f * t + f * 0.035 * (1 - Math.exp(-t * 32)))) + skin * Math.exp(-t * 55) * l); }
  };
  // 'O' the great drum, 'o' the middle one, 'x' the rim
  const bar = ['O.xoO.x.O.xoo.x.', 'O.xoO.xxO.xoo.oo'], fill = 'O.ooO.ooOoooOOOO';
  for (let b = 0; b < DRUMS.bars; b++) [...(b === DRUMS.bars - 1 ? fill : bar[b % 2])].forEach((c, i) => {
    if (c === '.') return;
    const late = (b * 16 + i) * step + 0.004 * wander(), loud = (i % 4 ? 0.78 : 1) * (1 + 0.1 * wander());
    if (c === 'O') { hit(late, 52, 0.5 * loud, 5.2, 0.5); hit(late + 0.009, 57, 0.26 * loud, 6.5, 0.4); } else if (c === 'o') hit(late, 88, 0.3 * loud, 8.5, 0.5); else hit(late, 410, 0.05 * loud, 60, 2.2);
  });
  for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] * 1.25) * 0.8;
  return x;
}
/** transformers, compressors, fans: what one hears of a city when it is quiet. Every tone fits eight seconds, so there is no seam */
function hum(): Mono {
  const x = new Float32Array(8 * RATE), tones = [[100, 0.5], [100.25, 0.3], [150, 0.16], [200, 0.22], [199.75, 0.14], [300, 0.09], [400, 0.05], [600.5, 0.02]];
  for (let i = 0; i < x.length; i++) { const t = i / RATE; let s = 0; for (const [f, g] of tones) s += g * Math.sin(TAU * f * t); x[i] = 0.32 * s * (1 + 0.08 * Math.sin(TAU * 0.25 * t)); }
  return x;
}
/** the one that has not stopped: much lower, and it breathes. Small speakers cannot make its ground tone, so they get the two above it */
function below(): Mono {
  const x = new Float32Array(16 * RATE), tones = [[36, 0.62], [36.125, 0.3], [54, 0.2], [72, 0.24], [72.125, 0.12], [108, 0.06]];
  for (let i = 0; i < x.length; i++) { const t = i / RATE; let s = 0; for (const [f, g] of tones) s += g * Math.sin(TAU * f * t); x[i] = 0.42 * s * (0.75 + 0.25 * Math.sin(TAU * 0.125 * t)); }
  return x;
}
/** two old pumps far off behind the walls, one a little faster than the other: a soft blow, and the water that goes after it. In 16 s they make 13 and 11, so there is no seam */
function pumps(): Mono {
  const n = 16 * RATE, x = new Float32Array(n), grain = noise(23), long = Math.round(1.1 * RATE);
  for (const [strokes, f, gain, from] of [[13, 58, 0.5, 0], [11, 46, 0.42, 0.37]] as const) for (let k = 0; k < strokes; k++) {
    const at = Math.round((from + (k * 16) / strokes) * RATE); let a = 0, b = 0;
    for (let i = 0; i < long; i++) {
      const t = i / RATE, soft = Math.min(1, t / 0.03) * Math.min(1, (long - i) / 2400); a += (grain() - a) * 0.05; b += (a - b) * 0.05;
      x[(at + i) % n] += gain * soft * (Math.exp(-t * 7) * (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 2.02 * t) + 0.16 * Math.sin(TAU * f * 4.1 * t)) + 1.5 * b * Math.exp(-(((t - 0.42) / 0.24) ** 2)));
    }
  }
  return x;
}
export const MADE = { wind, drums, hum, below, pumps } as const;
export type MadeId = keyof typeof MADE;
