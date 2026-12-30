// A door runs on two rollers. The short valve hiss ends in the low
// resonance of the door sheet, then the actual end of travel hits a stop.
import type { Recipe } from './sfx';
import { thump } from './synth';
import { rand } from './voice';

export const carriage = {
  'cabin-slide': { g: .57, sp: .56, ref: 4.6, fn: (s) => {
    s.noise({ dur: .17, a: .012, peak: .115, type: 'bandpass', f: 3160, f2: 1630, q: 1.05 });
    s.noise({ t: .024, dur: .52, a: .082, hold: .2, peak: .23, color: 'p', type: 'bandpass', f: 206, f2: 658, f3: 281, sw: .54, q: 1.82, lin: true });
    s.noise({ t: .071, dur: .42, a: .12, hold: .04, peak: .092, type: 'bandpass', f: 729, f2: 1722, f3: 692, sw: .51, q: 7.2 });
    for (const t of [.117, .291, .42]) s.ring({ t, f: 196, r: [1, 3.52], dur: .054, peak: rand(.023, .051) });
  } },
  'cabin-buffer': { g: .53, sp: .7, ref: 5, fn: (s) => {
    for (const t of [0, .038]) {
      thump(s, t, 149, 65, .113, .29);
      s.noise({ t, dur: .046, peak: .21, color: 'p', type: 'bandpass', f: 601, q: 1.95 });
    }
    s.ring({ t: .045, f: 284, r: [1, 2.07, 3.84], dur: .153, peak: .072 });
  } },
  // Same leading impact as door-steel on the first visit, even if the
  // recorded take is still in flight.
  'cabin-seal': { g: .61, sp: .8, ref: 4, fn: (s) => {
    thump(s, 0, 159, 58, .24, .62);
    s.noise({ dur: .19, peak: .36, color: 'p', type: 'lowpass', f: 1270, f2: 230 });
    s.ring({ t: .004, f: 240, r: [1, 1.53, 2.76, 4.84], dur: .27, peak: .112 });
    for (const t of [.084, .101, .161]) s.noise({ t, dur: .028, peak: .16, type: 'bandpass', f: 2343, q: 1.66 });
  } },
  'cabin-truck': { g: .37, sp: .31, ref: 6, fn: (s) => {
    // Vibration transmitted through the hanger to the roof skin.
    s.noise({ dur: .86, a: .048, hold: .31, color: 'b', type: 'bandpass', f: 177, f2: 137, q: 2.3, peak: .137, lin: true });
    thump(s, .008, 113, 46, .17, .28);
    s.ring({ t: .041, f: 161, r: [1, 2.46, 3.14], dur: .22, peak: .047 });
    s.noise({ t: .061, dur: .08, color: 'p', type: 'bandpass', f: 683, q: 2.1, peak: .095 });
  } },
  'cabin-rain': { g: .41, sp: 2.3, ref: 2.3, fn: (s) => {
    // A few drops splash together where a seam in the roof catches runoff.
    const f = rand(664, 1130);
    s.ring({ f, r: [1, 2.44], dur: .086, peak: rand(.023, .052) });
    for (const t of [0, rand(.014, .068), rand(.081, .19)]) {
      s.noise({ t, dur: rand(.019, .056), a: .0012, type: 'bandpass', f: f * rand(2.2, 3.7), f2: f, q: 1.9, peak: rand(.035, .123) });
    }
  } },
} satisfies Record<string, Recipe>;
