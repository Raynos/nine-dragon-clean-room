// SFX recipes. Each is a few layered primitives (transient / body / tail) with
// per-play randomisation. Times are seconds relative to the voice start; the
// builder applies the per-play pitch multiplier to every frequency.

import type { SfxId } from './types';
import { carriage } from './cabin';
import { festival } from './festival';
import { loft } from './loft';
import { table } from './table';
import { S, bell, chime, cymbal, gong, taiko, thump, woodblock } from './synth';
import { chance, pick, rand } from './voice';

export interface Recipe {
  fn: (s: S) => void;
  /** base gain */
  g?: number;
  /** random pitch spread, semitones */
  sp?: number;
  /** dry ui bus (no reverb, no panning) */
  ui?: boolean;
  /** distance at which falloff starts (m) */
  ref?: number;
  /** Remains at its world position as the listener moves or turns. */
  fixed?: boolean;
  /** music/ambience duck depth 0..1 */
  duck?: number;
}

/** the game's pitch set: A yu / C gong (A C D E G) */
const PENTA = [57, 60, 62, 64, 67];
const pent = (i: number): number => PENTA[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);

// ---------------------------------------------------------------- layers

function whoosh(s: S, t: number, f0: number, f1: number, f2: number, dur: number, peak: number, q = 2): void {
  s.noise({ t, dur, a: dur * 0.35, peak, color: 'p', type: 'bandpass', f: f0, f2: f1, f3: f2, sw: 0.45, q });
}
function click(s: S, t: number, f: number, peak: number, dur = 0.02): void {
  s.noise({ t, dur, peak, type: 'bandpass', f, q: 1.5 });
}
function transient(s: S, t: number, peak: number, f = 2500): void {
  s.noise({ t, dur: 0.045, peak, type: 'highpass', f, q: 0.7 });
}
function debris(s: S, t: number, n: number, peak: number): void {
  for (let i = 0; i < n; i++) {
    s.noise({ t: t + rand(0.03, 0.3), dur: rand(0.02, 0.05), peak: peak * rand(0.4, 1), type: 'bandpass', f: rand(2500, 6000), q: 3 });
  }
}
function crackle(s: S, t: number, dur: number, peak: number, f = 3500): void {
  s.noise({ t, dur, a: 0.01, peak, color: 'c', type: 'highpass', f, q: 0.5, rate: rand(0.8, 1.2) });
}
function zap(s: S, t: number, f: number, f2: number, dur: number, peak: number): void {
  s.fm({ t, f, f2, ratio: 3.17, idx: 9, idx2: 2, dur, peak, w: 'sawtooth' });
}
/** guzheng-like run over the pentatonic */
function run(s: S, t: number, from: number, n: number, dir: 1 | -1, gap: number, peak: number): void {
  for (let i = 0; i < n; i++) s.pluck({ t: t + i * gap * rand(0.9, 1.1), m: pent(from + i * dir), peak: peak * (0.75 + 0.25 * (i / n)), dur: 1.4 });
}
function shimmer(s: S, t: number, peak: number, base = 2093): void {
  for (let i = 0; i < 3; i++) s.tone({ t: t + i * 0.04, f: base * [1, 1.5, 2.25][i] * rand(0.99, 1.01), dur: 0.9 - i * 0.2, peak: peak / (1 + i * 0.4) });
  s.noise({ t, dur: 0.7, a: 0.05, peak: peak * 0.4, type: 'highpass', f: 7000, q: 0.5 });
}
function growl(s: S, t: number, f: number, f2: number, dur: number, peak: number, formant: number): void {
  const bp = s.filter('bandpass', formant, 1.8);
  const lp = s.filter('lowpass', formant * 2.2, 0.7);
  s.tone({ t, f, f2, dur, a: 0.08, peak, w: 'sawtooth', to: bp });
  s.tone({ t, f: f * 1.505, f2: f2 * 1.49, dur, a: 0.1, peak: peak * 0.6, w: 'sawtooth', det: 8, to: lp });
  const n = s.noise({ t, dur, a: 0.1, peak: peak * 0.5, color: 'b', type: 'bandpass', f: formant * 0.6, q: 1.2 });
  s.lfo(n.frequency, rand(22, 31), formant * 0.3, t, dur); // throat rattle
}

// ---------------------------------------------------------------- recipes

type StairBell = `stair_bell_${1 | 2 | 3 | 4 | 5 | 6 | 7}`;
const stairBells = Object.fromEntries([587, 494, 440, 370, 330, 294, 220].map((f, i) => [`stair_bell_${i + 1}`, { g: 0.7, sp: 0, ref: 25, fn: (s: S) => bell(s, 0, f, 0.6, 4.5) }])) as Record<StairBell, Recipe>;
export const RECIPES: Record<SfxId, Recipe> = {
  ...carriage,
  ...festival,
  ...loft,
  ...table,
  // Offline fallback for the darkroom. The edge of the paper breaks
  // surface tension before the two separate drops leave its corner.
  'bath-wave': { g: .28, sp: 1.7, fn: s => {
    s.noise({ dur: .24, a: .044, peak: .28, f: 1430, f2: 910, q: .7 });
    s.tone({ dur: .13, a: .024, peak: .019, f: 257, f2: 186 });
  } },
  'bath-paper': { g: .24, sp: .5, fn: s => {
    s.noise({ dur: .178, a: .035, peak: .25, f: 810, f2: 2260, q: .95 });
    s.noise({ t: .041, dur: .058, peak: .17, f: 3700, f2: 3190, q: 1.4 });
  } },
  'bath-drip': { g: .19, sp: 1.3, fn: s => {
    s.tone({ dur: .068, peak: .21, f: 862, f2: 1577 });
    s.tone({ dur: .035, peak: .07, f: 1668, f2: 3052 });
    s.noise({ dur: .024, peak: .084, f: 1780, q: .7 });
  } },
  // Little leaf shutter against the eye, then the thumb winds the next frame.
  shutter: { g: .8, sp: .25, fn: s => {
    s.noise({ f: 3050, f2: 1270, q: 1.4, dur: .039, peak: .32 });
    s.ring({ t: .009, f: 423, r: [1, 2.34, 4.15], peak: .12, dur: .065 });
    s.noise({ t: .038, f: 1930, f2: 4030, q: 1.8, dur: .018, peak: .21 });
    for (let i = 0; i < 8; i++) s.noise({ t: .207 + .024 * i, f: 3600 - 180 * i, q: 1.35, dur: .013, peak: i === 7 ? .175 : .049 });
  } },
  // ---- movement
  // The heavy hem catches up after the upper sleeve. Short creases on
  // top of a broad pull, with a fresh spacing and length each time.
  coat: { g: .31, sp: 1.8, fn: s => {
    const t = rand(.047, .081), f = rand(820, 1150);
    s.noise({ dur: t + .05, a: t * .47, peak: .22, f, f2: 2260, f3: 1030, q: 1.2, lin: true });
    s.noise({ t: t * .69, dur: .043, a: .006, peak: .15, f: rand(2750, 3550), f2: 1780, q: 1.7 });
    s.noise({ t, dur: rand(.089, .16), a: .025, peak: .25, color: 'p', f: f * 1.25, f2: 460, q: .87, lin: true });
  } },
  // Air drawn through the nose gives way to a wider mouth at the top.
  // The release is one of the three existing recorded breaths.
  inhale: { g: .38, sp: .64, fn: s => {
    const dur = rand(.39, .52);
    s.noise({ dur, a: dur * .48, peak: .28, f: 920, f2: 1380, f3: 910, q: 2.8, lin: true });
    s.noise({ t: .041, dur: dur - .04, a: dur * .53, peak: .14, f: 2620, f2: rand(3050, 3360), f3: 2430, q: 3.6, lin: true });
    s.noise({ t: .094, dur: dur - .095, a: dur * .41, peak: .24, color: 'p', f: 580, f2: 710, q: 2, lin: true });
  } },
  // Fingers slap first. As the load comes on, the leather drags,
  // stretches and creaks. Letting go misses the initial slap.
  ledge_grip: { g: .58, sp: 1, ref: 5, fn: s => {
    const late = rand(.021, .048);
    s.noise({ dur: .031, a: .001, peak: .51, f: 2200, f2: 1030, q: 1.2 });
    thump(s, .004, 217, 93, .081, .31);
    s.noise({ t: late, dur: .094, a: .012, peak: .46, color: 'p', f: 1840, f2: 710, q: .89 });
    s.noise({ t: late + .017, dur: .112, a: .034, peak: .16, f: 670, f2: 1010, f3: 826, q: 7 });
  } },
  ledge_release: { g: .41, sp: 1.8, ref: 5, fn: s => {
    s.noise({ dur: rand(.091, .128), a: .028, peak: .34, color: 'p', f: 860, f2: 2070, q: .97 });
    s.noise({ t: .037, dur: .064, a: .01, peak: .23, f: 3130, f2: 2480, q: 1.2 });
  } },
  step_stone: { g: 0.22, sp: 1.5, fn: (s) => {
    s.noise({ dur: 0.06, peak: 0.35, type: 'bandpass', f: rand(1700, 2600), q: 1.2 });
    thump(s, 0, 95, 55, 0.06, 0.25);
  } },
  step_wet: { g: 0.22, sp: 1.5, fn: (s) => {
    s.noise({ dur: 0.05, peak: 0.25, type: 'bandpass', f: rand(1500, 2200), q: 1 });
    s.noise({ t: 0.008, dur: 0.14, a: 0.01, peak: 0.22, type: 'highpass', f: rand(3000, 4200), q: 0.6 });
    s.noise({ t: 0.01, dur: 0.09, peak: 0.18, type: 'bandpass', f: 700, f2: 1300, q: 3 });
    thump(s, 0, 90, 50, 0.05, 0.18);
  } },
  // Same rhythm, different resonators. Shan on the laminate, and the
  // Courier on the train glass. Keep the dull knuckle below both hits.
  table_tap: { g: .41, sp: .37, fn: s => {
    s.tone({ f: 256, f2: 196, dur: .078, peak: .54, w: 'triangle' });
    s.tone({ f: 548, dur: .058, peak: .33 });
    s.noise({ dur:.019, peak:.38, type:'bandpass', f:1640, q:1.65 });
  } },
  pane_tap: { g: .36, sp: .25, fn: s => {
    s.tone({ f: 256, f2: 196, dur: .071, peak: .46, w: 'triangle' });
    s.tone({ f: 841, f2: 829, dur: .168, peak: .36 });
    s.tone({ f: 2154, dur:.11, peak: .14 });
    s.noise({ dur:.016, peak:.34, type:'bandpass', f:2180, q:1.61 });
  } },
  step_wood: { g: 0.24, sp: 1.5, fn: (s) => {
    s.tone({ f: rand(170, 200), f2: 130, dur: 0.09, peak: 0.35, w: 'triangle' });
    s.noise({ dur: 0.04, peak: 0.25, type: 'bandpass', f: 1200, q: 3 });
    if (chance(0.25)) s.noise({ t: 0.03, dur: 0.12, peak: 0.06, type: 'bandpass', f: 600, f2: 900, q: 10 }); // creak
  } },
  // A short, low drum under the tread, then the weave pulls at its ties.
  'canvas-give': { g: .39, sp: .9, ref: 4.4, fn: s => {
    thump(s, .001, rand(139, 163), 76, .105, .56);
    s.noise({ dur: .058, a: .005, peak: .49, f: 1370, f2: 520, q: 1.16 });
    s.noise({ t: .022, dur: .143, a: .023, peak: .38, color: 'p', f: 830, f2: 1640, f3: 760, q: .83 });
    s.noise({ t: .039, dur: .101, a: .018, peak: .17, f: 470, f2: 850, f3: 570, q: 6.4 });
  } },
  step_metal: { g: 0.17, sp: 1.5, fn: (s) => {
    s.ring({ f: rand(380, 460), r: [1, 2.71, 4.3], dur: 0.22, peak: 0.12 });
    s.noise({ dur: 0.03, peak: 0.25, type: 'highpass', f: 3000 });
    thump(s, 0, 110, 60, 0.06, 0.2);
  } },
  step_tile: { g: 0.22, sp: 1.5, fn: (s) => {
    s.noise({ dur: 0.045, peak: 0.35, type: 'bandpass', f: rand(2600, 3400), q: 1.6 });
    thump(s, 0, 120, 70, 0.05, 0.2);
  } },
  step_dirt: { g: 0.22, sp: 1.5, fn: (s) => {
    s.noise({ dur: 0.1, a: 0.006, peak: 0.3, type: 'lowpass', f: rand(700, 1000), q: 0.6 });
    thump(s, 0, 80, 48, 0.07, 0.25);
  } },
  jump: { g: 0.32, sp: 1, fn: (s) => {
    whoosh(s, 0, 400, 1500, 900, 0.2, 0.18, 1.5);
    thump(s, 0, 85, 50, 0.08, 0.3);
    s.noise({ dur: 0.04, peak: 0.12, type: 'bandpass', f: 2000, q: 1 });
  } },
  land: { g: 0.33, sp: 1, fn: (s) => {
    thump(s, 0, 115, 45, 0.15, 0.6);
    s.noise({ dur: 0.11, peak: 0.3, type: 'lowpass', f: 1100, q: 0.6 });
    s.noise({ t: 0.01, dur: 0.05, peak: 0.12, type: 'highpass', f: 3500 });
  } },
  land_heavy: { g: 0.85, sp: 0.8, duck: 0.35, fn: (s) => {
    thump(s, 0, 75, 28, 0.45, 1);
    s.noise({ dur: 0.4, peak: 0.55, color: 'b', type: 'lowpass', f: 1600, f2: 250, q: 0.7 });
    transient(s, 0, 0.3, 1800);
    debris(s, 0.04, 4, 0.12);
  } },
  wall_crack: { g: 0.7, sp: 1, ref: 8, fn: (s) => {
    transient(s, 0, 0.6, 1400);
    debris(s, 0.03, 6, 0.16);
  } },
  wall_fall: { g: 0.95, sp: 0.6, ref: 14, duck: 0.4, fn: (s) => {
    thump(s, 0, 70, 26, 0.7, 1);
    s.noise({ dur: 1.4, a: 0.05, peak: 0.6, color: 'b', type: 'lowpass', f: 1400, f2: 180, q: 0.7 });
    debris(s, 0.1, 12, 0.2);
  } },
  blast: { g: 1, sp: 0.5, ref: 30, duck: 0.7, fn: (s) => {
    transient(s, 0, 0.9, 1200);
    thump(s, 0, 90, 24, 0.9, 1);
    s.noise({ dur: 1.1, a: 0.004, peak: 0.9, color: 'b', type: 'lowpass', f: 2600, f2: 140, q: 0.6 });
    s.noise({ t: 0.06, dur: 2.6, a: 0.1, peak: 0.35, color: 'b', type: 'lowpass', f: 420, f2: 70, q: 0.7 });
    debris(s, 0.25, 10, 0.12);
  } },
  // concrete and the iron in it, bending: low, uneven, a little like an animal
  // much water, let go far up a drain: a deep rumble that grows for three seconds until it is there; and then it goes by, and thins out
  water_comes: { g: 1.1, sp: 0.4, ref: 24, duck: 0.2, fn: (s) => {
    s.noise({ dur: 3.6, a: 3, peak: 1, color: 'b', type: 'lowpass', f: 90, f2: 420, q: 0.8 });
    s.noise({ dur: 3.5, a: 3.1, peak: 0.3, color: 'p', type: 'bandpass', f: 420, f2: 1500, q: 0.6 });
    for (let i = 0; i < 9; i++) s.noise({ t: 0.5 + i * 0.32, dur: 0.22, a: 0.08, peak: 0.03 + i * 0.03, color: 'b', type: 'lowpass', f: rand(120, 260), q: 3 });
  } },
  water_runs: { g: 1.1, sp: 0.6, ref: 22, duck: 0.35, fn: (s) => {
    thump(s, 0, 70, 30, 0.5, 0.8);
    s.noise({ dur: 3.8, a: 0.12, peak: 0.9, color: 'b', type: 'lowpass', f: 1300, f2: 240, q: 0.6 });
    s.noise({ dur: 3.2, a: 0.5, peak: 0.42, color: 'p', type: 'bandpass', f: 2600, f2: 900, q: 0.5 });
    for (let i = 0; i < 12; i++) s.noise({ t: 0.4 + i * 0.24, dur: 0.12, a: 0.02, peak: rand(0.06, 0.2), type: 'bandpass', f: rand(700, 2400), q: 1.6 });
  } },
  groan: { g: 0.7, sp: 1.5, ref: 12, fn: (s) => {
    s.noise({ dur: 0.9, a: 0.15, peak: 0.5, color: 'b', type: 'bandpass', f: rand(150, 210), f2: rand(90, 120), q: 9 });
    s.noise({ t: 0.12, dur: 0.7, a: 0.2, peak: 0.28, type: 'bandpass', f: rand(380, 460), f2: rand(290, 330), q: 14 });
    for (let i = 0; i < 5; i++) s.noise({ t: rand(0.1, 0.85), dur: 0.018, peak: rand(0.1, 0.25), type: 'bandpass', f: rand(900, 2200), q: 2 });
  } },
  // a steel post breaks: one hard crack over the whole street, the post ringing after it, and quiet before the next (0.4 s) so that they can be counted
  steel_snap: { g: 1.3, sp: 1, ref: 35, duck: 0.35, fn: (s) => {
    transient(s, 0, 1, 3200);
    s.noise({ dur: 0.05, peak: 0.9, type: 'highpass', f: 1800, q: 0.7 });
    thump(s, 0, 150, 55, 0.16, 0.9);
    s.ring({ t: 0.004, f: rand(390, 430), r: [1, 2.32, 4.25, 6.63], dur: 0.28, peak: 0.3 });
    s.noise({ t: 0.03, dur: 0.18, peak: 0.25, type: 'bandpass', f: 1700, f2: 700, q: 5 });
  } },
  // (they have to be told apart with the eyes shut: air, a dull touch, a rising shimmer, one drop)
  duel_breath: { g: 0.6, sp: 1.5, ref: 8, fn: (s) => { for (const [f, p] of [[620, 0.5], [1480, 0.35], [2750, 0.2]] as const) s.noise({ dur: 0.6, a: 0.1, peak: p, type: 'bandpass', f, f2: f * 0.88, q: 3 }); } },
  duel_touch: { g: 0.5, sp: 1.5, ref: 8, fn: (s) => { s.noise({ dur: 0.04, peak: 0.3, type: 'lowpass', f: 900, q: 0.7 }); s.ring({ f: 2650, r: [1, 2.76], dur: 0.5, peak: 0.12 }); } },
  duel_roll: { g: 0.5, sp: 1.5, ref: 8, fn: (s) => { s.noise({ dur: 0.6, a: 0.3, peak: 0.25, type: 'bandpass', f: 3200, f2: 7600, q: 9 }); s.ring({ t: 0.35, f: 4100, r: [1, 1.51], dur: 0.6, peak: 0.08 }); } },
  duel_point: { g: 0.5, sp: 1.5, ref: 8, fn: (s) => { s.ring({ f: 1900, r: [1, 1.9], dur: 0.12, peak: 0.3 }); s.noise({ dur: 0.012, peak: 0.25, type: 'highpass', f: 4000, q: 0.7 }); } },
  block_fall: { g: 0.8, sp: 1, ref: 12, duck: 0.2, fn: (s) => {
    thump(s, 0, 85, 34, 0.35, 0.9);
    s.noise({ dur: 0.3, peak: 0.5, color: 'b', type: 'lowpass', f: 1900, f2: 260, q: 0.7 });
    debris(s, 0.05, 5, 0.15);
  } },
  rubble: { g: 0.4, sp: 3, ref: 8, fn: (s) => {
    for (let i = 0; i < 6; i++) s.noise({ t: rand(0, 0.4), dur: rand(0.012, 0.04), peak: rand(0.12, 0.4), type: 'bandpass', f: rand(700, 3200), q: 3 });
    s.noise({ dur: 0.45, a: 0.08, peak: 0.12, type: 'bandpass', f: 1500, q: 0.8 });
  } },
  tower_fall: { g: 1, sp: 0.3, ref: 60, duck: 0.6, fn: (s) => {
    thump(s, 0, 48, 20, 2.4, 1);
    s.noise({ dur: 5, a: 0.6, peak: 0.7, color: 'b', type: 'lowpass', f: 900, f2: 90, q: 0.7 });
    debris(s, 0.5, 20, 0.2);
  } },
  dodge: { g: 0.85, sp: 1.2, fn: (s) => {
    whoosh(s, 0, 300, 1900, 600, 0.26, 0.4, 1.8);
    s.noise({ t: 0.02, dur: 0.16, peak: 0.1, type: 'lowpass', f: 500, q: 0.7 });
  } },
  slide: { g: 0.5, sp: 1, fn: (s) => {
    s.noise({ dur: 0.5, a: 0.03, peak: 0.35, type: 'lowpass', f: 1400, f2: 450, q: 1 });
    const n = s.noise({ dur: 0.45, a: 0.03, peak: 0.12, type: 'bandpass', f: 2600, q: 2 });
    s.lfo(n.frequency, 17, 700, 0, 0.45, 'square'); // gravel chatter
  } },

  // ---- traversal
  grapple_fire: { g: 0.4, sp: 0.8, fn: (s) => {
    click(s, 0, 3500, 0.5, 0.02);
    s.tone({ f: 2200, dur: 0.015, peak: 0.12, w: 'square' });
    s.noise({ t: 0.01, dur: 0.32, a: 0.02, peak: 0.25, type: 'bandpass', f: 2000, f2: 5200, q: 4 });
    s.tone({ t: 0.01, f: 620, f2: 1500, dur: 0.28, peak: 0.04, w: 'sawtooth' });
    thump(s, 0, 140, 70, 0.07, 0.3);
  } },
  grapple_hit: { g: 0.35, sp: 1, fn: (s) => {
    transient(s, 0, 0.4, 2200);
    s.ring({ f: rand(850, 950), r: [1, 2.3, 3.9], dur: 0.4, peak: 0.18 });
    thump(s, 0, 150, 70, 0.1, 0.4);
  } },
  grapple_zip: { g: 0.9, sp: 0.5, fn: (s) => {
    s.tone({ f: 300, f2: 950, dur: 0.5, a: 0.04, peak: 0.07, w: 'sawtooth' });
    s.noise({ dur: 0.5, a: 0.06, peak: 0.35, color: 'p', type: 'bandpass', f: 900, f2: 4200, q: 2.2 });
  } },
  grapple_release: { g: 0.5, sp: 1, fn: (s) => {
    // Pawl opens, then the line pays back through the guide.
    click(s, 0, 4200, .42, .022);
    s.ring({ f: rand(1400, 1700), r: [1, 2.67], dur: .083, peak: .065 });
    s.noise({ t: .01, dur: .18, a: .022, peak: .26, f: 3000, f2: 870, q: .89, lin: true });
  } },
  deck_strike: { g: .78, sp: 1.25, ref: 7, fn: s => {
    // Boot rubber stops first, then the panel bows between the ribs.
    // The other foot takes less weight and lands a fraction later.
    const other = rand(.032, .067), panel = rand(167, 186);
    s.noise({ dur: .086, peak: .52, f: 1500, f2: 390, q: .75, type: 'lowpass' });
    thump(s, .003, 139, 50, .185, .63);
    s.ring({ t: .006, f: panel, r: [1, 1.72, 2.85, 4.1], dur: .29, peak: .143, tilt: 1.18 });
    s.noise({ t: other, dur: .079, peak: .39, f: 2250, f2: 540, q: .94 });
    thump(s, other, 178, 67, .13, .31);
    s.ring({ t: other, f: panel, r: [1, 2.85], dur: .19, peak: .074 });
  } },
  rail_pipe: { g: .79, sp: 1.5, ref: 6, fn: s => {
    // Cloth against the pipe, the post ringing down into its socket,
    // then the much shorter knock as the nearby joint takes the load.
    s.noise({ dur: .086, peak: .62, f: 1850, f2: 470, q: .8, type: 'lowpass' });
    thump(s, .004, 177, 59, .16, .62);
    s.ring({ t: .006, f: rand(215, 245), r: [1, 2.82, 5.31, 9.22], dur: .41, peak: .154, tilt: 1.15 });
    const joint = rand(.027, .048);
    click(s, joint, 1720, .28, .028);
    s.ring({ t: joint, f: rand(720, 880), r: [1, 2.76], dur: .12, peak: .076 });
  } },
  rail_chain: { g: .77, sp: 1.8, ref: 6, fn: s => {
    // Weight comes on one link and runs out into the neighbours.
    thump(s, .002, 164, 52, .14, .54);
    s.noise({ dur: .095, peak: .55, f: 1670, f2: 490, q: .82, type: 'lowpass' });
    let t = .008;
    for (let i = 0; i < 6; i++) {
      const load = 1 / (1 + .55 * i);
      click(s, t, rand(1800, 3750), .48 * load, .019);
      s.ring({ t, f: rand(760, 1430), r: [1, 2.66, 4.13], dur: .116, peak: .139 * load });
      t += rand(.019, .036) + .009 * i;
    }
  } },
  line_catch: { g: .81, sp: 1.6, ref: 7, fn: s => {
    // The hook loads first. Weight reaches the deck through the rail,
    // and the last stretch of cable vibrates against the ferrule.
    transient(s, 0, .43, 2000);
    s.ring({ f: rand(870, 1020), r: [1, 2.72, 4.45], dur: .15, peak: .105 });
    thump(s, .009, rand(128, 162), 46, .24, .65);
    s.noise({ t: .012, dur: .16, a: .012, peak: .42, color: 'p', f: 920, f2: 350, q: .8 });
    s.ring({ t: .016, f: rand(195, 236), r: [1, 2.05, 3.21], dur: .38, peak: .115, tilt: 1.2 });
    click(s, rand(.048, .085), 1800, .23, .033);
  } },
  umbrella_open: { g: 0.6, sp: 0.8, fn: (s) => {
    s.noise({ dur: 0.3, a: 0.02, peak: 0.5, color: 'p', type: 'lowpass', f: 400, f2: 2800, f3: 700, sw: 0.25, q: 1.2 });
    thump(s, 0.03, 210, 120, 0.12, 0.35);
    click(s, 0.0, 2600, 0.2, 0.015);
    click(s, 0.05, 3000, 0.15, 0.015);
  } },
  umbrella_close: { g: 0.55, sp: 0.8, fn: (s) => {
    s.noise({ dur: 0.2, a: 0.01, peak: 0.35, color: 'p', type: 'lowpass', f: 2200, f2: 400, q: 1 });
    click(s, 0.15, 2400, 0.25, 0.02);
  } },
  'umbrella-fold': { g: .61, sp: .49, ref: 5.2, fn: s => {
    click(s, .061, 3420, .149, .017);
    s.noise({ t: .086, dur: .31, a: .08, peak: .278, color: 'p', type: 'lowpass', f: 3850, f2: 510, q: .86 });
    for (const t of [.241,.331,.37]) click(s,t,rand(1350,3270),.09,.022);
    thump(s,.375,185,83,.115,.204);
  } },
  'umbrella-belt': { g: .46, sp: .77, ref: 4.8, fn: s => {
    s.noise({ t: .02, dur: .25, a: .08, peak: .107, color: 'b', type: 'bandpass', f: 2490, f2: 870, q: .93 });
    click(s,.119,1740,.102,.02);
    thump(s,.124,369,152,.074,.159);
  } },
  // Rubbing along the wooden channel. The brass at the mouth and the
  // exposed steel answer only when the tip has cleared the scabbard.
  jian_slide: { g: .54, sp: .61, ref: 5.6, fn: s => {
    click(s,0,1340,.15,.033);
    s.noise({ dur: .23, a: .077, peak: .27, color: 'p', type: 'bandpass', f: 840, f2: 2770, f3: 1780, sw: .58, q: 1.35 });
    s.noise({ t: .012, dur: .21, a: .093, peak: .088, type: 'bandpass', f: 1860, f2: 4130, q: 3.8 });
  } },
  jian_free: { g: .48, sp: .53, ref: 5.6, fn: s => {
    click(s,0,3020,.11,.017);
    s.ring({ f: rand(1075,1120), r: [1,2.36,4.18], dur: .163, peak: .079, tilt: .98 });
    s.noise({ t: .013, dur: .094, a: .021, peak: .104, color: 'p', f: 2630, f2: 560, q: .89 });
  } },
  'umbrella-strain': { g: .58, sp: 1.16, ref: 4.5, fn: s => {
    s.noise({ dur: .49, a: .068, color: 'b', type: 'bandpass', f: 310, f2: 177, f3: 278, sw: .32, peak: .173, q: 1.1 });
    thump(s, .114, 147, 83, .11, .137);
    for (const t of [.088, .16, .218, .331]) {
      s.noise({ t, dur: rand(.068, .116), a: .009, color: 'p', type: 'bandpass', f: rand(1102, 1949), f2: 686, peak: .118, q: .85 });
    }
  } },
  'umbrella-rain': { g: .39, sp: 2.1, ref: 4.2, fn: s => {
    // The same membrane, struck closer to or further from a rib.
    for (const t of [0, rand(.023, .068), rand(.073, .133)]) {
      const f = rand(289, 567);
      s.noise({ t, dur: rand(.021, .041), a: .001, type: 'bandpass', f: f * 4, f2: f, q: 1.2, peak: rand(.036, .101) });
      s.ring({ t, f, r: [1, 1.61, 2.39], dur: .072, peak: rand(.008, .035) });
    }
  } },
  glide_loop_start: { g: 0.8, sp: 0.6, fn: (s) => {
    whoosh(s, 0, 350, 1300, 800, 0.7, 0.3, 1.2);
    s.noise({ t: 0.05, dur: 0.5, a: 0.1, peak: 0.08, type: 'bandpass', f: 600, q: 2 });
  } },
  // a flock of pigeons goes up: many wings clap at once, quick and then thinning out, over a soft rush of air
  wings: { g: 1.6, sp: 2, ref: 8, fn: (s) => {
    for (let bird = 0; bird < 4; bird++) {
      const from = rand(0, 0.28), beat = rand(0.085, 0.115), f = rand(700, 1300);
      for (let i = 0; i < 7; i++) { const t = from + i * beat * (1 + i * 0.03), k = (1 - i / 9) * rand(0.6, 1); s.noise({ t, dur: 0.05, a: 0.008, peak: 0.34 * k, color: 'p', type: 'bandpass', f: f * rand(0.9, 1.1), f2: f * 0.6, q: 0.9 }); if (i < 3) click(s, t, f * 2.4, 0.07 * k, 0.012); }
    }
    whoosh(s, 0, 350, 900, 500, 1.1, 0.16, 0.8);
  } },
  // a thumb on a bicycle's bell: two quick rings, a small bright cup with a rattle in it
  /** many small claws going by, and one of them has something to say */
  rats: { g: 0.9, sp: 1.5, ref: 6, fn: (s) => {
    for (let i = 0; i < 16; i++) click(s, rand(0, 0.55), rand(2600, 5200), rand(0.06, 0.2), 0.006);
    if (Math.random() < 0.6) { const t = rand(0, 0.4), f = rand(3300, 4600); s.tone({ t, f, f2: f * rand(0.75, 1.25), dur: rand(0.05, 0.1), a: 0.008, peak: 0.07 }); }
  } },
  /** iron on iron over stone: a stove on a handcart */
  cart: { g: 1.1, sp: 2, ref: 9, fn: (s) => {
    thump(s, 0, 120, 60, 0.12, 0.6); thump(s, 0.16, 150, 70, 0.1, 0.45);
    for (let i = 0; i < 5; i++) { const t = rand(0, 0.3), f = rand(900, 2100); s.tone({ t, f, f2: f * 0.97, dur: rand(0.05, 0.14), a: 0.002, peak: 0.12, w: 'triangle' }); click(s, t, rand(1800, 3600), 0.25, 0.01); }
    s.noise({ dur: 0.34, a: 0.03, peak: 0.16, type: 'lowpass', f: 520, q: 0.6 });
  } },
  /** a string of them, one after the other and then all at once */
  crackers: { g: 1, sp: 1, ref: 14, duck: 0.4, fn: (s) => {
    for (let i = 0, t = 0; i < 34; i++, t += rand(0.015, 0.075)) { s.noise({ t, dur: rand(0.02, 0.045), peak: rand(0.35, 0.9), type: 'highpass', f: rand(700, 1700), q: 0.5 }); if (i % 4 === 0) thump(s, t, 190, 70, 0.07, 0.4); }
    s.hold(2);
  } },
  squeal: { g: 1, sp: 0.8, ref: 10, fn: (s) => {
    for (const [t, f] of [[0, 3600], [0.11, 4300], [0.2, 3100]] as const) s.tone({ t, f, f2: f * 0.72, dur: 0.1, a: 0.01, peak: 0.14, w: 'triangle' });
  } },
  bike_bell: { g: 0.5, sp: 0.6, ref: 8, fn: (s) => {
    const f = rand(2350, 2550);
    for (const t of [0, 0.2]) for (let i = 0; i < 4; i++) { const u = t + i * 0.032; s.tone({ t: u, f, dur: 0.4, peak: 0.16 }); s.tone({ t: u, f: f * 1.505, dur: 0.22, peak: 0.07 }); click(s, u, f * 1.8, 0.05, 0.008); }
  } },
  wind_rush: { g: 0.6, sp: 0.6, ref: 12, fn: (s) => {
    whoosh(s, 0, 200, 2200, 700, 1.1, 0.6, 1);
    s.noise({ dur: 1.0, a: 0.3, peak: 0.25, color: 'b', type: 'lowpass', f: 300, q: 0.7 });
  } },

  // ---- melee
  // The three recorded layers have short procedural stand-ins while
  // loading. The sleeve, body and blade resonance sound on every swing.
  blade_air: { g: .54, sp: 1.3, fn: s => {
    s.noise({ dur: .12, a: .028, peak: .28, f: 1400, f2: 3300, f3: 950, q: .8, lin: true });
  } },
  blade_cut: { g: .49, sp: 1.8, fn: s => {
    transient(s, 0, .4, 1400);
    s.noise({ dur: .085, a: .007, peak: .46, type: 'bandpass', f: rand(1100, 1800), f2: 390, q: .8 });
    crackle(s, .004, .06, .25, 1800);
  } },
  blade_clash: { g: .65, sp: 1, fn: s => {
    transient(s, 0, .44, 2900);
    s.ring({ f: rand(920, 1180), r: [1, 2.76, 4.07], dur: .34, peak: .1 });
  } },
  jian_swing: { g: .82, sp: 1.2, fn: s => {
    // Loose cloth first, then the short rush of air near the tip.
    const length = rand(.16, .21);
    s.noise({ dur: length, a: .042, peak: .38, color: 'p', type: 'bandpass', f: 280, f2: 975, f3: 320, q: .62, lin: true });
    s.noise({ t: .035, dur: length * .68, a: .038, peak: .22, type: 'bandpass', f: 740, f2: rand(1700, 2500), f3: 830, q: .82, lin: true });
    s.noise({ t: .058, dur: .085, a: .026, peak: .046, type: 'highpass', f: 3700 });
  } },
  jian_hit: { g: .55, sp: 1.5, duck: .15, fn: s => {
    // Cloth and body choke the steel almost at once.
    thump(s, 0, rand(155, 195), 59, .13, .64);
    s.noise({ dur: .1, peak: .47, type: 'bandpass', f: 760, f2: 440, q: .8 });
    s.noise({ t: .012, dur: .12, a: .012, peak: .15, color: 'p', type: 'bandpass', f: 2400, f2: 920, q: .82 });
  } },
  jian_heavy: { g: .76, sp: 1, duck: .31, fn: s => {
    transient(s, 0, .54, 1500);
    thump(s, .004, 132, 42, .28, .89);
    s.noise({ dur: .15, a: .008, peak: .56, type: 'lowpass', f: 1200, f2: 360, q: .9 });
    crackle(s, .015, .17, .17, 1400);
    s.ring({ t: .01, f: rand(710, 825), r: [1, 2.76, 4.07], dur: .19, peak: .064 });
  } },
  guandao_swing: { g: 0.7, sp: 1.5, fn: (s) => {
    whoosh(s, 0, 250, 1500, 450, 0.42, 0.55, 1.5);
    s.noise({ dur: 0.4, a: 0.15, peak: 0.2, color: 'b', type: 'lowpass', f: 320, q: 0.7 });
  } },
  guandao_hit: { g: 0.6, sp: 1.2, duck: 0.3, fn: (s) => {
    transient(s, 0, 0.6, 1600);
    s.ring({ f: rand(660, 740), r: [1, 2.4, 3.6], dur: 0.55, peak: 0.16 });
    thump(s, 0, 115, 38, 0.32, 0.95);
    s.noise({ dur: 0.16, peak: 0.4, color: 'p', type: 'bandpass', f: 420, q: 0.9 }); // crunch
  } },
  guandao_hook: { g: 0.65, sp: 1, fn: (s) => {
    s.noise({ dur: 0.32, a: 0.01, peak: 0.3, type: 'bandpass', f: 3200, f2: 1700, q: 8 });
    s.ring({ f: 1500, r: [1, 1.52], dur: 0.25, peak: 0.1 });
    thump(s, 0.12, 120, 55, 0.18, 0.5);
    whoosh(s, 0.1, 300, 1200, 500, 0.25, 0.25, 1.5);
  } },
  ropedart_swing: { g: 0.85, sp: 1.5, fn: (s) => {
    const n = s.noise({ dur: 0.35, a: 0.05, peak: 0.35, color: 'p', type: 'bandpass', f: 900, f2: 1700, q: 2 });
    s.lfo(n.frequency, 16, 500, 0, 0.35, 'triangle'); // whirr
    s.tone({ f: 1400, f2: 1950, dur: 0.3, a: 0.05, peak: 0.03 });
  } },
  ropedart_hit: { g: 0.4, sp: 1.5, fn: (s) => {
    transient(s, 0, 0.45, 3000);
    s.ring({ f: rand(2100, 2300), r: [1, 2.9], dur: 0.25, peak: 0.12 });
    thump(s, 0, 140, 70, 0.09, 0.4);
  } },
  parry: { g: 0.65, sp: 0.8, duck: 0.3, fn: (s) => {
    transient(s, 0, 0.7, 2500);
    s.ring({ f: rand(1080, 1180), r: [1, 2.53, 3.9, 5.2], dur: .31, peak: .116, tilt: .5 });
    crackle(s, 0, 0.18, 0.4, 5000);
    thump(s, 0, 160, 80, 0.1, 0.45);
    whoosh(s, 0.04, 2500, 900, 400, 0.5, 0.08, 1); // slowed-time tail
  } },
  block: { g: 0.65, sp: 1, fn: (s) => {
    s.ring({ f: rand(480, 540), r: [1, 2.1], dur: 0.28, peak: 0.14 });
    thump(s, 0, 145, 65, 0.12, 0.55);
    s.noise({ dur: 0.08, peak: 0.3, type: 'lowpass', f: 2200, q: 0.7 });
  } },
  hit_armor: { g: 0.5, sp: 1.2, fn: (s) => {
    thump(s, 0, 125, 55, 0.14, 0.6);
    s.noise({ dur: 0.07, peak: 0.35, type: 'bandpass', f: 1500, q: 1 });
    s.ring({ f: rand(540, 690), r: [1, 2.4, 3.91], dur: .145, peak: .094 });
    s.noise({ t: .023, dur: .11, a: .007, peak: .32, type: 'bandpass', f: 1900, f2: 630, q: .73 });
  } },
  blade_stone: { g:.62, sp:1.4, fixed:true, fn: s => {
    // A hard tick, followed by a longer rasp as the point skates.
    transient(s,0,.61,4520);
    thump(s,.002,246,94,.091,.36);
    s.noise({ t:.005, dur:rand(.081,.136), a:.015, peak:.41, color:'p', f:3690, f2:1110, q:1.3 });
    crackle(s,.032,.097,.16,2290);
  } },
  blade_wood: { g:.74, sp:1.6, fixed:true, fn: s => {
    // The board gives a low knock, then a few fibres break unevenly.
    thump(s,0,184,81,.113,.61);
    s.tone({ f:rand(284,358), f2:205, dur:.084, peak:.21, w:'triangle' });
    transient(s,0,.42,1260);
    for (let i=0;i<3;i++) click(s,.011+i*.017+rand(0,.009),rand(1620,3140),.32-.067*i,.021);
  } },
  // The whole panel, then metal against the keeper, then the loose
  // handle falling back onto the timber. Each has its own source time.
  'gate-stop': { g:.7, sp:.17, fixed:true, fn: s => {
    thump(s,0,176,74,.175,.68);
    s.noise({ dur:.094, peak:.52, type:'bandpass', f:1420, f2:462, q:1.3 });
    s.ring({ t:.009, f:172, r:[1,2.49,4.87], dur:.146, peak:.22 });
  } },
  'gate-bolt': { g:.65, sp:.16, fixed:true, fn: s => {
    click(s,0,2640,.73,.022);
    s.noise({ dur:.041, peak:.68, type:'bandpass', f:560, f2:1860, q:2 });
    click(s,rand(.013,.027),1420,.46,.027);
    s.ring({ t:.004, f:557, r:[1,2.84,5.32], dur:.197, peak:.168, tilt:.86 });
  } },
  'gate-knocker': { g:.5, sp:.08, fixed:true, fn: s => {
    thump(s,0,282,174,.058,.38);
    click(s,0,3180,.44,.018);
    s.ring({ f:816, r:[1,1.81,3.79], dur:.38, peak:.114, tilt:.81 });
  } },
  'gate-settle': { g:.17, sp:.08, fixed:true, fn: s => {
    click(s,0,2770,.38,.015);
    s.ring({ f:799, r:[1,1.81,3.79], dur:.19, peak:.091, tilt:.91 });
  } },
  blade_post: { g:.74, sp:.08, fixed:true, fn: s => {
    // A short bright shell and the double knock of its swivel.
    transient(s,0,.57,4020);
    s.ring({ f:718, r:[1,1.36,2.77,4.63], dur:.39, peak:.176, tilt:.87 });
    thump(s,.003,244,126,.103,.29);
    const play = rand(.019,.034);
    click(s,play,2180,.37,.012);
    s.ring({ t:play, f:386, r:[1,3.32], dur:.19, peak:.081 });
    click(s,play+rand(.023,.042),1410,.21,.018);
  } },
  blade_rail: { g:.81, sp:.12, fixed:true, fn: s => {
    // The lower pipe mode outlives the scrape. Then the nearest joint
    // starts up, with the same hollow body as a shoulder hitting it.
    transient(s,0,.54,3460);
    s.ring({ f:238, r:[1,2.82,5.31,9.22], dur:.64, peak:.22, tilt:.84 });
    s.noise({ t:.002, dur:.081, a:.013, peak:.34, type:'bandpass', f:3410, f2:1100, q:1.43 });
    const joint = rand(.025,.04);
    thump(s,joint,183,66,.12,.44);
    s.ring({ t:joint, f:837, r:[1,2.76], dur:.166, peak:.094 });
  } },
  hit_metal: { g: 0.7, sp: 1.2, fixed:true, fn: (s) => {
    transient(s, 0, 0.5, 3000);
    s.ring({ f: rand(1050, 1150), r: [1, 2.76, 5.4], dur: 0.65, peak: 0.17 });
    if (chance(0.3)) s.tone({ t: 0.02, f: 3800, f2: 1900, dur: 0.25, peak: 0.03 }); // ricochet
  } },
  crit: { g: 0.75, sp: 0.6, duck: 0.25, fn: (s) => {
    // A grip giving out. The brief double crack can still be picked
    // out over a sword hit, even on speakers with very little bass.
    transient(s, 0, .46, 2800);
    thump(s, .004, 152, 41, .29, .82);
    s.noise({ t: .007, dur: .17, a: .01, peak: .57, f: 1350, f2: 360, q: .81 });
    const off = rand(.038, .064);
    transient(s, off, .31, 1900);
    s.ring({ t: off, f: rand(1110, 1270), r: [1, 2.74, 4.62], dur: .23, peak: .104 });
  } },

  // ---- ranged
  crossbow_shot: { g: 0.55, sp: 1, fn: (s) => {
    s.tone({ f: 240, f2: 85, dur: 0.14, peak: 0.45, w: 'triangle' }); // string twang
    click(s, 0, 3800, 0.45, 0.025);
    s.noise({ t: 0.01, dur: 0.28, a: 0.01, peak: 0.2, type: 'bandpass', f: 2600, f2: 1100, q: 3 }); // bolt
    s.tone({ f: 330, f2: 250, dur: 0.05, peak: 0.2, w: 'triangle' }); // wood knock
  } },
  crossbow_charge: { g: 0.8, sp: 0.4, fn: (s) => {
    s.tone({ f: 280, f2: 950, dur: 0.55, a: 0.1, peak: 0.07, w: 'sawtooth' });
    s.tone({ f: 560, f2: 1900, dur: 0.55, a: 0.1, peak: 0.04, w: 'square', det: 7 });
    crackle(s, 0.2, 0.35, 0.15, 4000);
  } },
  crossbow_chain: { g: 0.65, sp: 1.5, fn: (s) => {
    zap(s, 0, rand(160, 220), 90, 0.26, 0.12);
    crackle(s, 0, 0.25, 0.4, 3000);
    s.noise({ dur: 0.02, peak: 0.4, type: 'highpass', f: 5000 });
  } },
  crossbow_reload: { g: 0.55, sp: 0.6, fn: (s) => {
    for (let i = 0; i < 3; i++) click(s, i * 0.065, rand(2600, 3400), 0.35, 0.02);
    s.noise({ t: 0.05, dur: 0.15, peak: 0.08, type: 'bandpass', f: 1800, f2: 3000, q: 3 });
    s.tone({ t: 0.24, f: 300, f2: 180, dur: 0.07, peak: 0.35, w: 'triangle' });
    click(s, 0.24, 2000, 0.4, 0.03);
  } },
  firework_launch: { g: 0.55, sp: 1, fn: (s) => {
    s.noise({ dur: 0.45, a: 0.05, peak: 0.2, type: 'highpass', f: 2500, f2: 5000, q: 0.7 }); // fuse hiss
    thump(s, 0, 95, 45, 0.18, 0.7);
    whoosh(s, 0.02, 600, 2600, 1800, 0.4, 0.4, 1.4);
    crackle(s, 0, 0.3, 0.2);
  } },
  firework_whistle: { g: 0.6, sp: 1.5, ref: 10, fn: (s) => {
    const o = s.tone({ f: 900, f2: 2700, dur: 1.0, a: 0.05, peak: 0.12 });
    s.lfo(o.frequency, 9, 40, 0, 1.0);
    s.noise({ dur: 1.0, a: 0.05, peak: 0.08, type: 'bandpass', f: 1000, f2: 2900, q: 6 });
  } },
  firework_burst: { g: 0.9, sp: 1.2, ref: 14, duck: 0.4, fn: (s) => {
    s.noise({ dur: 0.07, peak: 1, type: 'highpass', f: 900, q: 0.5 }); // crack
    thump(s, 0, 72, 28, 0.9, 0.9); // boom
    s.noise({ dur: 0.8, a: 0.01, peak: 0.45, color: 'b', type: 'lowpass', f: 260, q: 0.6 });
    crackle(s, 0.12, 1.6, 0.5, 2500); // glitter tail
    s.hold(1.9);
  } },
  thunder_shot: { g: 0.6, sp: 1, duck: 0.35, fn: (s) => {
    s.noise({ dur: 0.05, peak: 0.9, type: 'highpass', f: 1500 });
    zap(s, 0, 900, 70, 0.35, 0.15);
    thump(s, 0, 110, 35, 0.4, 0.9);
    crackle(s, 0.02, 0.4, 0.35, 2000);
  } },
  thunder_crack: { g: 0.7, sp: 1, ref: 10, duck: 0.45, fn: (s) => {
    crackle(s, 0, 0.35, 0.9, 1500);
    s.noise({ dur: 0.06, peak: 0.9, type: 'highpass', f: 2000 });
    thump(s, 0.02, 65, 26, 1.1, 0.9);
    s.noise({ t: 0.05, dur: 1.4, a: 0.1, peak: 0.4, color: 'b', type: 'lowpass', f: 400, f2: 120, q: 0.6 });
  } },
  dry_fire: { g: 0.5, sp: 1, ui: false, fn: (s) => {
    click(s, 0, 4200, 0.4, 0.015);
    s.tone({ f: 1800, dur: 0.012, peak: 0.1, w: 'square' });
    click(s, 0.05, 2600, 0.2, 0.015);
  } },
  weapon_swap: { g: 1.0, sp: 1, fn: (s) => {
    s.noise({ dur: 0.26, a: 0.03, peak: 0.25, type: 'bandpass', f: 2800, f2: 6200, q: 4 }); // shing
    s.ring({ t: 0.18, f: 2200, r: [1, 2.7], dur: 0.3, peak: 0.07 });
    s.noise({ dur: 0.1, peak: 0.1, type: 'lowpass', f: 700 });
  } },
  holster: { g: 0.5, sp: 1, fn: (s) => {
    s.noise({ dur: 0.12, a: 0.01, peak: 0.3, type: 'lowpass', f: 800, q: 0.8 });
    click(s, 0.09, 2200, 0.3, 0.025);
    thump(s, 0.09, 140, 80, 0.06, 0.25);
  } },

  // ---- enemies
  enemy_alert: { g: 0.6, sp: 0.5, ref: 8, fn: (s) => {
    s.fm({ f: 880, ratio: 2, idx: 1.5, dur: 0.09, peak: 0.12, w: 'square' });
    s.fm({ t: 0.09, f: 1320, ratio: 2, idx: 1.2, dur: 0.18, peak: 0.12, w: 'square' });
    thump(s, 0, 120, 60, 0.15, 0.3);
  } },
  enemy_swing: { g: 0.75, sp: 2, fn: (s) => {
    whoosh(s, 0, 400, 2200, 800, 0.26, 0.45, 1.8);
  } },
  enemy_shot: { g: 0.4, sp: 1.5, ref: 10, fn: (s) => {
    s.noise({ dur: 0.06, peak: 0.8, type: 'highpass', f: 1200 });
    s.tone({ f: 320, f2: 80, dur: 0.1, peak: 0.25, w: 'square' });
    thump(s, 0, 100, 45, 0.12, 0.5);
    s.noise({ t: 0.03, dur: 0.3, a: 0.01, peak: 0.12, color: 'p', type: 'lowpass', f: 1500, f2: 400 });
  } },
  enemy_die: { g: 0.5, sp: 1.5, fn: (s) => {
    thump(s, 0.08, 90, 38, 0.22, 0.7);
    s.noise({ t: 0.08, dur: 0.28, peak: 0.3, color: 'b', type: 'lowpass', f: 700 });
    s.fm({ f: 620, f2: 75, ratio: 1.5, idx: 4, dur: 0.55, peak: 0.06, w: 'sawtooth' }); // cyber death warble
  } },
  body_fall: { g: .72, sp: 1.8, fn: s => {
    // Clothing slides, then a knee and shoulder take the weight in turn.
    const knee = rand(.09, .14), shoulder = knee + rand(.12, .17);
    s.noise({ dur: shoulder + .07, a: .036, peak: .37, color: 'p', f: 1800, f2: 490, q: .78, lin: true });
    thump(s, knee, 147, 64, .145, .48);
    s.noise({ t: knee, dur: .14, peak: .49, type: 'lowpass', f: 1700, f2: 340 });
    thump(s, shoulder, 108, 41, .24, .79);
    s.noise({ t: shoulder, dur: .21, peak: .53, type: 'lowpass', f: 1120, f2: 340 });
    click(s, shoulder + .039, 1570, .29, .065);
  } },
  // ---- warnings. Placeholders. Each is known by its shape and not only its pitch, starts at once, and is over
  // inside the shortest wind-up (0.5 s) so the blow itself is heard apart.
  tell_arc: { g: 1.5, sp: 0.4, ref: 9, fn: (s) => {
    // Same rising scrape for every wind-up. The grip catches first,
    // then the sleeve and the broad hiss of a blade drawn back.
    click(s, 0, rand(1100, 1500), .28, .036);
    s.noise({ dur: .25, a: .036, peak: .38, color: 'p', f: 390, f2: 970, q: .73, lin: true });
    s.noise({ t: .021, dur: .31, a: .164, peak: .26, f: 1100, f2: 4400, q: 1.1, lin: true });
    s.noise({ t: .045, dur: .26, a: .154, peak: .22, color: 'c', f: 1460, f2: 3580, q: 1.6 });
    s.ring({ t: .16, f: rand(960, 1060), r: [1, 2.84], a: .022, dur: .18, peak: .052 });
  } },
  tell_ring: { g: 1, sp: 0.3, ref: 12, fn: (s) => { // a weight lifted: low, climbing, shaking
    // (and once more at 800 Hz: a phone has no low notes, and under the music they are covered)
    for (const [peak, to] of [[0.6, s.filter('lowpass', 520, 2)], [1.4, s.filter('bandpass', 800, 1.2)]] as const) {
      const o = s.tone({ f: 58, f2: 150, dur: 0.48, a: 0.3, peak, w: 'sawtooth', to }); s.lfo(o.frequency, 18, 10, 0, 0.48);
    }
  } },
  tell_shot: { g: 2.8, sp: 0.2, ref: 14, fn: (s) => { // two clicks of the action, then the sight's whine
    click(s, 0, 2400, 0.7, 0.03); click(s, 0.09, 3300, 0.8, 0.03);
    s.tone({ t: 0.13, f: 1250, f2: 1900, dur: 0.3, a: 0.04, peak: 0.07, w: 'square' });
  } },
  tell_pull: { g: 6, sp: 0.4, ref: 11, fn: (s) => { // a rope whirled: three turns, faster
    for (const [t, d] of [[0, 0.17], [0.17, 0.14], [0.31, 0.12]]) whoosh(s, t, 500, 1300, 600, d, 0.6, 3);
  } },
  tell_leap: { g: 5.6, sp: 0.4, ref: 12, fn: (s) => { // a creak overhead
    const o = s.tone({ f: 250, f2: 390, dur: 0.4, a: 0.05, peak: 0.45, w: 'sawtooth', to: s.filter('bandpass', 980, 6) });
    s.lfo(o.frequency, 31, 45, 0, 0.4);
    click(s, 0.36, 1500, 0.35, 0.03);
  } },
  tell_dash: { g: 3.4, sp: 0.2, ref: 13, fn: (s) => { // a charge whining up, then cut off
    s.fm({ f: 300, f2: 1500, ratio: 2, idx: 2, dur: 0.42, a: 0.3, peak: 0.14, w: 'sawtooth' });
  } },
  tell_smoke: { g: 1.5, sp: 0.6, ref: 9, fn: (s) => { // a fuse
    crackle(s, 0, 0.42, 0.5, 4200);
    s.noise({ dur: 0.42, a: 0.1, peak: 0.16, type: 'highpass', f: 5200 });
  } },
  tell_mark: { g: 2.2, sp: 0, ref: 14, fn: (s) => { // a lock: three even beeps
    for (let i = 0; i < 3; i++) s.tone({ t: i * 0.14, f: 1568, dur: 0.07, peak: 0.12, w: 'square' });
  } },
  tell_call: { g: 1.4, sp: 0.4, ref: 16, fn: (s) => { // two fingers in the mouth: up, and down again
    s.tone({ f: 1500, f2: 2700, dur: 0.22, a: 0.03, peak: 0.2 }); s.tone({ t: 0.22, f: 2700, f2: 1900, dur: 0.24, a: 0.01, peak: 0.2 });
  } },
  // ---- a small thing soldered together at home: a relay's tick, a coil's hum. No whine, no even beeps: those are warnings
  box_listen: { g: 0.9, sp: 0, fn: (s) => { // 0.09 s
    click(s, 0, 2300, 0.55, 0.012);
    const coil = s.filter('bandpass', 1150, 2.2);
    s.tone({ f: 230, dur: 0.08, a: 0.012, peak: 0.34, w: 'sawtooth', to: coil }); s.tone({ f: 233, dur: 0.08, a: 0.012, peak: 0.24, w: 'square', to: coil });
  } },
  box_has: { g: 1.1, sp: 0, fn: (s) => { // the relay falls, then two notes up, the second a fifth over the first: 0.32 s
    click(s, 0, 1700, 0.9, 0.02); click(s, 0.022, 3100, 0.6, 0.014);
    const coil = s.filter('lowpass', 3400, 1);
    for (const [t, f, d] of [[0.03, 622, 0.08], [0.115, 932, 0.2]] as const) { s.tone({ t, f, dur: d, a: 0.004, peak: 0.26, w: 'triangle', to: coil }); s.tone({ t, f: f * 1.004, dur: d, a: 0.004, peak: 0.09, w: 'sawtooth', to: coil }); }
  } },
  box_lost: { g: 1, sp: 0.3, fn: (s) => { // the hum runs down and the relay lets go: 0.25 s
    const coil = s.filter('bandpass', 900, 1.2);
    s.tone({ f: 460, f2: 95, dur: 0.2, a: 0.003, peak: 0.5, w: 'sawtooth', to: coil });
    crackle(s, 0, 0.12, 0.3, 2600); click(s, 0.2, 1300, 0.7, 0.025);
  } },
  hop_beat: { g: 0.75, sp: 0, ref: 12, fn: (s) => { // the same every time, so it can be counted: a knock, a small bell
    woodblock(s, 0, 1.6, 620); thump(s, 0, 190, 120, 0.09, 0.35);
    s.ring({ f: 2637, r: [1, 2.76], dur: 0.22, peak: 0.07 });
  } },
  jiangshi_hop: { g: 0.4, sp: 1.2, fn: (s) => {
    s.tone({ f: 320, f2: 640, dur: 0.09, peak: 0.05, w: 'sawtooth' }); // servo
    thump(s, 0.1, 105, 48, 0.14, 0.6);
    s.ring({ t: 0.1, f: 3100, r: [1, 1.34], dur: 0.15, peak: 0.04 }); // talisman bells
    s.noise({ t: 0.1, dur: 0.06, peak: 0.2, type: 'lowpass', f: 1200 });
  } },
  jiangshi_groan: { g: 0.55, sp: 2, fn: (s) => {
    const bp = s.filter('bandpass', 560, 3.5);
    const o = s.tone({ f: 98, f2: 74, dur: 1.0, a: 0.15, peak: 0.6, w: 'sawtooth', to: bp });
    s.lfo(o.frequency, 5.5, 4, 0, 1.0);
    s.fm({ f: 196, f2: 150, ratio: 0.5, idx: 1.5, dur: 1.0, a: 0.2, peak: 0.04, w: 'square' }); // vocoder grit
  } },
  drone_hum: { g: 0.5, sp: 0.8, fn: (s) => {
    const lp = s.filter('lowpass', 1300, 1.5);
    s.tone({ f: 160, dur: 0.8, a: 0.15, peak: 0.18, w: 'sawtooth', to: lp });
    s.tone({ f: 163.5, dur: 0.8, a: 0.15, peak: 0.14, w: 'sawtooth', to: lp });
    s.tone({ f: 2800, dur: 0.8, a: 0.2, peak: 0.01 });
  } },
  drone_zap: { g: 0.9, sp: 1.2, fn: (s) => {
    s.fm({ f: 1800, f2: 200, ratio: 7.1, idx: 6, dur: 0.18, peak: 0.12, w: 'square' });
    crackle(s, 0, 0.15, 0.4, 3500);
  } },
  flame_burst: { g: 0.7, sp: 1, fn: (s) => {
    s.noise({ dur: 0.65, a: 0.05, peak: 0.6, color: 'p', type: 'lowpass', f: 300, f2: 2600, f3: 700, sw: 0.3, q: 1 });
    crackle(s, 0.05, 0.6, 0.35, 1800);
    thump(s, 0, 80, 45, 0.25, 0.4);
  } },
  lightning_strike: { g: 0.95, sp: 0.8, ref: 14, duck: 0.5, fn: (s) => {
    crackle(s, 0, 0.45, 1, 2000);
    s.noise({ dur: 0.05, peak: 1, type: 'highpass', f: 1800 });
    thump(s, 0.01, 60, 26, 1.3, 1);
    zap(s, 0, 2400, 120, 0.3, 0.12);
    s.noise({ t: 0.08, dur: 1.6, a: 0.15, peak: 0.35, color: 'b', type: 'lowpass', f: 300, q: 0.6 });
  } },
  boss_roar: { g: 0.9, sp: 1, ref: 20, duck: 0.5, fn: (s) => {
    growl(s, 0, 88, 58, 1.6, 0.5, 720);
    s.noise({ dur: 1.6, a: 0.25, peak: 0.2, color: 'b', type: 'lowpass', f: 220 });
  } },
  boss_slam: { g: 0.8, sp: 0.8, ref: 18, duck: 0.6, fn: (s) => {
    thump(s, 0, 62, 24, 0.9, 1);
    s.noise({ dur: 0.75, peak: 0.6, color: 'b', type: 'lowpass', f: 1300, f2: 150, q: 0.8 });
    transient(s, 0, 0.6, 1200);
    debris(s, 0.05, 5, 0.15);
  } },
  dragon_roar: { g: 1, sp: 0.6, ref: 40, duck: 0.6, fn: (s) => {
    growl(s, 0, 72, 52, 2.6, 0.5, 520);
    s.fm({ t: 0.35, f: 900, f2: 1350, ratio: 1.01, idx: 2, dur: 1.2, a: 0.25, peak: 0.06, w: 'sawtooth' }); // screech
    s.noise({ dur: 2.6, a: 0.3, peak: 0.25, color: 'b', type: 'lowpass', f: 180 });
    s.noise({ t: 0.2, dur: 2.0, a: 0.5, peak: 0.15, color: 'p', type: 'bandpass', f: 400, f2: 1300, f3: 500, q: 1.5 });
  } },

  // ---- player state
  hurt: { g: 0.7, sp: 1, fn: (s) => {
    thump(s, 0, 165, 68, 0.14, 0.6);
    s.noise({ dur: 0.09, peak: 0.35, type: 'bandpass', f: 850, q: 1 });
    const bp = s.filter('bandpass', 720, 3);
    s.tone({ t: 0.01, f: 185, f2: 120, dur: 0.17, peak: 0.3, w: 'sawtooth', to: bp });
  } },
  death: { g: 0.85, sp: 0, duck: 0.6, fn: (s) => {
    s.tone({ f: 220, f2: 55, dur: 1.6, a: 0.02, peak: 0.25, w: 'triangle' });
    gong(s, 0.15, 73.4, 0.6, 4.5);
    thump(s, 0, 80, 30, 0.6, 0.8);
    s.noise({ dur: 1.2, a: 0.6, peak: 0.12, color: 'p', type: 'lowpass', f: 3000, f2: 300 });
  } },
  heal: { g: 0.55, sp: 0.3, fn: (s) => {
    for (let i = 0; i < 4; i++) chime(s, i * 0.07, 880 * Math.pow(2, [0, 3, 7, 10][i] / 12) * 1.5, 0.35, 0.9);
    s.noise({ dur: 0.7, a: 0.15, peak: 0.08, type: 'highpass', f: 6000, q: 0.5 });
  } },
  level_up: { g: 0.75, sp: 0, ui: true, duck: 0.6, fn: (s) => {
    run(s, 0, 5, 7, 1, 0.045, 0.45); // guzheng glissando up
    gong(s, 0.32, 110, 0.55, 4);
    s.pluck({ t: 0.32, m: pent(12), peak: 0.5, bend: 2 });
    s.pluck({ t: 0.32, m: pent(7), peak: 0.35 });
    shimmer(s, 0.32, 0.06);
  } },
  xp_tick: { g: 0.25, sp: 0, ui: true, fn: (s) => {
    const m = pent(10 + ((Math.random() * 6) | 0));
    s.tone({ f: 440 * Math.pow(2, (m - 69) / 12), dur: 0.12, peak: 0.25 });
    s.tone({ f: 440 * Math.pow(2, (m - 57) / 12), dur: 0.05, peak: 0.05 });
  } },
  low_hp_beat: { g: 0.28, sp: 0, ui: true, fn: (s) => {
    thump(s, 0, 70, 38, 0.16, 0.9);
    thump(s, 0.19, 64, 36, 0.14, 0.6);
  } },

  // ---- world + ui
  pickup: { g: 0.5, sp: 0.3, fn: (s) => {
    s.pluck({ m: pent(10), peak: 0.4, dur: 0.6 });
    s.pluck({ t: 0.06, m: pent(12), peak: 0.4, dur: 0.8 });
    s.noise({ t: 0.05, dur: 0.35, a: 0.05, peak: 0.05, type: 'highpass', f: 7000 });
  } },
  cash: { g: 0.5, sp: 0.5, fn: (s) => {
    for (let i = 0; i < 3; i++) s.ring({ t: i * rand(0.03, 0.06), f: rand(3200, 3800), r: [1, 2.4], dur: 0.18, peak: 0.1 });
    s.noise({ dur: 0.12, peak: 0.08, type: 'highpass', f: 5000 });
  } },
  chest_open: { g: 0.6, sp: 0.5, fn: (s) => {
    const n = s.noise({ dur: 0.45, a: 0.08, peak: 0.25, type: 'bandpass', f: 800, f2: 1100, q: 12 }); // hinge creak
    s.lfo(n.frequency, 23, 120, 0, 0.45, 'sawtooth');
    click(s, 0, 1800, 0.35, 0.03); // latch
    thump(s, 0.45, 130, 70, 0.1, 0.35);
    run(s, 0.5, 7, 4, 1, 0.07, 0.3);
    shimmer(s, 0.55, 0.04);
  } },
  seal_relight: { g: 0.7, sp: 0.2, duck: 0.4, fn: (s) => {
    s.noise({ dur: 0.7, a: 0.1, peak: 0.45, color: 'p', type: 'lowpass', f: 200, f2: 3200, q: 1.2 });
    thump(s, 0.05, 90, 40, 0.5, 0.6);
    bell(s, 0.25, 440 * Math.pow(2, (pent(7) - 69) / 12), 0.5, 3);
    s.fm({ t: 0.25, f: 1760, ratio: 1.5, idx: 0.6, dur: 1.2, a: 0.2, peak: 0.04 });
  } },
  lever: { g: 0.6, sp: 0.8, fn: (s) => {
    for (let i = 0; i < 4; i++) click(s, i * 0.045, rand(1500, 2200), 0.3, 0.02);
    thump(s, 0.2, 120, 55, 0.15, 0.6);
    s.ring({ t: 0.2, f: 420, r: [1, 2.6], dur: 0.3, peak: 0.12 });
  } },
  door: { g: 0.6, sp: 0.8, fn: (s) => {
    s.noise({ dur: 0.95, a: 0.15, peak: 0.3, color: 'b', type: 'lowpass', f: 450, q: 1 });
    s.noise({ dur: 0.9, a: 0.1, peak: 0.07, type: 'bandpass', f: 1800, q: 5 });
    thump(s, 0.92, 110, 50, 0.2, 0.6);
    s.ring({ t: 0.92, f: 300, r: [1, 2.3], dur: 0.45, peak: 0.12 });
  } },
  bell: { g: 0.7, sp: 0.3, ref: 25, fn: (s) => bell(s, 0, rand(415, 440), 0.6, 4) },
  // the seven bells of the stairs under Red Door, from the top down: always the same seven notes, so that they are a tune
  ...stairBells,
  /* a cat that has smelt fish: up, and longer down again, through a mouth that opens */
  miaow: { g: 0.35, sp: 5, ref: 4, fn: (s) => { const mouth = s.filter('bandpass', 1500, 1.4), nose = s.filter('bandpass', 2900, 4); s.tone({ f: 520, f2: 800, gl: 0.16, f3: 470, dur: 0.62, a: 0.06, peak: 0.5, w: 'sawtooth', to: mouth }); s.tone({ f: 522, f2: 803, gl: 0.16, f3: 472, dur: 0.55, a: 0.09, peak: 0.22, w: 'sawtooth', to: nose }); } },
  gong: { g: 0.8, sp: 0.2, ref: 25, fn: (s) => gong(s, 0, rand(96, 104), 0.7, 5) },
  lantern_pop: { g: 0.5, sp: 1, fn: (s) => {
    s.tone({ f: 620, f2: 240, dur: 0.07, peak: 0.3 });
    s.noise({ dur: 0.05, peak: 0.2, type: 'lowpass', f: 2000 });
    s.tone({ t: 0.03, f: 1320, dur: 0.6, a: 0.08, peak: 0.02 });
  } },
  neon_buzz: { g: 0.4, sp: 0.4, fn: (s) => {
    const bp = s.filter('bandpass', 2000, 0.8);
    const g = s.gain(0, bp);
    const o = s.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = 120 * s.p;
    o.connect(g);
    const t = s.t;
    let at = t;
    for (let i = 0; i < 7; i++) {
      g.gain.setValueAtTime(chance(0.7) ? rand(0.08, 0.15) : 0, at);
      at += rand(0.03, 0.09);
    }
    g.gain.setValueAtTime(0, at);
    s.v.run(o, t, at + 0.02);
  } },
  // A striker alternating between the two small bells in the kitchen set.
  ward_phone: { g:.57, sp:0, ref:6, fn: (s) => {
    for (let i=0; i<6; i++) {
      const t=i*.049;
      click(s,t,2420,.058,.014);
      s.ring({t,f:i%2 ? 1007 : 808, r:[1,1.56,2.83], dur:.125, peak:.119});
    }
  } },
  blackout_down: { g: 0.85, sp: 0, ref: 40, duck: 0.5, fn: (s) => {
    thump(s, 0, 120, 45, 0.2, 0.7);
    click(s, 0, 1600, 0.6, 0.04); // relay
    const lp = s.filter('lowpass', 1500, 2);
    lp.frequency.setValueAtTime(1500, s.t);
    lp.frequency.exponentialRampToValueAtTime(80, s.t + 1.8);
    s.tone({ f: 240, f2: 28, dur: 1.9, a: 0.01, peak: 0.25, w: 'sawtooth', to: lp });
    s.tone({ f: 120, f2: 20, dur: 1.9, peak: 0.25, w: 'sawtooth', to: lp });
  } },
  blackout_up: { g: 0.8, sp: 0, ref: 40, fn: (s) => {
    click(s, 0, 1600, 0.5, 0.04);
    thump(s, 0, 110, 50, 0.15, 0.5);
    s.tone({ f: 40, f2: 240, gl: 1.0, dur: 1.4, a: 0.3, peak: 0.12, w: 'sawtooth' });
    s.tone({ f: 80, f2: 120, gl: 1.0, dur: 1.4, a: 0.3, peak: 0.1, w: 'sawtooth' });
    for (let i = 0; i < 4; i++) s.noise({ t: 0.5 + i * rand(0.07, 0.16), dur: 0.05, peak: 0.12, type: 'bandpass', f: 2400, q: 2 });
  } },
  'bay-peal': { g: .91, sp: 1.1, ref: 1020, duck: .12, fixed: true, fn: s => RECIPES.thunder_near.fn(s) },
  'bay-roll': { g: .94, sp: 1.8, ref: 1280, fixed: true, fn: s => RECIPES.thunder_far.fn(s) },
  thunder_far: { g: 0.6, sp: 2, ref: 200, fn: (s) => {
    const n = s.noise({ dur: 3.6, a: 0.4, peak: 0.45, color: 'b', type: 'lowpass', f: 260, q: 0.7, lin: true });
    s.lfo(n.frequency, rand(0.8, 1.6), 90, 0, 3.6);
    thump(s, 0.1, 50, 30, 1.8, 0.35);
  } },
  thunder_near: { g: 0.95, sp: 1.5, ref: 200, duck: 0.5, fn: (s) => {
    crackle(s, 0, 0.5, 0.9, 1200);
    s.noise({ dur: 0.08, peak: 0.8, type: 'highpass', f: 1500 });
    thump(s, 0.02, 58, 24, 1.6, 0.9);
    const n = s.noise({ t: 0.05, dur: 4.2, a: 0.08, peak: 0.6, color: 'b', type: 'lowpass', f: 520, f2: 140, q: 0.7 });
    s.lfo(n.frequency, 1.3, 120, 0.05, 4.2);
  } },
  monorail_pass: { g: 0.9, sp: 0.5, ref: 30, fn: (s) => {
    const D = 3.6;
    const lp = s.filter('lowpass', 900, 0.8);
    s.tone({ f: 118, f2: 82, gl: D, dur: D, a: 1.4, peak: 0.3, w: 'sawtooth', to: lp, lin: true });
    s.tone({ f: 236, f2: 164, gl: D, dur: D, a: 1.4, peak: 0.12, w: 'sawtooth', to: lp, lin: true });
    s.noise({ dur: D, a: 1.5, peak: 0.45, color: 'p', type: 'bandpass', f: 700, f2: 450, q: 0.8, lin: true });
    for (let i = 0; i < 6; i++) click(s, 0.9 + i * 0.32 + (i % 2) * 0.09, 1400, 0.25, 0.03); // rail joints
  } },
  monorail_chime: { g: 0.6, sp: 0, ref: 30, fn: (s) => {
    const seq = [76, 72, 67, 72];
    for (let i = 0; i < 4; i++) chime(s, i * 0.32, 440 * Math.pow(2, (seq[i] - 69) / 12), 0.55, 1.4);
  } },
  cablecar: { g: 0.6, sp: 0.5, ref: 20, fn: (s) => {
    const lp = s.filter('lowpass', 500, 1);
    s.tone({ f: 70, dur: 1.6, a: 0.3, peak: 0.3, w: 'sawtooth', to: lp });
    const n = s.noise({ dur: 1.5, a: 0.2, peak: 0.12, type: 'bandpass', f: 1100, q: 10 });
    s.lfo(n.frequency, 0.9, 260, 0, 1.5);
    click(s, 0, 1200, 0.35, 0.04);
  } },
  lift: { g: 0.6, sp: 0.3, fn: (s) => {
    thump(s, 0, 100, 45, 0.25, 0.6);
    s.ring({ f: 260, r: [1, 2.4], dur: 0.4, peak: 0.1 });
    s.tone({ t: 0.1, f: 90, f2: 160, dur: 1.2, a: 0.3, peak: 0.12, w: 'sawtooth' });
    s.noise({ t: 0.1, dur: 1.2, a: 0.3, peak: 0.1, color: 'b', type: 'lowpass', f: 400 });
    chime(s, 1.1, 1046.5, 0.4, 1.2);
  } },
  dragon_line: { g: 0.75, sp: 0, duck: 0.5, fn: (s) => {
    whoosh(s, 0, 200, 2600, 900, 1.4, 0.45, 1.2);
    run(s, 0.1, 3, 8, 1, 0.06, 0.35);
    gong(s, 0.6, 82.4, 0.45, 3.5);
    growl(s, 0.4, 60, 48, 1.4, 0.15, 400);
  } },
  ui_piece: { g: 0.55, sp: 0.17, ui: true, fn: (s) => {
    woodblock(s, 0, 0.64, 820);
    click(s, 0, 2750, 0.26, 0.015);
  } },
  ui_tap: { g: 0.25, sp: 0.4, ui: true, fn: (s) => {
    s.tone({ f: 1250, f2: 1000, dur: 0.035, peak: 0.25 });
    s.noise({ dur: 0.012, peak: 0.08, type: 'highpass', f: 4000 });
  } },
  ui_open: { g: 0.45, sp: 0, ui: true, fn: (s) => {
    woodblock(s, 0, 0.4, 900);
    s.pluck({ t: 0.04, m: pent(10), peak: 0.3, dur: 0.6 });
    s.noise({ dur: 0.2, a: 0.08, peak: 0.08, color: 'p', type: 'bandpass', f: 800, f2: 2400, q: 1 });
  } },
  ui_close: { g: 0.45, sp: 0, ui: true, fn: (s) => {
    s.pluck({ m: pent(11), peak: 0.25, dur: 0.4 });
    s.pluck({ t: 0.05, m: pent(9), peak: 0.25, dur: 0.6 });
    s.noise({ dur: 0.18, a: 0.02, peak: 0.06, color: 'p', type: 'bandpass', f: 2400, f2: 700, q: 1 });
  } },
  ui_confirm: { g: 0.5, sp: 0, ui: true, fn: (s) => {
    s.pluck({ m: pent(8), peak: 0.35, dur: 0.6 });
    s.pluck({ t: 0.07, m: pent(10), peak: 0.4, dur: 1.0 });
    chime(s, 0.07, 1760, 0.15, 0.6);
  } },
  ui_deny: { g: 0.3, sp: 0, ui: true, fn: (s) => {
    const lp = s.filter('lowpass', 700, 1);
    s.tone({ f: 190, dur: 0.07, peak: 0.4, w: 'square', to: lp });
    s.tone({ t: 0.1, f: 150, dur: 0.1, peak: 0.4, w: 'square', to: lp });
  } },
  quest_accept: { g: 0.6, sp: 0, ui: true, duck: 0.4, fn: (s) => {
    // head of the main motif: A E D
    s.pluck({ m: 69, peak: 0.45 });
    s.pluck({ t: 0.16, m: 76, peak: 0.5, bend: 0 });
    s.pluck({ t: 0.32, m: 74, peak: 0.45 });
    gong(s, 0, 110, 0.25, 2.5);
  } },
  quest_step: { g: 0.5, sp: 0, ui: true, fn: (s) => {
    s.pluck({ m: pent(10), peak: 0.35, dur: 0.8 });
    s.pluck({ t: 0.09, m: pent(13), peak: 0.4, dur: 1.2 });
    chime(s, 0.09, 2093, 0.12, 0.8);
  } },
  quest_done: { g: 0.7, sp: 0, ui: true, duck: 0.65, fn: (s) => {
    // the full main motif, quick: A E D C D G A
    const m = [69, 76, 74, 72, 74, 67, 69];
    const d = [0.14, 0.2, 0.08, 0.08, 0.08, 0.14, 0];
    let t = 0;
    for (let i = 0; i < m.length; i++) {
      s.pluck({ t, m: m[i], peak: 0.45, bend: i === 1 ? 2 : 0 });
      if (i === 6) s.pluck({ t, m: m[i] - 12, peak: 0.35 });
      t += d[i];
    }
    gong(s, t, 110, 0.5, 4);
    shimmer(s, t, 0.05);
  } },
  dialogue_blip: { g: 0.3, sp: 0, ui: true, fn: (s) => {
    s.pluck({ m: pick([69, 72, 74, 76, 79]), peak: 0.3, dur: 0.12, lp: 2500 });
  } },
  banner: { g: 0.75, sp: 0, ui: true, duck: 0.6, fn: (s) => {
    whoosh(s, 0, 180, 1800, 500, 0.9, 0.4, 1);
    taiko(s, 0.05, 0.8, 1.3);
    gong(s, 0.05, 87.3, 0.45, 4);
    s.pluck({ t: 0.25, m: 57, peak: 0.4 });
    s.pluck({ t: 0.25, m: 64, peak: 0.35 });
    cymbal(s, 0.05, 0.25, 1.2);
  } },
};
