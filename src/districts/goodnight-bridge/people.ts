// Who is on Goodnight Bridge by the hour: those who build and mend for the show, those who have come to look down at its screen, and whoever carries
// something from one end to the other. The most important first (src/zone/people.ts says how it is read). `q`: metres off the middle line, plus towards the square.
import type { People, Stands } from '../../zone/people';
import { DECK, EAST, MID, SQUARE, WARD, WEST } from './where';

const RAD = Math.PI / 180, Y = DECK + .03;
const one = (id: string, x: number, q: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: Y, z: MID + q }, facing: turn * RAD, does, role: 'watcher', ...more });
const way = (...p: readonly (readonly [number, number])[]): { x: number; y: number; z: number }[] => p.map(([x, q]) => ({ x, y: Y, z: MID + q }));
/** the show runs at night: by day nobody stands at the railing for it */
const SHOW = [17, 2] as const;
export const people: People = {
  stands: [
    // at the railing in the hall's window, over the screen
    one('watches-1', -7.4, 9.15, SQUARE, 'rail', { voice: 'granny', hours: SHOW, dry: true }), one('watches-2', -4.6, 9.15, SQUARE, 'rail', { voice: 'bun', hours: SHOW, dry: true }), one('tea-guest', -7.4, 5.6, 40, 'cup', { voice: 'shop', dry: true }),
    // the show's own people under the first frames: one reads the clothes off a list, one hangs them up, one paints her face
    one('wardrobe', -31.2, 1.85, SQUARE, 'up', { voice: 'tiles', dry: true }), one('lists', -29.2, 2.3, WEST, 'tells', { voice: 'shop', dry: true }), one('make-up', -12.7, -2.35, WARD, 'over', { voice: 'bun', dry: true }),
    one('joiner', 5.6, 3, EAST, 'over', { voice: 'porter', dry: true, role: 'vendor' }), one('strings', 14.1, -2.3, WARD, 'hears', { voice: 'granny', dry: true }),
    // out in the wind of the gap
    one('looks-far', -44.2, 9.15, SQUARE, 'rail', { voice: 'skewer' }), one('lee-1', -48.9, -8, 60, 'tells', { voice: 'porter' }), one('lee-2', -47.9, -7.4, -120, 'hears', { voice: 'tiles' }),
    // at the gate house
    one('gate-1', -58.9, 2.4, WEST, 'behind', { voice: 'granny' }),
  ],
  rounds: [
    { id: 'prop-hand', along: way([-46, 1.8], [-40, 2.2], [-33, .6], [-24, .6], [-14, 1.1], [-3, .9], [8, 1]), carries: 'crate', pace: 1.05, voice: 'porter', stops: [{ at: 0, secs: 7 }, { at: 6, secs: 9 }] },
    { id: 'water', along: way([10, -1.2], [-2, -1], [-14, -1.1], [-26, -1.2], [-33, 1], [-40.5, 1.9], [-47, .6], [-58, -.8]), carries: 'pole', pace: 1.1, voice: 'skewer', stops: [{ at: 0, secs: 8 }, { at: 7, secs: 8 }] },
    { id: 'stroller', along: way([-52, .8], [-46, 3.6], [-40, 4.4], [-35, 1.6], [-32.6, 1], [-28, .9], [-22, 1.8], [-9, 1.9]), pace: .8, voice: 'bun', stops: [{ at: 1, secs: 9 }, { at: 7, secs: 12 }] },
  ],
};
