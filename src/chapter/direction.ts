// Camera coordinates in metres. Cut on recorded words so a different take
// or a longer breath never advances an actor into the next exchange.
import type { SceneData } from '../scene/data';
import type { Contact } from '../hero/state';
import type { SceneId } from '../quests/types';
import { SQUARE_Y } from '../ground/atlas';
import { DEBT, INSPECTION, TABLE } from './campaign';
import { close, dialogue, track, type Point } from './shots';
import { EVICTION, MARKS, KNIFE, SHEET } from './ward-scenes';
import { THE_WHEEL, BROADCASTS } from './ending-scenes';
import { LAST_TUESDAY } from './order-scene';
import { WINDOW_SEAT, ON_THE_WIRE } from './hawk-scenes';
import { NEGATIVE_CUT, SHUTTERS_CUT, UNDER_SCALES } from './pole-scenes';
export { close, dialogue, track } from './shots';

const launch = { x: -104, y: SQUARE_Y, z: -28.5 };
const towel: Point = [12.26, 9.57, -3.05];
/** Continue the actor's shoulder gesture into the wrist. Time is relative
 * to the first word. Leave the hand free again during the towel insert. */
export function pointAtTowel(t: number): Contact | undefined {
  const reach = Math.max(0, Math.min(1, (t + .54) * 1.48, (2.43 - t) * 1.41));
  if (!reach) return;
  const x = 2.223, y = 1.802 + .017 * Math.sin(t * 3.21), z = .726 - .014 * Math.sin(t * 2.14);
  return {
    weight: reach * reach * (3 - 2 * reach), steady: .54,
    left: {
      x: launch.x + x, y: launch.y + y, z: launch.z + z,
      palm: { fingers: [towel[0] - x, towel[1] - y, towel[2] - z], back: [-.16, .7, .81] },
      elbow: [-.19, -.74, -.71], curl: .16 + .12 * Math.min(1, Math.max(0, t)),
    },
  };
}
export const ARRIVAL_SPEECH = ['shan.window', 'you.window', 'shan.strike', 'shan.late'] as const;
export const ARRIVAL: SceneData = {
  id: 'arrival', kind: 'framed', origin: launch, length: 'shan.late$+2.4',
  cast: {
    courier: { role: 'courier', at: [0, 0], facing: Math.PI / 2 },
    shan: { at: [1.74, -2.03], facing: .11, height: 1.76 },
  },
  moves: { shan: [{ t: 1, to: [1.88, 1.1], speed: 1.39 }, { t: 'shan.late#10', to: [2.15, 1.25], speed: .45 }] },
  lines: dialogue(ARRIVAL_SPEECH, 7.1, { 'you.window': .87, 'shan.strike': .59, 'shan.late': 1.35 }),
  turns: {
    shan: [{ t: 2.52, to: 'courier:feet' }, { t: 6.12, to: towel }, { t: 'you.window', to: 'courier:feet' }, { t: 'shan.late#8', to: [4.58, 1, 2.6] }, { t: 'shan.late#12', to: [57, 1, 0] }],
  },
  looks: {
    courier: [{ t: .7, at: 'shan:eyes' }, { t: 7.31, at: towel }, { t: 'you.window#2', at: 'shan:eyes' }, { t: 'shan.late#10', at: [57, 1.5, 0] }, { t: 'shan.late$', at: null }],
    shan: [{ t: 1.85, at: 'courier:eyes' }, { t: 5.98, at: towel }, { t: 'you.window-.18', at: 'courier:eyes' }, { t: 'shan.late#7', at: [57, 1.47, 0] }, { t: 'shan.late$', at: null }],
  },
  gestures: { shan: [{ t: 'shan.window-.6', name: 'pointUp' }, { t: 'shan.strike#3', name: 'tilt' }, { t: 'shan.late#5', name: 'beckon' }], courier: [{ t: 'you.window', name: 'nod' }] },
  faces: {
    shan: [{ t: .6, pose: { smile: .36 } }, { t: 'shan.window-.43', pose: { browUpL: .39, smile: .27, squint: .24 } },
      { t: 'you.window', pose: { smile: .53 } }, { t: 'shan.strike', pose: { smileR: .64, squint: .3 } },
      { t: 'shan.strike#9', pose: { browSad: .39, smile: .12 } }, { t: 'shan.strike#15', pose: { smile: .57, browUpL: .24 } },
      { t: 'shan.late', pose: { smileR: .35, smile: .23 } }],
    courier: [{ t: 6.3, pose: { browUp: .21 } }, { t: 'you.window-.32', pose: { smile: .24, browUpL: .39 } },
      { t: 'you.window#2', pose: { smile: .49, squint: .34 } }, { t: 'shan.strike#9', pose: { smile: .23 } }],
  },
  shots: [
    track(0, 'The crossing in a puddle', [2.73, .139, -.627], [.14, .148, -.95], [.55, .105, -.49], 42, 58),
    track(2.26, 'Look up through the wash', [5.75, 2.95, .37], [-3.17, .486, -.41], [-1.84, 1.183, -.083], 66, 78),
    track(4.45, 'Above the bridge', [11.51, 23, -.61], [6.32, 7.46, .25], [8.45, 8.71, 1.1], 74, 82),
    track('shan.window-.4', 'Someone to walk with', [1.989, 1.602, 1.01], [3.478, 1.346, -.115], [3.14, 1.317, -.207], 34, 46),
    track('shan.window#4', 'The towel stayed', towel, [8.2, 5.26, 3.1], [8.9, 5.03, 3.1], 34, 49),
    track('you.window-.2', 'Still there', [.036, 1.566, .01], [1.63, 1.262, .365], [1.302, 1.313, .391], 27, 36),
    track('shan.strike-.1', 'Three nights', [1.861, 1.542, 1.073], [.207, 1.449, .69], [.544, 1.454, .612], 28, 36),
    track('shan.late-.46', 'The long way', [1.566, 1.376, .874], [-1.118, 1.607, -1.312], [-.795, 1.519, -.984], 40, 52),
    { t: 'shan.late$-.49', name: 'Your street', frame: [[4.2, 1.89, .51]], from: [-2.672, 2.05, -.135], to: [-3.23, 2.114, -.082],
      az: -90, el: 4, fov: 53, tall: { fov: 69 }, follow: { who: 'courier', into: [.1, 2.45] } },
  ],
};

// The meeting is played around the same table the player saw from the street.
// +Z is the main door. The shot travels across the window from the west.
const CU = [0, 1.09] as const, QA = [0, -1.09] as const, SH = [-1.09, 0] as const;
const glass: Point = [-14.8, 3.04, -1.52], hand: Point = [.12, .91, .11];
export const LUNCH: SceneData = {
  id: 'the-table', kind: 'framed', origin: { x: -27.15, y: SQUARE_Y, z: -58.2 }, climbs: .05,
  length: 'you.day$+3.57', brave: true,
  cast: {
    courier: { role: 'courier', at: CU, facing: Math.PI },
    shan: { at: SH, facing: 1.45, height: 1.76 }, qiao: { at: QA, facing: 0, height: 1.72 },
  },
  lines: dialogue(TABLE, 3.96, {
    'you.dumpling': .78, 'shan.test': .87, 'qiao.count': 1.4, 'shan.six': .48, 'qiao.hand': 2.8,
    'you.receipt': .96, 'qiao.ink': 1.4, 'qiao.bowl': 1.17, 'shan.wait': 1.94, 'qiao.where': .74,
    'shan.down': .62, 'you.shan': 5.7, 'shan.hold': 1.67, 'you.press': .98, 'shan.no': .52, 'shan.never': 1.92, 'you.day': 4.35,
  }),
  turns: {
    courier: [{ t: 'shan.down+.24', to: [-1.97, 0, 1.37] }, { t: 'you.day$+2.1', to: [7, 1.5, -3] }],
    shan: [{ t: 'shan.down-.64', to: 'courier:feet' }, { t: 'shan.down-.25', to: [3.14, .2, 1.78] }],
  },
  moves: {
    shan: [{ t: 'shan.down-.27', to: [-.78, 1.72], speed: 4.31 }],
    courier: [{ t: 'shan.down+.29', to: [-1.8, 2.51], speed: 3.65 }, { t: 'you.day$+1.7', to: [-1.14, 2.66], speed: 1.12 }],
  },
  looks: {
    shan: [
      { t: 0, at: [0, .84, -.1] }, { t: 'shan.nice', at: 'courier:eyes' }, { t: 'shan.test', at: hand },
      { t: 'qiao.count', at: 'qiao:eyes' }, { t: 'qiao.hand', at: hand }, { t: 'qiao.ink', at: 'qiao:eyes' },
      { t: 'qiao.where#4', at: glass }, { t: 'shan.down-.35', at: 'courier:eyes' }, { t: 'shan.down+.91', at: null },
    ],
    courier: [{ t: 0, at: 'shan:eyes' }, { t: 'you.dumpling', at: hand }, { t: 'qiao.count#2', at: 'qiao:eyes' },
      { t: 'qiao.hand', at: hand }, { t: 'you.receipt', at: 'qiao:eyes' }, { t: 'shan.down', at: glass },
      { t: 'you.shan-1', at: [-2.12, .23, 1.69] }, { t: 'you.day$+1.2', at: null }],
    qiao: [{ t: 0, at: hand }, { t: 'qiao.count-.1', at: 'shan:eyes' }, { t: 'qiao.hand', at: hand },
      { t: 'qiao.ink', at: 'courier:eyes' }, { t: 'qiao.bowl', at: hand }, { t: 'shan.wait', at: glass }, { t: 'shan.down', at: null }],
  },
  gestures: {
    shan: [{ t: 'shan.nice', name: 'pat' }, { t: 'shan.test', name: 'shrug' }, { t: 'shan.six', name: 'nod' }, { t: 'shan.wait', name: 'lean' }, { t: 'shan.down-.21', name: 'shove' }, { t: 'shan.down+.47', name: 'hit' }],
    courier: [{ t: 'you.dumpling', name: 'tilt' }, { t: 'you.receipt', name: 'halt' }, { t: 'shan.down+.3', name: 'hit' }, { t: 'you.press', name: 'lean' }],
    qiao: [{ t: 'qiao.count', name: 'tilt' }, { t: 'qiao.hand', name: 'halt' }, { t: 'qiao.ink', name: 'wring' }, { t: 'qiao.bowl#7', name: 'sigh' }, { t: 'shan.down-.09', name: 'hit' }],
  },
  faces: {
    shan: [{ t: 0, pose: { smile: .51 } }, { t: 'shan.test', pose: { puff: .6, smileL: .73 } }, { t: 'qiao.hand', pose: { browSad: .25 } },
      { t: 'shan.wait', pose: { browDown: .48, squint: .34 } }, { t: 'shan.down', pose: { browUp: 1 } }, { t: 'you.shan', pose: { shut: .68, browSad: .89 } }, { t: 'shan.never$', pose: { shut: 1 } }],
    qiao: [{ t: 0, pose: { browSad: .55, press: .3 } }, { t: 'qiao.ink', pose: { browSad: .87, frown: .55 } }, { t: 'shan.down', pose: { shut: 1 } }],
    courier: [{ t: 0, pose: { smile: .36 } }, { t: 'you.receipt', pose: { browUpL: .51 } }, { t: 'shan.down', pose: { browUp: .91 } },
      { t: 'you.shan', pose: { browSad: 1, frown: .51 } }, { t: 'you.day', pose: { shut: .8, frown: .83, browSad: .97 } }, { t: 'you.day$', pose: { browDown: .76 } }],
  },
  music: [{ t: 0, mood: 'peace' }, { t: 'qiao.hand', mood: 'tension', intensity: .29 }, { t: 'shan.down-.25', mood: 'silence' }],
  sounds: [
    { t: 1.17, sound: 'table_tap', at: [-.565,.78,.24] }, { t: 1.47, sound: 'table_tap', at: [-.565,.78,.24] },
    { t: 'shan.down-.19', sound: 'thunder_shot', at: glass }, { t: 'shan.down+.42', sound: 'thunder_crack', at: glass },
    { t: 'shan.down+.52', sound: 'hit_armor', at: 'shan:chest' }, { t: 'shan.down+1.48', sound: 'low_hp_beat' },
    { t: 'shan.down+2.66', sound: 'low_hp_beat' }, { t: 'shan.hold#8', sound: 'low_hp_beat' }, { t: 'shan.never$', sound: 'low_hp_beat' },
  ],
  shots: [
    track(0, 'Lunch', [.03, .82, .04], [1.51, 1.12, -.45], [1.05, 1.29, -.26], 31, 47),
    track(.69, 'Two places', [-.52,.814,.226], [-.19,1.25,.59], [-.23,1.19,.57], 34, 48),
    track(2.3, 'The good bowl', [-1.09, 1.075, 0], [.82, 1.18, .64], [.74, 1.22, .63], 27),
    track('you.dumpling-.35', 'Dumpling', [.02, 1.19, 1.05], [1.07, .57, .42], [1.03, .57, .41], 29),
    track('shan.test-.3', 'No witnesses', [-1.09, 1.17, 0], [.46, 1.18, .88], [.34, 1.16, .87], 25),
    track('qiao.count-.42', 'A man with a ledger', [0, 1.17, -1.09], [1.1, 1.18, .66], [.88, 1.2, .74], 26),
    track('shan.six-.36', 'Five', [-.56, 1.11, -.58], [1.65, 1.31, 1.34], [1.63, 1.48, 1.19], 33, 52),
    track('qiao.hand-.65', 'The passenger', hand, [.58, 1.44, -.47], [.41, 1.22, -.39], 40, 58),
    track('you.receipt-.21', 'Business', [0, 1.15, 1.09], [-.52, 1.18, -.31], [-.58, 1.22, -.32], 26),
    track('qiao.ink-.6', 'I signed', [0, 1.17, -1.09], [.78, 1.33, .83], [.48, 1.16, .47], 25),
    track('qiao.bowl-.35', 'A stool', [0, 1.23, -1.09], [.79, 1.18, -.16], [.71, 1.21, -.24], 29),
    track('shan.wait-.6', 'Who else', [-1.09, 1.17, 0], [.34, 1.17, -.65], [.28, 1.21, -.61], 28),
    track('qiao.where-.3', 'Eyes to the glass', [0, 1.19, -1.09], [-.68, 1.21, .37], [-.79, 1.22, .23], 24),
    track('qiao.where#5', 'Across the room', glass, [-.88, 1.27, .27], [-1.97, 1.25, .11], 28),
    track('shan.down-.35', 'The first shot', [-.49, 1.37, -.49], [2.7, 1.43, .65], [2.65, 1.38, .8], 38, 57),
    track('shan.down+.18', 'He moves first', [-.39, 1.23, 1.12], [-1.42, 1.7, 3.03], [-1.79, 1.02, 3.21], 47, 59),
    track('shan.down+1.36', 'Under the table', [-1.51, .53, 1.96], [-.34, .19, .72], [-.54, .18, .84], 54, 64),
    track('you.shan-1.15', 'The name', [-1.595, .813, 2.043], [-2.16, .112, 1.029], [-2.105, .111, 1.106], 30, 43),
    track('shan.hold-.42', 'Found you', [-1.592, .324, 1.912], [-1.38, .456, 1.172], [-1.376, .43, 1.225], 28, 42),
    track('you.press-.4', 'Hold on', [-1.59, .84, 2.1], [-2.28, .38, .76], [-2.14, .41, .94], 35),
    track('shan.no-.24', 'No', [-2.01, .21, 1.89], [-2.57, 1.14, 1.73], [-2.47, 1.05, 1.78], 37, 48),
    track('shan.never-.45', 'Promise', [-2.02, .2, 1.88], [-2.68, .91, 2.16], [-2.55, .83, 2.12], 34, 47),
    track('shan.never$+.9', 'Day off', [-1.585, .826, 2.043], [-1.557, .115, 1.094], [-1.643, .099, 1.173], 28, 43),
    track('you.day$+.1', 'The men at the door', [-1.44, .99, 1.87], [-3.72, 1.87, 3.25], [-4.46, 2.01, 3.61], 51, 64),
  ],
};
// At the shutter. Stay on the east side of their hands. Seven keeps
// looking past the courier to see who else in the street has noticed.
const wrist: Point = [.27, 1.13, .55], slip: Point = [-.25, 1.09, .56];
export const SLEEVE: SceneData = {
  id: 'seven-sleeve', kind: 'framed', origin: { x: -75.5, y: SQUARE_Y, z: -31.4 }, climbs: .1,
  length: 'seven.deal$+1.9', brave: true,
  cast: {
    seven: { at: [0, 0], facing: .09, height: 1.53 },
    courier: { role: 'courier', at: [.17, 1.62], facing: -3.05 },
  },
  moves: {
    courier: [{ t: 1.34, to: [.07, 1.1], speed: .54 }, { t: 'seven.deal$+.61', to: [1.15, 1.31], speed: 1.27 }],
  },
  turns: { courier: [{ t: 2.32, to: 'seven:feet' }, { t: 'seven.deal$+.2', to: [24, 0, 3] }] },
  lines: dialogue(DEBT, 1.14, { 'you.seven': .9, 'seven.know': 1.2, 'you.seven-pay': 1.64, 'seven.girl': .76, 'seven.chit': .46, 'seven.deal': .68 }),
  looks: {
    seven: [{ t: 0, at: wrist }, { t: 'you.seven', at: 'courier:eyes' }, { t: 'seven.know#5', at: [6, 1.61, 2] },
      { t: 'you.seven-pay', at: wrist }, { t: 'seven.debt#4', at: 'courier:eyes' },
      { t: 'seven.girl#8', at: [-10, 1.5, 4] }, { t: 'seven.coat-.8', at: wrist },
      { t: 'seven.coat#8', at: 'courier:eyes' }, { t: 'seven.chit-.2', at: slip }, { t: 'you.why', at: 'courier:eyes' }],
    courier: [{ t: .38, at: wrist }, { t: 'you.seven', at: [10, 1.09, -4] }, { t: 'seven.know#5', at: 'seven:eyes' },
      { t: 'seven.debt', at: wrist }, { t: 'seven.debt#8', at: 'seven:eyes' }, { t: 'seven.chit', at: slip },
      { t: 'you.why', at: 'seven:eyes' }, { t: 'seven.deal$', at: null }],
  },
  gestures: { seven: [{ t: .43, name: 'beckon' }, { t: 'seven.know', name: 'nod' }, { t: 'seven.debt', name: 'tilt' }, { t: 'seven.deal', name: 'shrug' }],
    courier: [{ t: 'you.seven', name: 'sigh' }, { t: 'you.why', name: 'tilt' }] },
  faces: {
    courier: [{ t: 0, pose: { browSad: .73, frown: .52 } }, { t: 'seven.know#9', pose: { shut: .95, browSad: .67 } },
      { t: 'you.seven-pay-.2', pose: { press: .31, browDown: .46 } }, { t: 'you.why', pose: { browUpL: .62 } }],
    seven: [{ t: 0, pose: { squint: .32 } }, { t: 'you.seven', pose: { browSad: .63, press: .57 } },
      { t: 'seven.debt', pose: { browDown: .53 } }, { t: 'seven.coat#7', pose: { smileL: .55 } }, { t: 'seven.deal', pose: { smile: .47 } }],
  },
  music: [{ t: 0, mood: 'silence' }, { t: 'seven.debt', mood: 'tension', intensity: .15 }],
  shots: [
    track(0, 'The light through the coat', [.04, 1.35, .56], [3.23, .97, 1.32], [1.81, 1.41, .85], 42, 56),
    close('you.seven-.39', 'Still on the floor', 'courier', 138, -2, .87),
    close('seven.know-.75', 'A clean shirt', 'seven', 38, -6),
    close('seven.know$+.4', 'The cost', 'courier', 146),
    track('seven.debt-.2', 'The print on his wrist', [.33, 1.26, .65], [1.14, 1.39, .31], [.92, 1.18, .74], 33, 48),
    close('seven.debt#5', 'A name in the book', 'seven', 42, 2),
    track('seven.girl#6', 'Somebody passing', [.02, 1.45, .58], [1.91, 1.54, 1.68], [1.62, 1.57, 1.18], 37, 54),
    track('seven.coat-.38', 'Hide the signal', [.31, 1.26, .64], [1.16, 1.67, .86], [.97, 1.55, .58], 38, 55),
    close('seven.coat#6', 'About your face', 'courier', 149, -9),
    track('seven.chit-.33', 'The punched corner', slip, [-.99, 1.47, .48], [-.81, 1.42, .61], 26, 39),
    close('seven.chit#6', 'A debt goes back years', 'seven', -38),
    close('you.why-.23', 'What does Pang owe', 'courier', -139),
    close('seven.deal-.17', 'Page three', 'seven', -45, -2),
    track('seven.deal$-.12', 'Make the train', [.21, 1.42, .65], [-1.49, 1.76, 2.04], [-1.34, 1.68, 2.6], 45, 61),
  ],
};

// The inspection belongs to the third car. All the marks, camera rails and
// eye lines below travel around the bend with it. The rear cab is at -Z.
const windowAt: Point = [2, 1.68, -.37];
export const CHECK: SceneData = {
  id: 'carriage-three', kind: 'framed', aboard: { ride: 'monorail', car: 2 }, length: 'tenant.duck$+1.09', brave: true, climbs: .05,
  cast: {
    courier: { role: 'courier', at: [.22, -.67], facing: -.65 },
    tenant: { at: [-.23, .42], facing: -.13, height: 1.56 },
    guard: { at: [.21, 3.97], facing: -3.08, height: 1.84 },
  },
  lines: dialogue(INSPECTION, .87, { 'tenant.cover': .58, 'you.price': .82, 'tenant.fare': .59, 'tenant.girl': 1.05, 'tenant.window': .86, 'guard.second': 2.89, 'tenant.duck': .08 }),
  moves: {
    courier: [{ t: 'tenant.cover', to: [.42, -.38], speed: .43 }, { t: 'tenant.duck', to: [.34, -.88], speed: 1.3 }],
    tenant: [{ t: 'guard.car#5', to: [-.14, .25], speed: .45 }, { t: 'guard.second', to: [-.57, -.05], speed: .86 }],
    guard: [{ t: .64, to: [.13, 2.17], speed: .85 }, { t: 'tenant.girl#3', to: [-.18, 1.64], speed: .57 },
      { t: 'guard.second-.64', to: [.19, 1.19], speed: 1.2 }],
  },
  turns: {
    courier: [{ t: 'tenant.cover', to: 'tenant:feet' }, { t: 'tenant.window#3', to: windowAt }, { t: 'guard.second', to: 'guard:feet' }],
    tenant: [{ t: 0, to: 'guard:feet' }, { t: 'guard.car$', to: 'courier:feet' }, { t: 'tenant.window', to: windowAt }, { t: 'guard.second-.37', to: 'guard:feet' }],
    guard: [{ t: 2.8, to: [-1.17, 1.3, 1.75] }, { t: 'tenant.window#5', to: 'courier:feet' }],
  },
  looks: {
    guard: [{ t: 0, at: [-1.17, 1.2, 1.75] }, { t: 'tenant.girl', at: [1.17, 1.23, -1.75] }, { t: 'tenant.window$', at: 'courier:eyes' }],
    tenant: [{ t: 0, at: 'guard:eyes' }, { t: 'guard.car$', at: 'courier:eyes' }, { t: 'tenant.girl#3', at: [.46, .91, -.31] },
      { t: 'tenant.window', at: windowAt }, { t: 'guard.second-.38', at: 'guard:eyes' }],
    courier: [{ t: 0, at: 'guard:eyes' }, { t: 'tenant.cover#3', at: 'tenant:eyes' }, { t: 'tenant.window#4', at: windowAt }, { t: 'guard.second', at: 'guard:eyes' }],
  },
  gestures: { guard: [{ t: 'guard.car', name: 'halt' }, { t: 'guard.second', name: 'shove' }],
    tenant: [{ t: 'tenant.fare', name: 'tilt' }, { t: 'tenant.window', name: 'beckon' }, { t: 'tenant.duck', name: 'halt' }],
    courier: [{ t: 'you.price', name: 'tilt' }] },
  faces: {
    guard: [{ t: 0, pose: { browDown: .71, squint: .42 } }, { t: 'guard.second', pose: { browUp: .53 } }],
    tenant: [{ t: 0, pose: { press: .45 } }, { t: 'tenant.fare', pose: { smileR: .61 } }, { t: 'tenant.girl', pose: { browSad: .65, frown: .31 } }, { t: 'tenant.duck', pose: { browUp: .91 } }],
    courier: [{ t: 0, pose: { browSad: .62 } }, { t: 'tenant.fare', pose: { browUpL: .68 } }, { t: 'guard.second', pose: { squint: .42 } }],
  },
  music: [{ t: 0, mood: 'tension', intensity: .31 }, { t: 'tenant.girl', mood: 'silence' }, { t: 'guard.second', mood: 'combat', intensity: .55 }],
  shots: [
    track(0, 'Come down the aisle', [.15, 1.51, 2.6], [-.37, 1.18, .98], [.41, 1.62, 1.06], 49, 61),
    { ...track('guard.car#7', 'Hide behind me', [.06, 1.34, -.03], [-1.18, 1.5, -.93], [-.99, 1.32, -.91], 46),
      tall: {frame: [[.096,1.356,-.126]], fov:84} },
    { ...track('tenant.cover#6', 'Pretend it is Sunday', [-.12, 1.44, .25], [-.56, 1.53, -.69], [-.46, 1.49, -.57], 32),
      tall: {frame: [[-.081,1.412,.091]], fov:47} },
    track('you.price-.29', 'How much could I be worth', [.39, 1.6, -.38], [-.57, 1.18, -.18], [-.54, 1.24, .03], 33, 48),
    { ...track('tenant.fare-.29', 'Five years', [-.13, 1.47, .25], [.68, 1.43, .56], [.76, 1.42, .23], 33),
      tall: {frame: [[-.028,1.42,.154]], fov:51} },
    { ...track('tenant.girl-.29', 'What it cost her brother', [-.15, 1.378, .22], [.04, 1.27, -.93], [.09, 1.28, -.74], 35),
      tall: {frame: [[-.03,1.413,.172]], fov:51} },
    { ...track('tenant.window-.31', 'They look together', [.08, 1.5, -.1], [1.22, 1.58, -.05], [1.23, 1.49, .54], 47),
      tall: {frame: [[.19,1.47,-.121]], fov:96} },
    track('tenant.window#7', 'The old flats', [14, 3.8, -2.94], [1.05, 1.51, -.26], [1.32, 1.53, -.39], 58, 71),
    track('guard.second-.55', 'Over her shoulder', [.11, 1.58, 1.32], [.67, 1.47, .27], [.44, 1.54, .46], 42, 59),
    track('tenant.duck-.21', 'Get low', [-.23, .92, .12], [-.83, .88, -1.29], [-.88, .68, -1.8], 53, 68),
  ],
};
export const FILMS: Partial<Record<SceneId, SceneData>> = {
  'the-wheel': THE_WHEEL, 'the-last-car': BROADCASTS[0],
  'last-tuesday': LAST_TUESDAY,
  'window-seat': WINDOW_SEAT, 'on-the-wire': ON_THE_WIRE,
  'the-key-bowl': EVICTION, 'wet-paint': MARKS, 'operating-light': KNIFE, 'a-sheet-of-carbon': SHEET,
  'the-negative': NEGATIVE_CUT, 'shutters-down': SHUTTERS_CUT, 'under-the-scales': UNDER_SCALES,
  arrival: ARRIVAL, 'the-table': LUNCH, 'seven-sleeve': SLEEVE, 'carriage-three': CHECK,
};
