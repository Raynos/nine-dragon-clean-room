// A test of the press: the third shot of C3. A club comes down, the attack button lights up, and the press is his answer. If
// nobody presses, he answers by himself three seconds later. It ends the same. Then the stick is his while the lens still turns.
import type { SceneData } from '../../scene/data';
import { YARD } from '../ground';

const ASKS = 1.7, WAIT = 3, CUT = ASKS + WAIT, HIT = 0.16, BEHIND = CUT + 1.35;

export const ANSWER: SceneData = {
  id: 'answer', title: 'The answer', kind: 'framed', origin: { ...YARD }, holds: { near: 40 }, brave: true,
  cast: { hero: { at: [0, 0, 11.4], facing: 0 }, club: { role: 'foe', at: [0.15, 0, 13.05], facing: 180, height: 1.86 } },
  length: BEHIND + 2,
  looks: { hero: [{ t: 0, at: 'club:eyes' }, { t: ASKS, at: 'club:handR' }, { t: CUT, at: 'club:chest' }], club: [{ t: 0, at: 'hero:eyes' }] },
  // (raised all through the wait, slower and slower; the hit is the cut's)
  blows: { club: [{ t: 0.7, clip: 'club', parts: [CUT - 0.7 + 0.42, 0.08, 0.7] }, { t: CUT + HIT, clip: 'block', parts: [0.05, 0.3, 0.6] }], hero: [{ t: CUT - 0.16, clip: 'cut', parts: [HIT + 0.1, 0.07, 0.5] }] },
  // (he steps in under it: from where he stood the blade is a hand too short)
  moves: { hero: [{ t: CUT - 0.1, to: [0.02, 0, 11.95], speed: 3.4 }], club: [{ t: CUT + HIT + 0.02, to: [0.45, 0, 14.6], speed: 3.4 }] },
  turns: { club: [{ t: 0, to: 'hero:feet', over: 0 }], hero: [{ t: 0, to: 'club:feet', over: 0 }] },
  stances: {
    hero: [{ t: 0, crouch: 0.06, bend: 4, over: 0 }, { t: 1.1, crouch: 0.2, bend: -6, over: 0.6 }, { t: CUT, crouch: 0.22, bend: 6, over: 0.12, how: 'snap' }, { t: CUT + 0.6, crouch: 0, bend: 0, over: 0.6 }],
    club: [{ t: CUT + HIT, lean: [16, 20], over: 0.12, how: 'snap' }, { t: CUT + HIT + 0.3, lean: [0, 0], over: 0.7 }],
  },
  slow: [{ t: CUT + 0.02, for: 0.2, to: 0.35 }],
  shakes: [{ t: CUT + HIT, power: 0.7, for: 0.35 }],
  presses: [{ t: ASKS, button: 'attack', wait: WAIT }],
  sounds: [{ t: 0.7, sound: 'robe', at: 'club:chest' }, { t: ASKS, sound: 'hush' }, { t: CUT + 0.02, sound: 'swing', at: 'hero:handR' }, { t: CUT + HIT, sound: 'clash', at: 'club:chest' }],
  events: [{ t: CUT, do: 'answered' }, { t: BEHIND + 0.55, do: 'fight' }],
  live: BEHIND + 0.55,
  shots: [
    { t: 0, name: 'the club goes up', frame: ['hero:top', 'hero:hips', 'club:top', 'club:hips'], az: 262, el: 2, fov: 30, fill: 0.66, push: 0.9, track: 3, tall: { fov: 44, fill: 0.86 } },
    { t: ASKS, name: 'he looks up at it', frame: ['hero:brow', 'hero:chest', 'club:handR'], az: 292, el: -7, fov: 32, fill: 0.5, push: 0.82, track: 3, tall: { fov: 46, fill: 0.62 } },
    { t: CUT, name: 'the answer', frame: ['hero:top', 'hero:hips', 'club:top', 'club:hips'], az: 236, el: 4, fov: 34, fill: 0.74, track: 2, tall: { fov: 52, fill: 0.72 } },
    { t: BEHIND, name: 'behind him', frame: ['hero:top', 'hero:hips', 'club:top', 'club:feet'], az: 186, el: 7, fov: 34, fill: 0.62, track: 5, follow: { who: 'hero', into: [1.05, 1.95] }, tall: { fov: 54, fill: 0.8 } },
  ],
};
