import type { Recipe } from './sfx';
import { rand } from './voice';

// Short-lived, spatial sound sources. The little metal escapement is
// at the viewer. Each rattle and rustle belongs to its own moving bank.
export const festival = {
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
  'lantern-fan': { g: .47, sp: .41, ref: 4.75, fn: s => {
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
