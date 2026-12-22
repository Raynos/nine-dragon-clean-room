// Two scenes with stand-ins, for the tests of the scene player: a framed one, then people who talk while one walks.
import type { SceneData } from '../../src/scene/data';

/** on the open floor in front of the course's start */
const origin = { x: 0, y: 20, z: 27 };

export const DEMO: SceneData = {
  id: 'demo', title: 'The warning', kind: 'framed', origin,
  marks: { hero: { x: 0.2, y: 0, z: 1.5, yaw: Math.PI }, old: { x: -0.7, y: 0, z: -0.4, yaw: 0.3 }, girl: { x: 1, y: 0, z: -0.5, yaw: -0.6 } },
  cast: { hero: { at: [0, 0, 6.6], facing: Math.PI }, yeung: { at: 'old', height: 1.62 }, ling: { at: [5.5, 0, -3.5], facing: -1.2, height: 1.58 } },
  lines: [
    { id: 'yeung.up-there', cue: 'warn', at: 1.2, who: 'yeung', take: 1 },
    { id: 'ling.new-here', cue: 'answer', at: 'warn$+0.5', who: 'ling', take: 1 },
  ],
  moves: { hero: [{ t: 0, to: 'hero', speed: 2.1 }], ling: [{ t: 'warn$-2.2', to: 'girl', speed: 3 }, { t: 'answer$-0.4', to: [4.5, 0, -6], speed: 2.4 }] },
  turns: { yeung: [{ t: 0, to: 'hero:feet' }, { t: 'answer', to: 'ling:feet' }], ling: [{ t: 'answer#5', to: 'hero:feet' }], hero: [{ t: 'answer', to: 'ling:feet' }] },
  looks: {
    hero: [{ t: 0.5, at: 'yeung:eyes' }, { t: 'answer', at: 'ling:eyes' }],
    yeung: [{ t: 0, at: 'hero:eyes' }, { t: 'warn#4', at: [0, 9, -20] }, { t: 'warn#6', at: 'hero:eyes' }, { t: 'answer-0.2', at: 'ling:eyes' }],
    ling: [{ t: 0, at: 'yeung:eyes' }, { t: 'answer#4', at: 'hero:eyes' }],
  },
  gestures: { yeung: [{ t: 'warn#4', name: 'pointUp', for: 1.4 }], ling: [{ t: 'answer#10', name: 'beckon', for: 1.2 }] },
  shots: [
    { t: 0, name: 'arrive', frame: ['hero:top', 'hero:hips', 'yeung:head'], az: 14, el: 9, fov: 40, track: 3, follow: { who: 'hero', from: [0.2, 2.2] }, tall: { fov: 56, fill: 0.7 } },
    { t: 'warn#2-0.4', name: 'the warning', frame: ['yeung:top', 'yeung:chest'], az: 34, el: 3, fov: 22, fill: 0.5, push: 0.9, lead: [-0.22, 0.05], tall: { frame: ['yeung:top', 'yeung:hips'], fov: 30, lead: [0, 0.1] } },
    { t: 'answer-0.3', name: 'the girl', frame: ['ling:top', 'ling:chest', 'yeung:head'], az: -24, el: 3, fov: 28, push: 0.94, tall: { frame: ['ling:top', 'ling:hips'], az: -10, fov: 32, lead: [0, 0.08] } },
    { t: 'answer#10-0.2', name: 'hand back', frame: ['hero:top', 'hero:hips', 'ling:head'], az: -20, el: 8, fov: 40, track: 3, follow: { who: 'hero', into: [0.7, 2.3] }, tall: { fov: 54, fill: 0.7 } },
  ],
  sets: [{ t: 0, set: 'sun', to: 0.45, over: 2 }],
  events: [{ t: 'warn$', do: 'warned' }, { t: 'answer$', do: 'guide', with: 'ling' }],
  length: 'answer$+1',
};

/** walk along, or away: it is not the scene's business */
export const WALK: SceneData = {
  id: 'demo-walk', kind: 'around', origin,
  cast: { ling: { at: [4.5, 0, -6], facing: 2.4, height: 1.58 }, yeung: { at: [-0.7, 0, -0.4], facing: 0.3, height: 1.62 } },
  lines: [{ id: 'ling.new-here', cue: 'on', at: 1.5, who: 'ling', take: 1 }],
  moves: { ling: [{ t: 0, to: [12, 0, -3], speed: 1.5 }] },
  turns: { ling: [{ t: 'on', to: 'hero:feet' }] },
  looks: { ling: [{ t: 'on', at: 'hero:eyes' }], yeung: [{ t: 0, at: 'ling:eyes' }] },
  leans: [{ t: 'on', for: 3, to: 'ling:eyes', pull: 0.6, zoom: 6 }],
  events: [{ t: 'on$', do: 'walked with ling' }],
  leash: 16, length: 'on$+3',
};
