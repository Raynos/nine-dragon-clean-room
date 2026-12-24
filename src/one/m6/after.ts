// The street when it is over: those who got out, with what they carried down, along the terrace's parapet under the lamps. They look at the hill, or at one
// another. In the street's own frame (ground.ts, `street`): the hill's front is z = 0, the parapet z = 21.6.
import type { Game } from '../../../pages/one/types';
import type { Solid } from '../../core/place';
import type { Resident, How } from '../residents';
import type { Lamp } from '../../look/parts/shape';
import { painted, type Put } from '../../look/terrace/furnish';
import { made } from './homes';

/** what they saved: which, where, how it is turned (degrees) */
export const SAVED: readonly Put[] = [
  ['sofa', [-10.6, 0, 20.1], 176], ['house-chest', [-8.8, 0, 20.3], 190], ['paper-lamp', [-8.8, 0.61, 20.3], 20], ['bird-cages', [-12.6, 0, 20.4], 170], ['wood-stool', [-12.9, 0, 18.6], 50], ['quilt', [-9.6, 0, 18.9], 25], ['rice-cooker', [-8.1, 0, 19.4], 210], ['alarm-clock', [-8.55, 0.61, 20.15], 200],
  ['wardrobe', [12.6, 0, 20.7], 184], ['camp-bed', [9.9, 0, 20.1], 3], ['cabinet', [14.6, 0, 20.4], 165], ['enamel-lamp', [14.4, 1.07, 20.3], 10], ['radio', [14.95, 1.07, 20.4], 170], ['house-chest', [11, 0, 18.4], 60], ['quilt', [9.4, 0.42, 20.15], 95, 0.8], ['fan', [13.6, 0, 20.1], 200], ['newspapers', [8.3, 0, 19.2], 35],
  // (somebody has put lanterns down along the heap: one by the hole, one where he comes out)
  ['paper-lamp', [7.7, 0, 12.7], 30, 1.2], ['paper-lamp', [-1.4, 0, 12.9], 75, 1.2],
];
interface Stays { who: Resident; at: readonly [x: number, z: number]; facing: number; how: How }
const HILL = Math.PI;
export const THERE: readonly Stays[] = [
  { who: 'aunt', at: [-11.1, 19.85], facing: HILL, how: { sits: 0.44, pose: null } }, { who: 'uncle', at: [-10.15, 19.85], facing: HILL + 0.35, how: { sits: 0.44, pose: null } }, { who: 'porter', at: [-12.9, 18.6], facing: HILL - 0.7, how: { sits: 0.46, pose: null } },
  { who: 'mother', at: [-8.4, 18.2], facing: HILL - 0.5, how: { pose: 'stares' } }, { who: 'father', at: [-7.6, 18.5], facing: HILL + 0.2, how: { pose: 'gasps' } },
  { who: 'granny', at: [10.3, 19.85], facing: HILL, how: { sits: 0.43, pose: null } }, { who: 'girl', at: [9.1, 18.7], facing: HILL + 0.4, how: { pose: 'pressed' } }, { who: 'peng', at: [12.9, 19.7], facing: HILL + 0.25, how: { pose: 'grips' } },
  { who: 'boy', at: [11.1, 18.35], facing: HILL - 0.2, how: { sits: 0.6, pose: null } }, { who: 'sister', at: [11.75, 17.9], facing: HILL - 0.6, how: { pose: 'stares' } },
];
/** In the city, where the terrace is narrower: at the wide place by the heap's south end, their backs to the rail, and what stands about them (the heap's metres: where.ts, HEAP_AT) */
export const BY_THE_HEAP: readonly Stays[] = [
  { who: 'aunt', at: [16.2, 18.15], facing: HILL, how: { sits: 0.44, pose: null } }, { who: 'uncle', at: [17.15, 18.15], facing: HILL + 0.35, how: { sits: 0.44, pose: null } }, { who: 'porter', at: [18.8, 17.6], facing: HILL + 0.7, how: { sits: 0.46, pose: null } },
  { who: 'mother', at: [14.1, 17.9], facing: HILL - 0.5, how: { pose: 'stares' } }, { who: 'father', at: [14.9, 18.2], facing: HILL + 0.2, how: { pose: 'gasps' } }, { who: 'peng', at: [12.7, 18.3], facing: HILL + 0.25, how: { pose: 'grips' } },
  { who: 'boy', at: [11.3, 16.9], facing: HILL - 0.2, how: { sits: 0.6, pose: null } }, { who: 'sister', at: [11.9, 16.5], facing: HILL - 0.6, how: { pose: 'stares' } }, { who: 'granny', at: [20.2, 17.1], facing: HILL + 0.4, how: { pose: null } }, { who: 'girl', at: [19.8, 16.5], facing: HILL + 0.6, how: { pose: 'pressed' } },
];
export const SAVED_THERE: readonly Put[] = [['sofa', [16.7, 0, 18.4], 176], ['wood-stool', [18.8, 0, 17.6], 50], ['bird-cages', [19.3, 0, 18.1], 170], ['quilt', [15.4, 0, 17.5], 25], ['wardrobe', [13.4, 0, 18.75], 184], ['house-chest', [11.3, 0, 16.95], 60], ['rice-cooker', [15.6, 0, 18.4], 210], ['paper-lamp', [17.9, 0, 18.3], 20], ['paper-lamp', [17, 0, 14.2], 30, 1.2], ['paper-lamp', [8.2, 0, 15], 75, 1.2]];
/** the lamps they brought. (The two by the heap are strong: they light Zhen's face and his when they talk, against the evening sky) */
export const BROUGHT: readonly Lamp[] = ([[-8.8, 0.95, 20.1], [14.4, 1.35, 20.1], [7.6, 1.1, 13.1], [-1.5, 1.2, 13.3]] as const).map((at, i): Lamp => ({ at, colour: [1, 0.62, 0.3], power: i >= 2 ? 40 : 9, reach: i >= 2 ? 10 : 6, kind: 'lamp' }));
/** nobody walks into them */
export const ROOM: readonly Solid[] = [[-13.6, -7.2, 17.8], [7.8, 15.6, 17.5]].map(([x0, x1, z]) => ({ x: (x0 + x1) / 2, y: 1.5, z: (z + 21.6) / 2, hx: (x1 - x0) / 2, hy: 1.5, hz: (21.6 - z) / 2, tone: 'pass' }) as Solid);

const them = new WeakMap<Game, ReturnType<typeof made>>();
/** their bodies, asked for before the street opens, so that they are there with its first picture (index.ts, `opened`) */
export const awaited = (game: Game): ReturnType<typeof made> => { let m = them.get(game); if (!m) them.set(game, (m = made(game))); return m; };
/** the people, until the beat stops */
export function survivors(game: Game, there: readonly Stays[] = THERE): () => void {
  if (!painted()) return () => {}; let gone = false, over = (): void => {};
  void awaited(game).then(({ all }) => {
    if (gone) { all.stop(); return; } for (const { who, at: [x, z], facing, how } of there) all.put(who, { x, y: 0, z }, facing, how);
    const e = { draw(dt: number): void { all.tick(dt); all.draw(dt); }, stop(): void { all.stop(); } }; game.extras.add(e); over = () => { game.extras.delete(e); all.stop(); };
  }, (e: unknown) => console.warn('the people of the last street do not come:', e));
  return () => { gone = true; them.delete(game); over(); };
}
