import type { Recipe } from './sfx';
import { rand } from './voice';
import { thump, type S } from './synth';

function snag(s: S): void {
  s.noise({ dur: .14, a: .018, peak: .2, color: 'p', f: 626, f2: 2472, q: 1.3, type: 'bandpass' });
  s.noise({ t: .057, dur: .19, a: .03, peak: .109, f: 2113, f2: 833, q: 1.7, type: 'highpass' });
}

// Short-lived, spatial sound sources. The little metal escapement is
// at the viewer. Each rattle and rustle belongs to its own moving bank.
export const festival = {
  'kite-red': { g: .78, sp: .25, ref: 7, fn: s => {
    snag(s);
    s.ring({ t: .116, f: 1562, r: [1, 1.49, 2.42, 3.93], peak: .154, dur: .84 });
  } },
  'kite-jade': { g: .78, sp: .26, ref: 7, fn: s => {
    snag(s);
    for (const t of [.091, .238]) {
      s.ring({ t, f: 1203, r: [1, 2.29, 3.17, 4.21], peak: t < .19 ? .135 : .081, dur: .197 });
    }
  } },
  'wet-snap': { g: .69, sp: 2.1, ref: 6.7, fn: s => {
    s.noise({ dur: .24, a: .062, f: 1132, f2: 433, peak: .18, q: .76, type: 'bandpass' });
    thump(s, .067, 175, 72, .122, .42);
    s.noise({ t: .102, dur: .073, peak: .22, f: 1840, q: 1.5, type: 'bandpass' });
  } },
  'sky-climb': { g: .53, sp: 1.12, ref: 26, fn: s => {
    thump(s, .004, 136, 66, .23, .46);
    s.noise({ t: .021, dur: .87, a: .104, f: 576, f2: 3328, peak: .147, q: 1.55, type: 'bandpass' });
    s.noise({ t: .098, dur: .75, a: .18, f: 1486, f2: 2717, peak: .065, q: 13, type: 'bandpass' });
  } },
  // Same envelopes in a cold cache. A combat firework is much nearer,
  // and a separate voice, so its whistle stays easy to locate.
  'sky-burst': { g: .82, sp: .69, ref: 37, fixed: true, duck: .12, fn: s => {
    s.noise({ dur: .093, peak: .75, f: 1958, type: 'highpass', q: .58 });
    thump(s, .014, 109, 38, .46, .77);
    s.noise({ t: .024, dur: 1.46, a: .024, color: 'b', f: 317, f2: 115, peak: .49, type: 'lowpass', q: .61 });
    s.noise({ t: .169, dur: .74, a: .036, f: 962, f2: 468, peak: .17, type: 'bandpass', q: .91 });
  } },
  'sky-red': { g: .72, sp: .47, ref: 34, fixed: true, duck: .074, fn: s => {
    s.noise({ dur: .051, peak: .74, f: 2703, type: 'highpass' });
    thump(s, .024, 161, 64, .26, .57);
    s.noise({ t: .043, dur: .72, a: .044, peak: .126, f: 5670, f2: 2110, type: 'bandpass' });
  } },
  'sky-jade': { g: .75, sp: .41, ref: 37, fixed: true, duck: .089, fn: s => {
    thump(s, .012, 181, 58, .34, .59);
    for (const t of [.009,.071,.159,.235,.291,.434,.515,.684,.934,1.36]) {
      s.noise({ t, dur: t < .1 ? .057 : .10, peak: .51 / (1 + t*6), f: rand(1530,5200), type: 'bandpass', q: 1.12 });
    }
  } },
  'sky-spark': { g: .56, sp: .96, ref: 32, fixed: true, fn: s => {
    s.noise({ a: .147, dur: 1.63, f: 3970, f2: 2500, peak: .085, type: 'bandpass', q: 1.3 });
    for (let i = 0; i < 16; i++) {
      const t = rand(.1, 1.62);
      s.noise({ t, dur: rand(.02, .09), f: rand(1700, 5300), peak: .17 - .08 * t, type: 'bandpass', q: .84 });
    }
  } },
  'lantern-catch': { g: .51, sp: .42, ref: 2.7, fn: s => {
    for (const t of [0, .038, .087]) {
      s.noise({ t, dur: .037, type: 'bandpass', f: rand(1552, 2058), peak: .191, q: 1.7 });
      s.ring({ t, f: 513 + t * 152, r: [1, 2.2, 4.31], peak: .095, dur: .097 });
    }
    s.noise({ t: .024, dur: .177, peak: .161, color: 'p', type: 'bandpass', f: 413, f2: 693, q: 1.3 });
    s.ring({ t: .094, f: 935, r: [1, 1.45, 2.52, 4.21], peak: .072, dur: .73 });
  } },
  'lantern-bamboo': { g: .64, sp: 2.7, ref: 8, fn: s => {
    s.noise({ dur: .36, a: .025, peak: .185, color: 'p', type: 'bandpass', f: 391, f2: 1080, q: 1.96 });
    for (const t of [0, .035, .084, .122, .193, .265, .39]) {
      s.noise({ t, dur: .057, peak: rand(.06, .164), type: 'bandpass', f: rand(1080, 2731), f2: 574, q: 1.42 });
      s.ring({ t, f: rand(403, 481), r: [1, 2.88], peak: rand(.035, .074), dur: .07 });
    }
  } },
  'lantern-paper': { g: .52, sp: 1.75, ref: 6.7, fn: s => {
    s.noise({ dur: 1.48, a: .39, peak: .173, color: 'b', type: 'bandpass', f: 183, f2: 428, f3: 194, sw: .41, lin: true, q: 1.06 });
    s.noise({ dur: 1.09, a: .09, hold: .28, peak: .118, color: 'p', type: 'bandpass', f: 2616, f2: 1148, q: 1.1 });
    for (const t of [.048, .092, .169, .214, .339, .578, .634, .719, .83]) {
      s.noise({ t: t + rand(0, .025), a: .003, dur: rand(.033, .078), type: 'bandpass', f: rand(1862, 4217), q: .86, peak: rand(.017, .06) });
    }
  } },
  'lantern-fan': { g: .47, sp: .41, ref: 4.75, fixed: true, fn: s => {
    // Air over a pair of slow impellers followed by the vibration of
    // the silk ties. Two slightly different resonances beat together.
    for (const f of [138, 141]) {
      s.noise({ dur: 2.62, a: .49, hold: .37, color: 'b', type: 'bandpass', f, f2: f * .97, q: 6, peak: .101, lin: true });
    }
    s.noise({ dur: 2.23, a: .69, peak: .136, color: 'p', type: 'bandpass', f: 640, f2: 390, q: 1.6, lin: true });
    for (const t of [.43, .53, .83, 1.14, 1.41]) {
      s.noise({ t, dur: .27, a: .029, peak: rand(.049, .113), type: 'bandpass', f: rand(1380, 2161), f2: 814, q: 1.23 });
    }
  } },
} satisfies Record<string, Recipe>;
