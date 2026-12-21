import type { SceneData } from '../scene/data';
import { SQUARE_Y as Y } from '../ground/atlas';
import { SIGHT, WIRE } from './campaign';
import { close, dialogue, track } from './shots';

// Keep the west edge of the first four-pipe bundle in frame. This is the same
// lane the player can break by stepping right after Ling's warning.
export const WINDOW_SEAT: SceneData = {
  id: 'window-seat', kind: 'framed', brave: true, climbs: .1,
  origin: { x: -26, y: Y - 44, z: 18 }, length: 'ling.move$+.5',
  cast: {
    courier: { role: 'courier', at: [-.76, 1.35], facing: -.22 },
    hawk: { at: [-4, 16], facing: Math.PI - .22, height: 1.95 },
    'pa-ling': { at: [-.63, 1.41], as: 'ling' },
  },
  lines: dialogue(SIGHT, 1.7, { 'hawk.table': 1.22, 'you.window-seat': .84, 'you.counted': 1.28, 'hawk.dumplings': 1.15, 'ling.move': .61 })
    .map(l => l.who === 'ling' ? { ...l, who: 'pa-ling' } : l),
  looks: {
    hawk: [{ t: 0, at: 'courier:chest' }, { t: 'you.window-seat', at: 'courier:eyes' }, { t: 'hawk.dumplings', at: 'courier:chest' }],
    courier: [{ t: 0, at: 'hawk:eyes' }, { t: 'hawk.table#4', at: [-.6, .54, 2.17] },
      { t: 'you.counted-.82', at: 'hawk:eyes' }, { t: 'ling.move', at: [-1.5, 1.39, 11] }],
  },
  faces: { courier: [{ t: 0, pose: { squint: .66, browDown: .41 } }, { t: 'hawk.table#5', pose: { browUpL: .46, browSad: .43 } },
    { t: 'you.window-seat', pose: { press: .66, browSad: .47 } }, { t: 'you.counted-.31', pose: { browDown: .53, squint: .39 } },
    { t: 'ling.move', pose: { browUp: .67 } }] },
  gestures: { hawk: [{ t: 'hawk.agree', name: 'tilt' }], courier: [{ t: 'you.window-seat', name: 'no' }] },
  sounds: [{ t: 0, sound: 'thunder_far' }, { t: 'hawk.dumplings$-.07', sound: 'dry_fire', at: 'hawk:chest' }],
  music: [{ t: 0, mood: 'tension', intensity: .25 }, { t: 'hawk.table', mood: 'silence' }, { t: 'ling.move-.4', mood: 'tension', intensity: .7 }],
  shots: [
    track(0, 'Across the works', [-4, 1.51, 16], [-1.44, 1.19, -.88], [-1.65, 1.54, .66], 31, 46),
    close('you.fins-.28', 'I see you', 'courier', 13, -6),
    track('hawk.table-.45', 'The helmet', [-4, 1.69, 16], [-4.38, 1.15, 14.1], [-4.17, 1.28, 14.63], 30, 44),
    close('hawk.table#5', 'A seat in the shade', 'courier', -33, -15, .8),
    track('hawk.agree-.13', 'Spotter', [-.76, 1.47, 1.35], [-3.71, 1.66, 15.56], [-3.67, 1.58, 15.24], 6.9, 11),
    close('you.counted-.66', 'How long', 'courier', 6, -6, .74),
    close('hawk.dumplings-.41', 'A count of dumplings', 'hawk', 149, 2, .78),
    track('hawk.dumplings$-.4', 'Out of the light', [-.76, 1.24, 1.35], [-2.79, 1.54, 2.78], [-2.09, 1.32, 2.47], 43, 57),
  ],
};

// On the return shot put the yellow door of the gauge yard in the space
// between them. Ling stays on the line until the player makes the call.
export const ON_THE_WIRE: SceneData = {
  id: 'on-the-wire', kind: 'framed', brave: true, climbs: .1,
  origin: { x: 25, y: Y - 35, z: 53 }, length: 'hawk.chose$+1.92',
  cast: {
    courier: { role: 'courier', at: [-1.74, .06], facing: 1.59 },
    hawk: { at: [.12, 0], facing: -1.6, height: 1.95 },
    'pa-ling': { at: [-.67, .13], as: 'ling' },
  },
  lines: dialogue(WIRE, 1.4, { 'hawk.ma': 1.4, 'ling.name': .88, 'hawk.client': .78, 'you.wrong': .73, 'hawk.coat': 1.19, 'you.blue': 1.73, 'hawk.chose': 1.21 })
    .map(l => l.who === 'ling' ? { ...l, who: 'pa-ling' } : l),
  moves: { courier: [{ t: 'hawk.ma$+.21', to: [-1.08, .03], speed: .55 }] },
  looks: {
    courier: [{ t: 0, at: [.12, .8, 0] }, { t: 'hawk.ma-.53', at: 'hawk:eyes' }, { t: 'ling.name', at: [-.94, 1.27, .42] },
      { t: 'hawk.client', at: 'hawk:eyes' }, { t: 'hawk.coat#5', at: [-.927, 1.267, -.183] },
      { t: 'you.blue#3', at: [.3, .91, -.62] }, { t: 'hawk.chose#5', at: 'hawk:eyes' }],
    hawk: [{ t: 0, at: [-.23, .08, .45] }, { t: 'hawk.ma-.75', at: 'courier:eyes' },
      { t: 'ling.name', at: [1.76, -4.4, -2.13] }, { t: 'you.wrong#2', at: 'courier:chest' }, { t: 'hawk.chose', at: 'courier:eyes' }],
  },
  faces: { courier: [{ t: 0, pose: { browDown: .64, squint: .49 } }, { t: 'ling.name', pose: { press: .37 } },
    { t: 'you.wrong-.19', pose: { browUpL: .36, browSad: .42 } }, { t: 'hawk.coat#5', pose: { press: .62, browSad: .81 } },
    { t: 'you.blue-.43', pose: { shut: .98, browSad: .82, press: .6 } }, { t: 'you.blue-.24', pose: { browSad: .85, frown: .29, squint: .15 } },
    { t: 'you.blue$+.15', pose: { press: .72, squint: .38, browSad: .74 } },
    { t: 'hawk.chose#6', pose: { press: .8, squint: .57, browDown: .45 } }] },
  music: [{ t: 0, mood: 'silence' }, { t: 'hawk.coat$', mood: 'tension', intensity: .14 }],
  sounds: [{ t: 'ling.name-.07', sound: 'weapon_swap', at: 'courier:chest' }, { t: 'hawk.chose$', sound: 'monorail_pass' }],
  shots: [
    { t: 0, name: 'The lower yard', frame: ['courier:top','courier:feet','hawk:feet','hawk:chest'], az: 12, el: 31, fov: 44, push: .85, fill: .71, orbit: 8,
      tall: { az: 47, el: 28, fov: 51, fill: .76 } },
    close('you.who#2', 'Name your employer', 'courier', 58, -14),
    { ...close('hawk.ma-.73', 'Ma', 'hawk', -64, -4, .93), fill: .83, lead: [.09, .13],
      tall: { fov: 33, fill: .56, lead: [0, .1] } },
    track('ling.name-.28', 'Open channel', [-1.07, 1.32, .05], [-.64, 1.04, .83], [-.49, 1.1, .68], 33, 46),
    { t: 'hawk.client-.16', name: 'The order', frame: ['courier:top','courier:chest','hawk:top','hawk:chest'], az: -9, el: -3, fov: 36, fill: .64, orbit: -5,
      tall: { az: -39, el: -6, fov: 44, fill: .81 } },
    close('you.wrong-.24', 'Which courier', 'courier', 55, -10, .76),
    close('hawk.coat-.48', 'The answer', 'hawk', -57, -7),
    track('hawk.coat#4', 'Blue', [-.925, 1.269, -.165], [-.36, 1.423, -.58], [-.39, 1.43, -.425], 31, 47),
    track('you.blue-.58', 'In the way', [-1.006, 1.552, -.009], [-.288, 1.207, .082], [-.395, 1.351, -.016], 38, 51),
    track('hawk.chose-.19', 'He saw it', [.12, 1.63, 0], [-.96, 1.48, .45], [-.87, 1.6, .41], 32, 46),
    close('hawk.chose#5', 'The choice', 'courier', 43, -9, .73),
  ],
};
