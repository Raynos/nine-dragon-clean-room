// Music computed in code: stand-ins for the score, so that the player can be built and tried before anybody has chosen the real
// pieces. No recording and no model in it. One scale (A C D E G), so nothing in it can be out of tune with anything else.
import type { Tune } from './deck';

export const RATE = 24000;
type Add = (at: number, sound: (t: number) => number, secs: number) => void;
interface Made extends Tune { bpm: number; bars: number; write: Readonly<Record<string, (add: Add, beat: number) => void>> }

const SCALE = [0, 3, 5, 7, 10], TAU = 2 * Math.PI;
/** steps up the scale from A (55 Hz times `octave`) */
const hz = (step: number, octave: number): number => 55 * octave * 2 ** (Math.floor(step / 5) + SCALE[((step % 5) + 5) % 5] / 12);
/** ends at nothing, so that no note clicks */
const tail = (t: number, secs: number): number => Math.min(1, (secs - t) / 0.03);
const pluck = (f: number, gain: number) => (t: number): number => { let s = 0; for (let k = 1; k <= 5; k++) s += (Math.sin(TAU * f * k * t) / k ** 1.3) * Math.exp(-t * (1.6 + 1.5 * k)); return s * gain * Math.min(1, t / 0.003); };
const hum = (f: number, gain: number, secs: number) => (t: number): number => gain * Math.sin((Math.PI * t) / secs) ** 2 * (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 2.003 * t) + 0.5 * Math.sin(TAU * f * 1.004 * t));
const drum = (f: number, gain: number) => (t: number): number => gain * Math.exp(-t * 7) * Math.sin(TAU * (f * t + (f * 0.09) * (1 - Math.exp(-t * 28)))) * Math.min(1, t / 0.002);
/** the same grains every time */
const rough = (n: number): number => { const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return 2 * (s - Math.floor(s)) - 1; };
/** a bow on two strings: trembling a little, which begins a little after the note */
const bowed = (f: number, gain: number, secs: number) => (t: number): number => { const d = t + 0.00026 * Math.sin(TAU * 5.7 * t) * Math.min(1, t / 0.3); let s = 0; for (let k = 1; k <= 9; k++) s += Math.sin(TAU * f * k * d) / k * (k > 2 && k < 6 ? 1.5 : 1); return s * gain * Math.min(1, t / 0.05) * Math.min(1, (secs - t) / 0.08); };
const tick = (gain: number, fast: number) => (t: number): number => gain * Math.exp(-t * fast) * rough(Math.round(t * RATE)) * Math.min(1, t / 0.001);

/** a line of music: one sign for each step, '.' is a rest, 0-9 are steps up the scale */
const sing = (line: string, step: number, play: (at: number, n: number) => void): void => { [...line.replace(/ /g, '')].forEach((c, i) => { if (c !== '.') play(i * step, Number(c)); }); };

const calm = (bed: number, line: string, octave: number, extra: Made['write'] = {}): Made => ({
  secs: (32 * 60) / 72, bars: 8, bpm: 72, key: 'A', layers: ['bed', 'tune', ...Object.keys(extra)],
  write: {
    bed: (add, beat) => { for (let b = 0; b < 8; b += 2) for (const n of b % 4 ? [0, 2] : [0, 3]) add(b * 4 * beat - beat, hum(hz(n, bed), 0.13, 10 * beat), 10 * beat); },
    tune: (add, beat) => sing(line, beat / 2, (at, n) => add(at, pluck(hz(n, octave), 0.2), 2.4)),
    ...extra,
  },
});
/** What the three on the Night Market's round stage play (src/zone/open/band.ts): a drum, a plucked lute and two bowed strings. Three times eight bars: the lute alone with
 *  the drum, both, and the strings high over them. Heard over a whole market, so it has no soft places */
const LUTE = ['5.55 7.57 9.79 7.5.', '4.44 5.45 7.54 2...', '5.55 7.57 9.79 7.9.', '7.75 4.42 2.24 5...', '9.99 7.97 5.57 9.7.', '5.54 2.45 7.54 2...', '0.23 5.57 9.97 5.4.', '2.24 5.42 0.02 0...'], BOW = ['5...7.9.', '7.....5.', '4...5.7.', '5.......', '9...7.5.', '7...4...', '2.4.5.4.', '5.......'];
const BAND: Made = {
  secs: (96 * 60) / 128, bars: 24, bpm: 128, key: 'A', layers: ['drum', 'lute', 'bow'],
  write: {
    drum: (add, beat) => {
      sing('0..00.0.0..00.00'.repeat(24), beat / 4, (at) => add(at, drum(78, 0.26), 0.5)); sing('..1...1...1.1.1.'.repeat(24), beat / 4, (at) => add(at, tick(0.078, 38), 0.4));
      // (two cymbals at every eighth bar, and wood under all of it)
      for (let b = 0; b < 24; b += 4) add(b * 4 * beat, tick(b % 8 ? 0.055 : 0.1, 5), 1.4); sing('5...5.5.'.repeat(48), beat / 4, (at) => add(at, pluck(980, 0.04), 0.12));
    },
    lute: (add, beat) => [0, 1, 2].forEach((round) => LUTE.forEach((bar, b) => sing(bar, beat / 4, (at, n) => { const t = at + (round * 8 + b) * 4 * beat; add(t, pluck(hz(n, 4), 0.155), 0.9); if (round === 2) add(t, pluck(hz(n - 5, 4), 0.078), 0.7); }))),
    bow: (add, beat) => [1, 2].forEach((round) => { const line = BOW.join(''), step = beat / 2; [...line].forEach((c, i) => { if (c === '.') return; let long = 1; while (line[i + long] === '.') long++; const secs = long * step * 0.96; add((round * 32 * beat) + i * step, bowed(hz(Number(c) + (round === 2 ? 5 : 0), 4), round === 2 ? 0.085 : 0.125, secs), secs); }); }),
  },
};
const MADE: Readonly<Record<string, Made>> = {
  market: BAND,
  under: calm(1, '0....... ....3... 2....... ........ 0...1... ....2... 1....... ........', 2, { drip: (add, beat) => sing('......5. ........ ...7.... ........ ........ .5...... ........ ....8...', beat / 2, (at, n) => add(at, pluck(hz(n, 8), 0.05), 1.2)) }),
  street: calm(2, '0..3..2. 1..2.... 0..3..5. 4....... 5..4..3. 2..3.... 1..2..1. 0.......', 4, { beat: (add, beat) => sing('0...1.1. 0...1... 0...1.1. 0..01... 0...1.1. 0...1... 0...1.1. 0..01...', beat / 2, (at, n) => add(at, n ? tick(0.08, 60) : drum(62, 0.3), 0.6)) }),
  high: calm(4, '5.7.8... 7.5.4... 5....... 4.5.7... 8.9.8... 7.5.7... 5.4.3... 5.......', 4),
  fight: {
    secs: (48 * 60) / 108, bars: 12, bpm: 108, key: 'A', layers: ['drums', 'bass', 'tune'],
    write: {
      drums: (add, beat) => sing('0..10.1.0.0.1.11'.repeat(12), beat / 4, (at, n) => add(at, n ? tick(0.12, 45) : drum(55, 0.36), 0.6)),
      bass: (add, beat) => sing(['0.00..0.0.0.2.1.', '0.00..0.0.0.3.2.', '2.22..2.2.2.1.0.'].join('').repeat(4), beat / 4, (at, n) => add(at, pluck(hz(n, 1), 0.22), 0.7)),
      tune: (add, beat) => sing(['5...3.5.7...5...', '8..7..5.3.......', '5...3.5.7...9...', '8.7.5.3.5.......'].join('').repeat(3), beat / 4, (at, n) => add(at, pluck(hz(n, 4), 0.17), 1.6)),
    },
  },
};
export const madeNames = (): string[] => Object.keys(MADE);
export function made(name: string): Tune { const m = MADE[name]; if (!m) throw new Error(`no music called made:${name}`); return m; }

/** one layer, once round. What rings on past the end is heard at the beginning, so that nobody hears where it goes round */
export function render(name: string, layer: string, rate = RATE): Float32Array<ArrayBuffer> {
  const m = MADE[name], n = Math.round(m.secs * rate), out = new Float32Array(n);
  m.write[layer]((at, sound, secs) => {
    const from = Math.round(at * rate), long = Math.min(n, Math.round(secs * rate));
    for (let i = 0; i < long; i++) out[(((from + i) % n) + n) % n] += sound(i / rate) * tail(i / rate, secs);
  }, 60 / m.bpm);
  return out;
}
