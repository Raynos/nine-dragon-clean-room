// Camera coordinates in metres. Cut on recorded words so a different take
// or a longer breath never advances an actor into the next exchange.
import type { At, LineCue, SceneData, Shot, Target } from '../scene/data';
import type { SceneId } from '../quests/types';
import { SQUARE_Y } from '../ground/atlas';
import { TABLE } from './campaign';
import { SCRIPT, type ChapterLine } from './dialogue';

export function dialogue(ids: readonly ChapterLine[], start: At, pauses: Partial<Record<ChapterLine, number>> = {}): LineCue[] {
  return ids.map((id, i) => ({
    id, who: SCRIPT[id][0], at: i === 0 ? start : ids[i - 1] + '$+' + (pauses[id] ?? .35),
  }));
}
type Point = readonly [number, number, number];
export function track(t: At, name: string, at: Point, from: Point, to: Point, fov: number, tallFov = fov * 1.35): Shot {
  return { t, name, frame: [at], from, to, az: 0, el: 0, fov, tall: { fov: tallFov } };
}
export function close(t: At, name: string, who: string, az: number, el = -3, push = .93): Shot {
  return { t, name, frame: [who + ':top', who + ':chest'] as Target[], az, el, push, fov: 27, fill: .71, orbit: 4,
    tall: { fov: 33, fill: .53, lead: [0, .1] } };
}
const launch = { x: -104, y: SQUARE_Y, z: -28.5 };
export const ARRIVAL_SPEECH = ['shan.window', 'you.window', 'shan.strike', 'shan.late'] as const;
export const ARRIVAL: SceneData = {
  id: 'arrival', kind: 'framed', origin: launch, length: 'shan.late$+2.4',
  cast: {
    courier: { role: 'courier', at: [0, 0], facing: Math.PI / 2 },
    shan: { at: [1.74, -2.03], facing: .11, height: 1.76 },
  },
  moves: { shan: [{ t: 1, to: [1.88, 1.1], speed: 1.39 }, { t: 'shan.late', to: [2.15, 1.25], speed: .45 }] },
  lines: dialogue(ARRIVAL_SPEECH, 7.1, { 'you.window': .87, 'shan.strike': .59, 'shan.late': 1.35 }),
  turns: {
    shan: [{ t: 2.52, to: 'courier:feet' }, { t: 6.12, to: [12.26, 9.57, -3.05] }, { t: 'you.window', to: 'courier:feet' }, { t: 'shan.late#7', to: [57, 1, 0] }],
  },
  looks: {
    courier: [{ t: .7, at: 'shan:eyes' }, { t: 6.75, at: [12.26, 9.57, -3.05] }, { t: 'shan.strike#7', at: 'shan:eyes' }, { t: 'shan.late$', at: null }],
    shan: [{ t: 1.85, at: 'courier:eyes' }, { t: 5.98, at: [12.26, 9.57, -3.05] }, { t: 'you.window', at: 'courier:eyes' }, { t: 'shan.late#10', at: null }],
  },
  gestures: { shan: [{ t: 'shan.window-.3', name: 'pointUp' }, { t: 'shan.strike#3', name: 'tilt' }, { t: 'shan.late#5', name: 'beckon' }], courier: [{ t: 'you.window', name: 'nod' }] },
  faces: { shan: [{ t: .6, pose: { smile: .46 } }, { t: 'shan.strike', pose: { smileR: .8, squint: .31 } }], courier: [{ t: 6.3, pose: { smile: .35, browUp: .29 } }] },
  shots: [
    track(0, 'The crossing in a puddle', [1.77, .15, -.76], [.44, .39, -2.2], [.82, .21, -2.53], 41, 54),
    track(2.26, 'Look up through the wash', [6.95, 4.4, .1], [-1, .78, -1.57], [1.92, 1.14, -.78], 65, 73),
    track(4.45, 'Freight high over the counter', [17, 13, .01], [1.23, 2.76, .46], [4.56, 4.31, 1.8], 50, 62),
    close('shan.window-.4', 'Someone to walk with', 'shan', -49, -7),
    track('shan.window#4', 'The towel stayed', [12.26, 9.57, -3.05], [8.2, 5.26, 3.1], [8.9, 5.03, 3.1], 34, 49),
    close('you.window-.2', 'Still there', 'courier', 61),
    close('shan.strike-.1', 'Three nights', 'shan', -126, -5, .81),
    { t: 'shan.late-.46', name: 'The long way', frame: ['shan:top', 'courier:top', 'shan:hips'], az: -48, el: 4, fov: 40, orbit: -27, fill: .8, tall: { fov: 48, fill: .86 } },
    { t: 'shan.late$-.49', name: 'Your street', frame: ['courier:chest'], from: [-2, 1.84, -.6], to: [-3, 2.15, 0], az: -90, el: 4, fov: 48, follow: { who: 'courier', into: [.1, 2.45] } },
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
    { t: 'shan.down-.19', sound: 'thunder_shot', at: glass }, { t: 'shan.down+.42', sound: 'thunder_crack', at: glass },
    { t: 'shan.down+.52', sound: 'hit_armor', at: 'shan:chest' }, { t: 'shan.down+1.48', sound: 'low_hp_beat' },
    { t: 'shan.down+2.66', sound: 'low_hp_beat' }, { t: 'shan.hold#8', sound: 'low_hp_beat' }, { t: 'shan.never$', sound: 'low_hp_beat' },
  ],
  shots: [
    track(0, 'Lunch', [.03, .82, .04], [1.51, 1.12, -.45], [1.05, 1.29, -.26], 31, 47),
    track(2.3, 'The good bowl', [-1.09, 1.18, 0], [.82, 1.18, .64], [.74, 1.22, .63], 27),
    track('you.dumpling-.35', 'Dumpling', [0, 1.19, 1.09], [.85, 1.18, -.39], [.77, 1.21, -.39], 28),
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
    track('you.shan-1.15', 'The name', [-1.64, .85, 2.08], [-2.33, .32, .78], [-2.27, .37, .94], 40),
    track('shan.hold-.42', 'Found you', [-1.81, .34, 1.96], [-2.86, 1.32, 1.36], [-2.63, 1.19, 1.33], 42, 55),
    track('you.press-.4', 'Hold on', [-1.59, .84, 2.1], [-2.28, .38, .76], [-2.14, .41, .94], 35),
    track('shan.no-.24', 'No', [-2.01, .21, 1.89], [-2.57, 1.14, 1.73], [-2.47, 1.05, 1.78], 37, 48),
    track('shan.never-.45', 'Promise', [-2.02, .2, 1.88], [-2.42, 1.21, 1.64], [-2.32, 1.06, 1.73], 31, 43),
    track('shan.never$+.9', 'Day off', [-1.56, .86, 2.11], [-1.33, .27, .87], [-1.4, .29, 1.05], 33, 45),
    track('you.day$+.1', 'The men at the door', [-1.44, .99, 1.87], [-3.72, 1.87, 3.25], [-4.46, 2.01, 3.61], 51, 64),
  ],
};
export const FILMS: Partial<Record<SceneId, SceneData>> = { arrival: ARRIVAL, 'the-table': LUNCH };
