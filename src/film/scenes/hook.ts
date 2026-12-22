// A test: it takes him off his own hook, in the air, and hands him to a fight. Two men in the yard, and he comes in over the
// gap at them. The yard's frame: +z is the way he flies; his own controls come back in the last shot, before the picture does.
import type { SceneData } from '../../scene/data';
import { BRACKET, YARD } from '../ground';

const UP = 0.62, OVER = 0.72, LANDS = UP + OVER, RISE = 2.35, TURN = 4.15;
const TOP = [0, 5.1, 5.6] as const;

export const HOOK: SceneData = {
  id: 'hook', title: 'In over the gap', kind: 'framed', origin: { ...YARD }, holds: { near: 9 }, brave: true,
  marks: { here: { x: 0, y: 2.6, z: 0, yaw: 0 } },
  cast: {
    hero: { at: 'here', facing: 0 },
    first: { role: 'foe', at: [-1.5, 0, 14.6], facing: 200, height: 1.8 }, second: { role: 'foe', at: [1.7, 0, 16.4], facing: 20, height: 1.8 },
  },
  length: 6.2,
  flights: { hero: [{ t: 0, how: 'haul', to: TOP, for: UP, hook: [BRACKET.x - YARD.x, BRACKET.y - YARD.y, BRACKET.z - YARD.z] }, { t: UP, how: 'leap', to: [0, 0, 9.4], for: OVER }] },
  moves: { first: [{ t: 2.9, to: [-0.9, 0, 13.1], speed: 1.5 }], second: [{ t: 2.9, to: [1.5, 0, 13.9], speed: 1.9 }] },
  turns: { hero: [{ t: 0, to: [0, 0, 30], over: 0.2 }], first: [{ t: LANDS + 0.18, to: 'hero:feet', over: 0.4 }], second: [{ t: LANDS + 0.3, to: 'hero:feet', over: 0.5 }] },
  looks: { hero: [{ t: 0, at: [0, 1.5, 15] }, { t: RISE, at: 'first:head' }], first: [{ t: 0, at: [-8, 1, 13] }, { t: LANDS + 0.05, at: 'hero:head' }], second: [{ t: 0, at: [6, 1, 22] }, { t: LANDS + 0.18, at: 'hero:head' }] },
  stances: {
    hero: [
      { t: 0, right: [BRACKET.x - YARD.x, BRACKET.y - YARD.y, BRACKET.z - YARD.z], left: { by: [0.42, 1.1, -0.25] }, over: 0.1 },
      { t: UP - 0.06, right: { by: [-0.3, 1.3, 0.35] }, left: { by: [0.5, 1.5, 0.1] }, bend: 14, over: 0.25 },
      { t: LANDS, crouch: 0.46, bend: 34, left: { by: [0.3, 0.5, 0.42] }, over: 0.09, how: 'snap' },
      { t: LANDS + 0.7, crouch: 0.1, bend: 8, over: 0.7 }, { t: LANDS + 0.75, left: null, right: { by: [-0.26, 1.05, 0.32] }, over: 0.5 },
      { t: TURN - 0.3, right: null, crouch: 0, bend: 0, over: 0.5 },
    ],
    first: [{ t: LANDS + 0.35, right: { by: [-0.25, 1.25, 0.4] }, crouch: 0.1, bend: 6, over: 0.5 }], second: [{ t: LANDS + 0.55, right: { by: [-0.25, 1.15, 0.45] }, crouch: 0.08, bend: 8, over: 0.5 }],
  },
  shakes: [{ t: LANDS, power: 0.8, for: 0.4 }],
  sounds: [{ t: 0, sound: 'line', at: 'hero:handR' }, { t: UP, sound: 'robe', at: 'hero:chest' }, { t: LANDS, sound: 'land', at: 'hero:feet' }, { t: LANDS + 0.4, sound: 'draw', at: 'first:handR' }, { t: LANDS + 0.6, sound: 'draw', at: 'second:handR' }],
  titles: [{ t: RISE + 0.15, for: 1.5, name: 'Two on the gate', note: 'A test, in grey' }],
  events: [{ t: TURN + 0.9, do: 'fight' }],
  live: TURN + 0.9,
  shots: [
    { t: 0, name: 'on the line', frame: ['hero:top', 'hero:feet'], az: 74, el: -4, fov: 40, fill: 0.5, track: 14, tall: { fov: 58, fill: 0.4 } },
    { t: 0.98, name: 'the landing', frame: ['hero:top', 'hero:feet', 'first:hips', 'second:hips'], az: 158, el: -2, fov: 40, fill: 0.62, track: 12, tall: { frame: ['hero:top', 'hero:feet', 'first:hips'], fov: 58 } },
    { t: RISE, name: 'the two', frame: ['first:top', 'second:top', 'first:hips', 'second:hips'], az: 176, el: -2, fov: 26, fill: 0.62, push: 0.9, track: 3, tall: { fov: 40, fill: 0.86 } },
    { t: TURN, name: 'behind him', frame: ['hero:top', 'hero:hips', 'first:top', 'second:top', 'first:feet'], az: 184, el: 7, fov: 34, fill: 0.7, track: 5, follow: { who: 'hero', into: [1.15, 2.05] }, tall: { fov: 54, fill: 0.84 } },
  ],
};
