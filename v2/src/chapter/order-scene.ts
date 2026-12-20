import type { SceneData } from '../scene/data';
import { SQUARE_Y as Y } from '../ground/atlas';
import { ORDER } from './campaign';
import { dialogue, track, type Point } from './shots';

// The white chalk is on the old fracture, the fresh gap appears under the
// thumb, and the two unbroken straps are the last things keeping a collar on.
const seal: Point = [-.631, 1.262, .23], crack: Point = [-.57, 1.32, -.92];
export const LAST_TUESDAY: SceneData = {
  id: 'last-tuesday', kind: 'framed', brave: true, length: 'visor.silence$+.61',
  origin: { x: 46, y: Y - 60, z: 48 }, climbs: .09,
  cast: {
    ma: { at: [.02, 0], facing: -1.38, height: 1.7 },
    courier: { role: 'courier', at: [-1.08, .05], facing: 1.5 },
    ling: { at: [-1.36, 1.09], facing: 2.38, height: 1.58 },
    'pa-visor': { at: [4, 1], as: 'visor' },
  },
  lines: dialogue(ORDER, .58, {
    'ling.seal': .27, 'you.weight': .96, 'ma.pass': .72, 'ma.ride': .57, 'you.moved': 3.18,
    'ma.chalk': .65, 'ling.pier': .7, 'ma.welds': .98, 'ling.two-welds': 1.7, 'ma.shear': .8, 'you.lifts': .38,
    'ma.load': .54, 'ling.unlock': 1.07, 'ma.sign': 1.96, 'ma.early': 2.13, 'ling.order': .34, 'visor.silence': .16,
  }).map(l => l.who === 'visor' ? { ...l, who: 'pa-visor' } : l),
  moves: {
    ma: [{ t: 'ma.pass-.38', to: [.062, -.27], speed: .65 }, { t: 'ma.shear-.73', to: [.1, .07], speed: .54 },
      { t: 'ling.order', to: [3.17, .51], speed: 2.21 }],
    courier: [{ t: 'ma.pass#4', to: [-1, -.32], speed: .67 }, { t: 'you.lifts-.4', to: [-1.01, .106], speed: .82 }],
    ling: [{ t: 'ling.pier-.72', to: [-.312, .818], speed: .94 }, { t: 'ling.order+.75', to: [-4.6, .8], speed: 2.86 }],
  },
  turns: {
    courier: [{ t: 'ma.pass#5', to: crack }, { t: 'ma.welds', to: 'ling:feet' }, { t: 'you.lifts+.49', to: 'ma:feet' }, { t: 'ling.order+.65', to: 'ling:feet' }],
    ma: [{ t: 'ma.pass+.27', to: crack }, { t: 'ma.welds', to: 'ling:feet' }, { t: 'ma.shear', to: 'courier:feet' }],
    ling: [{ t: 'ling.pier+.52', to: crack }, { t: 'ma.shear', to: 'ma:feet' }, { t: 'ma.early-.74', to: seal }],
  },
  looks: {
    ma: [{ t: 0, at: seal }, { t: 'you.weight', at: 'courier:eyes' }, { t: 'ma.pass-.62', at: crack },
      { t: 'ling.pier', at: 'ling:eyes' }, { t: 'ma.welds#3', at: crack }, { t: 'ma.shear', at: 'courier:eyes' },
      { t: 'ling.unlock', at: 'ling:eyes' }, { t: 'ma.sign', at: seal }, { t: 'ma.early-1.21', at: [4, 4.6, 7] }],
    courier: [{ t: 0, at: 'ma:eyes' }, { t: 'ma.cuff#3', at: seal }, { t: 'ma.pass', at: 'ma:eyes' }, { t: 'ma.pass#4', at: crack },
      { t: 'you.moved', at: 'ma:eyes' }, { t: 'ling.pier', at: 'ling:eyes' }, { t: 'ma.welds#3', at: crack },
      { t: 'ma.shear#4', at: 'ma:eyes' }, { t: 'ma.sign#3', at: seal }, { t: 'ma.early-1.5', at: [3, 5, 11] }],
    ling: [{ t: 0, at: seal }, { t: 'ma.pass', at: crack }, { t: 'ling.pier', at: 'ma:eyes' },
      { t: 'ma.welds#2', at: crack }, { t: 'ma.load', at: 'ma:eyes' }, { t: 'ma.early-1.14', at: 'courier:eyes' }],
  },
  faces: {
    ma: [{ t: 0, pose: { squint: .38, press: .43 } }, { t: 'ma.welds', pose: { browSad: .47 } },
      { t: 'ma.shear', pose: { press: .55 } }, { t: 'ling.unlock', pose: { browSad: .63, press: .81 } },
      { t: 'ma.early-1.61', pose: { browUp: .81, squint: .13 } }],
    ling: [{ t: 'ling.pier', pose: { browDown: .39, browUpL: .24 } }, { t: 'ling.two-welds-.47', pose: { browSad: .77, press: .45 } },
      { t: 'ling.unlock', pose: { browDown: .8, squint: .54 } }],
    courier: [{ t: 'you.weight', pose: { browSad: .31, browUpL: .76 } }, { t: 'ma.load', pose: { browDown: .77, press: .5 } }],
  },
  music: [{ t: 0, mood: 'silence' }, { t: 'ma.early-1.19', mood: 'tension', intensity: .84 }],
  sounds: [
    { t: 'ling.seal-.19', sound: 'holster', at: seal }, { t: 'ma.ride$-.16', sound: 'monorail_pass', at: [0, 9, -3] },
    { t: 'ma.ride$+1.51', sound: 'dry_fire', at: crack }, { t: 'ma.early-1.83', sound: 'thunder_near', at: [9, 3, 5] },
    { t: 'ma.early-1.52', sound: 'thunder_crack', at: [5, -4, 3] },
  ],
  shots: [
    track(0, 'Two pulses', [-.251, 1.412, .186], [-1.31, 1.645, 1.157], [-1.04, 1.508, .957], 29, 48),
    track('ma.cuff#4', 'The second key', seal, [-.393, 1.963, .816], [-.317, 1.741, .732], 31, 51),
    track('you.weight-.47', 'Forty thousand', [-.817,1.47,.164], [.109,1.03,.354], [-.025,1.066,.297], 36, 45),
    track('ma.pass-.39', 'Come here', [-.56, 1.41, -.36], [.762, 1.91, 1.62], [.222, 1.7, 1.45], 42, 61),
    track('ma.ride-.17', 'A thumb across a fault', crack, [-.681, 1.464, -.601], [-.624, 1.436, -.65], 43, 48),
    track('you.moved-.21', 'Movement', [-.83,1.53,-.334], [.263,1.248,-.773], [.116,1.263,-.834], 33, 46),
    track('ma.chalk-.13', 'Last Tuesday', [-.419, 1.24, -.919], [-.647, 1.417, -.536], [-.549, 1.422, -.56], 31, 44),
    track('ling.pier-.19', 'My dad', [-.395,1.339,.77], [-.394,1.376,-.643], [-.323,1.336,-.492], 36, 48),
    track('ma.welds-.27', 'Beautiful welds', [-.032,1.521,-.078], [-.79,1.564,1.166], [-.68,1.52,.912], 27, 42),
    track('ma.welds#4', 'The collar', [-.57, 1.89, -.91], [-.58, 1.7, .16], [-.27, 1.65, .019], 37, 52),
    track('ling.two-welds-.62', 'Two', [-.344,1.409,.711], [-.099,1.473,-.797], [-.143,1.458,-.415], 24, 35),
    track('ma.shear-.36', 'Other eight', [.003,1.467,.013], [-1.12,1.411,.712], [-.92,1.387,.584], 34, 49),
    track('you.lifts-.13', 'Run the lifts', [-.879,1.545,.12], [.283,1.363,.72], [.125,1.343,.642], 33, 47),
    track('ma.load-.31', 'One full load', [.018,1.536,.09], [-1.175,1.713,.627], [-.946,1.632,.571], 32, 45),
    track('ling.unlock-.49', 'The stairs', [-.219,1.431,.734], [.94,1.329,-.002], [.592,1.372,.047], 28, 43),
    track('ma.sign-1.37', 'The signature', [-.015,1.54,.136], [-.853,1.321,.667], [-.804,1.309,.552], 31, 43),
    track('ma.sign#3', 'Her name', [-.623,1.339,.376], [-.17,1.987,.93], [-.2,1.81,.828], 28, 44),
    track('ma.early-1.78', 'Early', [-.37, 1.33, .27], [-.294, .966, 2.604], [-.601, .889, 2.383], 48, 73),
    track('ma.early-.23', 'Eleven minutes', [.042,1.557,.179], [.186,1.307,1.123], [.289,1.27,1.023], 28, 43),
    track('ling.order-1.01', 'Take a copy', [-.625,1.405,.547], [-1.138,1.938,.533], [-1.062,1.89,.543], 43, 61),
    track('ling.order+.43', 'Run to the reader', [-1.757, 1.189, .71], [-1.5, 1.692, 3.797], [-1.934, 1.298, 3.608], 48, 67),
    track('visor.silence-.16', 'The yard', [-5, .84, 1.19], [-3.9, 4.7, 3.63], [-2.45, 3.84, 3.17], 58, 73),
  ],
};
