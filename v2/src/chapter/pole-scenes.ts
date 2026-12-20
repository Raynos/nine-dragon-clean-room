import type { SceneData } from '../scene/data';
import { SQUARE_Y as Y } from '../ground/atlas';
import { NEGATIVE, SHUTTERS, YIELD } from './campaign';
import { close, dialogue, track, type Point } from './shots';

// Ling is backed up against the enamel fridge. Its horn is wired into the
// market tannoy. Han can hear the reply from two storeys below.
const evidence: Point = [.14, 1.18, .55];
export const NEGATIVE_CUT: SceneData = {
  id: 'the-negative', kind: 'framed', brave: true, climbs: .13, origin: { x: -15, y: Y - 2, z: 51 },
  length: 'ling.bait$+1.04',
  cast: {
    ling: { at: [0, 0], facing: .08, height: 1.58 },
    courier: { role: 'courier', at: [.07, 1.08], facing: Math.PI },
    'pa-han': { at: [.52, -.54], as: 'pole' },
  },
  lines: dialogue(NEGATIVE, .5, { 'you.knife': .42, 'ling.second': .75, 'ling.sight': .73, 'you.glass': .9, 'ling.bait': .46 })
    .map(l => l.who === 'pole' ? { ...l, who: 'pa-han' } : l),
  moves: { ling: [{ t: 'ling.sight-.6', to: [-.36, .11], speed: .71 }] },
  turns: {
    ling: [{ t: 'ling.sight', to: 'courier:feet' }, { t: 'pole.bell', to: [-1, 0, -.29] }, { t: 'pole.bell$-.62', to: 'courier:feet' }],
    courier: [{ t: 'ling.sight', to: 'ling:feet' }, { t: 'pole.bell', to: [.55, 0, -.24] }],
  },
  looks: {
    ling: [{ t: 0, at: evidence }, { t: 'you.knife', at: 'courier:eyes' }, { t: 'ling.sight#4', at: evidence },
      { t: 'ling.plate#3', at: 'courier:eyes' }, { t: 'pole.bell', at: [.52, 2.39, -.45] }, { t: 'ling.bait', at: 'courier:eyes' }],
    courier: [{ t: 0, at: evidence }, { t: 'you.knife-.32', at: 'ling:eyes' }, { t: 'ling.sight#4', at: evidence },
      { t: 'pole.bell', at: [.52, 2.39, -.45] }, { t: 'ling.bait', at: 'ling:eyes' }],
  },
  faces: {
    ling: [{ t: 0, pose: { squint: .54, browDown: .32 } }, { t: 'ling.second', pose: { browUpL: .68, press: .27 } },
      { t: 'ling.sight', pose: { browSad: .69 } }, { t: 'pole.bell', pose: { press: .71, browDown: .32 } }],
    courier: [{ t: 0, pose: { press: .65 } }, { t: 'you.no', pose: { browDown: .44 } }, { t: 'you.glass', pose: { browUp: .36, squint: .46 } }],
  },
  gestures: { ling: [{ t: 'ling.second', name: 'tilt' }, { t: 'ling.bait', name: 'beckon' }], courier: [{ t: 'you.no', name: 'nod' }] },
  music: [{ t: 0, mood: 'silence' }, { t: 'ling.sight', mood: 'tension', intensity: .22 }],
  shots: [
    track(0, 'A slip of the knife', [.075, 1.06, .441], [1.12, 1.51, .37], [1.22, 1.37, .33], 27, 43),
    close('ling.left#4', 'My left', 'ling', 34),
    track('you.knife-.2', 'A second man', [.07, 1.53, 1.08], [.97, .97, -.15], [.79, 1.04, -.07], 28, 42),
    close('ling.second-.42', 'You saw him', 'ling', 39),
    close('you.no-.1', 'Twice', 'courier', 144, -8, .84),
    track('ling.sight-.33', 'Something in her sleeve', [-.08, 1.39, .3], [2.13, 1.56, 1], [1.36, 1.51, .79], 45, 56),
    track('ling.sight#6', 'A second lens', evidence, [.87, 1.39, .75], [.56, 1.29, .61], 29, 46),
    close('you.glass-.3', 'The spotter', 'courier', 157, -16),
    close('ling.plate-.18', 'The original', 'ling', 48, 1),
    track('pole.bell-.07', 'The PA crackles', [.52, 2.35, -.47], [.6, 1.21, .98], [.16, 1.33, .39], 33, 51),
    close('ling.bait-.25', 'Downstairs', 'ling', 58, -7),
  ],
};

const floor = { x: -48, y: Y - 12, z: 21 };
const han = { at: [0, 0] as const, facing: .76, height: 2.05 };
export const SHUTTERS_CUT: SceneData = {
  id: 'shutters-down', kind: 'framed', brave: true, origin: floor, climbs: .2, length: 'pole.swing$+.82',
  cast: {
    pole: han, courier: { role: 'courier', at: [3.81, 4.64], facing: -2.45 },
    ling: { at: [6, 2], facing: -1.87, height: 1.58 }, ho: { at: [-2.34, 2.04], facing: 2.31 },
  },
  lines: dialogue(SHUTTERS, 2.06, { 'you.film': 1.41, 'pole.bargain': .76, 'pole.door': 1.04, 'pole.swing': .9 }),
  moves: {
    ho: [{ t: 'pole.apron#5', to: [-8.1, 3.69], speed: 2.27 }],
    courier: [{ t: 'pole.apron#3', to: [2.72, 2.68], speed: 1.08 }],
    ling: [{ t: 'pole.door', to: [7.3, .87], speed: 1.48 }],
  },
  turns: {
    pole: [{ t: 0, to: 'ho:feet' }, { t: 'you.film', to: 'courier:feet' }],
    courier: [{ t: 'you.film', to: 'pole:feet' }], ling: [{ t: 'pole.swing', to: 'pole:feet' }],
  },
  looks: {
    pole: [{ t: 0, at: 'ho:eyes' }, { t: 'you.film', at: 'courier:eyes' }, { t: 'pole.bargain#4', at: 'courier:hips' }, { t: 'you.key', at: 'courier:eyes' }],
    courier: [{ t: 0, at: 'pole:eyes' }], ho: [{ t: 0, at: 'pole:eyes' }, { t: 'pole.apron#5', at: null }],
    ling: [{ t: .61, at: 'pole:eyes' }, { t: 'you.key', at: 'courier:eyes' }],
  },
  gestures: { pole: [{ t: 'pole.apron#3', name: 'halt' }, { t: 'pole.bargain', name: 'tilt' }, { t: 'pole.swing', name: 'shove' }],
    courier: [{ t: 'you.film', name: 'halt' }, { t: 'you.key', name: 'tilt' }] },
  faces: { pole: [{ t: 0, pose: { squint: .24 } }, { t: 'pole.bargain', pose: { smileL: .6, browDown: .53 } }, { t: 'pole.door', pose: { browSad: .31 } }] },
  music: [{ t: 0, mood: 'tension', intensity: .29 }, { t: 'pole.swing', mood: 'boss', intensity: .62 }],
  shots: [
    track(0, 'The market bows out', [1, 1.7, 2.05], [-8.61, 4.05, 7.87], [-5.61, 2.59, 6.32], 49, 62),
    close('pole.apron-.05', 'Take the boy', 'pole', -22, 0),
    track('pole.apron#5', 'The seller obeys', [-3.04, 1.32, 2.25], [-.21, 2.43, 6.23], [-1.09, 2.24, 5.94], 39, 61),
    close('you.film-.25', 'Give it back', 'courier', -96, -6),
    close('pole.bargain-.18', 'A business proposition', 'pole', 23, 0),
    close('you.key-.18', 'A key', 'courier', -100, -8),
    close('pole.door-.39', 'Every door', 'pole', 74, -1, .8),
    track('pole.swing-.22', 'Blue shutters fall', [.4, 1.43, .54], [3.57, 1.31, .41], [4.49, 1.66, .22], 51, 61),
  ],
};
export const UNDER_SCALES: SceneData = {
  id: 'under-the-scales', kind: 'framed', brave: true, origin: floor, length: 'ling.fate$+1.11',
  cast: { pole: han, courier: { role: 'courier', at: [.98, 1.37], facing: -2.52 }, ling: { at: [1.89, .19], facing: -1.31, height: 1.58 } },
  lines: dialogue(YIELD, 1.75, { 'ling.fate': 1.38 }),
  looks: {
    pole: [{ t: 0, at: [2.56, 1.04, -.45] }, { t: 'pole.yield#5', at: 'courier:eyes' }],
    courier: [{ t: 0, at: [.07, .86, .19] }, { t: 'ling.fate', at: 'ling:eyes' }],
    ling: [{ t: 0, at: [.07, .86, .19] }, { t: 'pole.yield$', at: 'courier:eyes' }],
  },
  faces: { pole: [{ t: 0, pose: { browSad: .72, press: .6, squint: .47 } }], ling: [{ t: .33, pose: { frown: .6 } }] },
  music: [{ t: 0, mood: 'silence' }],
  shots: [
    track(0, 'The cleaver is down', [.64, 1.04, .51], [-.78, 1.67, 3.8], [-.42, 1.54, 3.56], 48, 64),
    track('pole.yield-.16', 'Iron at rest', [.075, 1.81, .08], [1.12, 1.44, .68], [.96, 1.54, .57], 34, 46),
    track('pole.yield#5', 'The scale reads eight twenty', [2.56, 1.29, -.58], [2.93, 1.42, .51], [2.94, 1.39, .36], 42, 57),
    track('ling.fate-.6', 'No witness', [1.85, 1.428, .214], [.71, 1.55, .64], [.82, 1.51, .61], 29, 43),
    track('ling.fate$-.22', 'Leave it to you', [.929, 1.58, 1.31], [.68, 1.27, .24], [.61, 1.24, .31], 30, 48),
  ],
};
