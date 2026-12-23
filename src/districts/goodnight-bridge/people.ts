// Who is on Goodnight Bridge by the hour: those who build and mend for the show, those who have come to look down at its screen, and whoever carries
// something from one end to the other. The most important first (src/zone/people.ts says how it is read). `q`: metres off the middle line, plus towards the square.
import type { People, Stands } from '../../zone/people';
import { DECK, EAST, MID, SQUARE, WARD, WEST } from './where';

const RAD = Math.PI / 180, Y = DECK + .03;
const one = (id: string, x: number, q: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: Y, z: MID + q }, facing: turn * RAD, does, role: 'watcher', ...more });
const way = (...p: readonly (readonly [number, number])[]): { x: number; y: number; z: number }[] => p.map(([x, q]) => ({ x, y: Y, z: MID + q }));
/** the show runs at night: by day nobody stands at the railing for it */
const SHOW = [17, 2] as const;
/** three who have a day here, each with one face wherever they are: the painter, the lamp maker, and the joiner who alone knows which chair is balsa */
const PAINTS: Partial<Stands> = { is: 'painter', voice: 'skewer' }, LIGHTS: Partial<Stands> = { is: 'lamp-maker', voice: 'shop' }, JOINS: Partial<Stands> = { is: 'joiner', voice: 'porter' };
export const people: People = {
  stands: [
    // at the railing in the hall's window, over the screen
    one('watches-1', -7.4, 9.15, SQUARE, 'rail', { voice: 'granny', hours: SHOW, dry: true }), one('watches-2', -4.6, 9.15, SQUARE, 'rail', { voice: 'bun', hours: SHOW, dry: true }), one('tea-guest', -7.4, 5.6, 40, 'cup', { voice: 'shop', dry: true }),
    // the show's own people under the first frames: one reads the clothes off a list, one hangs them up, one paints her face
    one('wardrobe', -31.2, 1.85, SQUARE, 'up', { voice: 'tiles', dry: true }), one('lists', -29.2, 2.3, WEST, 'tells', { voice: 'shop', dry: true }), one('make-up', -12.7, -2.35, WARD, 'over', { voice: 'bun', dry: true }),
    one('joiner', 5.6, 3, EAST, 'over', { ...JOINS, dry: true, role: 'vendor', hours: [7, 12] }), one('joiner-noon', 7.4, -1.9, WEST, 'eat', { ...JOINS, dry: true, hours: [12, 14] }), one('joiner-late', 5.6, 3, EAST, 'over', { ...JOINS, dry: true, role: 'vendor', hours: [14, 19] }), one('joiner-evening', -10.4, 9.15, SQUARE, 'rail', { ...JOINS, dry: true, hours: [19, 1] }), one('joiner-night', 3.6, 1.9, WEST, 'pockets', { ...JOINS, dry: true, hours: [1, 7] }),
    one('strings', 14.1, -2.3, WARD, 'hears', { voice: 'granny', dry: true }),
    // out in the wind of the gap
    one('looks-far', -36.4, 9.15, SQUARE, 'rail', { voice: 'skewer' }), one('lee-1', -48.9, -8, 60, 'tells', { voice: 'porter' }), one('lee-2', -47.9, -7.4, -120, 'hears', { voice: 'tiles' }),
    // the crew at work: one touches up the great cloth, one hangs up a lantern
    one('painter', -41.45, -2.05, EAST, 'up', { ...PAINTS, dry: true, role: 'vendor', hours: [7, 12] }), one('painter-noon', -44.6, 5.4, SQUARE, 'eat', { ...PAINTS, hours: [12, 14] }), one('painter-late', -41.45, -2.05, EAST, 'up', { ...PAINTS, dry: true, role: 'vendor', hours: [14, 21] }), one('painter-evening', -34.9, 9.05, SQUARE, 'rail', { ...PAINTS, hours: [21, 1] }), one('painter-night', -55.2, 2.2, WARD, 'pockets', { ...PAINTS, hours: [1, 7] }),
    one('lamp-maker', -36.05, -6.1, EAST, 'up', { ...LIGHTS, dry: true, role: 'vendor', hours: [9, 13] }), one('lamp-noon', -44, -2.9, WARD, 'eat', { ...LIGHTS, hours: [13, 15] }), one('lamp-late', -36.05, -6.1, EAST, 'up', { ...LIGHTS, dry: true, role: 'vendor', hours: [15, 0] }), one('lamp-night', -50.2, -2.2, SQUARE, 'pockets', { ...LIGHTS, hours: [0, 9] }),
    // what the show leaves over is his
    one('trader-keeper', -40.05, -5.6, EAST, 'sell', { voice: 'shop', dry: true, role: 'vendor' }),
    // a break at the table before the steel
    one('break-1', -35.7, 4.75, SQUARE, 'chats', { voice: 'tiles', dry: true, role: 'sitter', seat: .45 }), one('break-2', -35.7, 6.45, WARD, 'chats', { voice: 'porter', dry: true, role: 'sitter', seat: .45 }),
    // at the gate house
    one('gate-1', -57.2, 2.4, WEST, 'behind', { voice: 'granny' }),
    // the homes in the west: nobody goes into the yard while the net crew is in it. Two of them stand at the far gate and talk about it
    one('home-1', -98.4, 1.9, 70, 'tells', { voice: 'bun' }), one('home-2', -97.2, 1.5, -110, 'hears', { voice: 'shop' }),
  ],
  // those who have time: before the stalls on both sides, and up and down the hall as far as the furniture. Nobody in the gang's end
  crowd: { most: 20, places: [
    { does: 'stands', along: way([-36.5, -7.4], [-36.5, -5.2]), facing: EAST * RAD, many: 2 }, { does: 'walks', along: way([-47, 2.6], [-38, 2.2], [-32, 1.4]), many: 2 },
    { does: 'stands', along: way([-31, -2.2], [-17, -2.2]), facing: WARD * RAD, many: 4 }, { does: 'stands', along: way([-25, 2.4], [-13.5, 2.4]), facing: SQUARE * RAD, many: 3 },
    { does: 'walks', along: way([-32, -.7], [-18, -.6], [-2, -.7], [9, -.6]), many: 4 }, { does: 'walks', along: way([-57, .8], [-52, 1], [-46, 1.6]), many: 2 }, { does: 'stands', along: way([-3.4, 8.9], [-1.6, 8.9]), facing: SQUARE * RAD, many: 2 },
  ] },
  rounds: [
    { id: 'prop-hand', along: way([-46, 1.8], [-40, 2.2], [-33, .6], [-24, .6], [-14, 1.1], [-3, .9], [8, 1]), carries: 'crate', pace: 1.05, voice: 'porter', stops: [{ at: 0, secs: 7 }, { at: 6, secs: 9 }] },
    { id: 'water', along: way([10, -1.2], [-2, -1], [-14, -1.1], [-26, -1.2], [-33, 1], [-40.5, 1.9], [-47, .6], [-55, -.8]), carries: 'pole', pace: 1.1, voice: 'skewer', stops: [{ at: 0, secs: 8 }, { at: 7, secs: 8 }] },
    { id: 'stroller', along: way([-52, .8], [-46, 1.9], [-40, 1.9], [-35, 1.6], [-32.6, 1], [-28, .9], [-22, 1.8], [-14, 1.5]), pace: .8, voice: 'bun', stops: [{ at: 1, secs: 9 }, { at: 7, secs: 12 }] },
    { id: 'home-walk', along: way([-108, .6], [-104, .3], [-100, -.8], [-96, -1]), pace: .85, voice: 'granny', stops: [{ at: 0, secs: 10 }, { at: 3, secs: 8 }] },
  ],
};
