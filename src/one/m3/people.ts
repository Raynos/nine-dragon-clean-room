// Who lives in the stair street, and when. They keep out of the ground of the camps (ground.ts): below the landing, at the shops by the foot, on the
// upper flight between those who wait there, and up on the roofs.
import type { People } from '../../zone/people';
import { groundAt } from './stair';

const at = (x: number, z: number) => ({ x, y: groundAt(z), z }), PI = Math.PI, E = PI / 2, W = -PI / 2, DOWN = 0, UP = PI;
export const PEOPLE: People = {
  stands: [
    { id: 'roast', at: at(-3.75, 30.75), facing: E, does: 'calls', role: 'vendor', voice: 'skewer', dry: true },
    { id: 'eats', at: at(-2.75, 29.35), facing: W + 0.3, does: 'eat', role: 'customer', voice: 'porter', dry: true, away: [at(-3.1, 31.6), at(-3.2, 33)] },
    { id: 'eats-too', at: at(-2.7, 30.35), facing: W - 0.4, does: 'bowl', role: 'customer', voice: 'tiles', dry: true, away: [at(-3, 31.4), at(-3.2, 32.8)] },
    { id: 'tools', at: at(3.7, 32.4), facing: W, does: 'hip', role: 'vendor', voice: 'shop', dry: true },
    { id: 'haggles', at: at(2.75, 32.1), facing: E + 0.25, does: 'haggles', role: 'customer', voice: 'granny', dry: true, hours: [9, 1] },
    { id: 'smokes', at: at(3.85, 26.4), facing: W - 0.5, does: 'pockets', voice: 'porter' },
    { id: 'gossip', at: at(-3.5, 22.3), facing: 0.5, does: 'talk', voice: 'granny', hours: [16, 3] },
    { id: 'gossip-too', at: at(-3.05, 23.2), facing: UP - 0.5, does: 'listen', voice: 'bun', hours: [16, 3] },
  ],
  rounds: [
    { id: 'pole', along: [at(1.2, 21.2), at(1.3, 24.6), at(1.1, 28.6), at(0.5, 32.4)], carries: 'pole', voice: 'porter', pace: 1.05, stops: [{ at: 0, secs: 5 }, { at: 3, secs: 9, facing: W }] },
    { id: 'bag', along: [at(-1.6, 32.8), at(-1.3, 28.6), at(-1.5, 24.4), at(-1.7, 21.1)], carries: 'bag', voice: 'granny', pace: 0.9, stops: [{ at: 0, secs: 6, facing: W }, { at: 3, secs: 7 }], dry: true },
    { id: 'home', along: [at(0.9, 3.8), at(1.1, 8.4), at(0.8, 12.9)], voice: 'tiles', pace: 1.1, stops: [{ at: 0, secs: 6, facing: UP }, { at: 2, secs: 5 }] },
    { id: 'late', along: [at(-1.2, 12.8), at(-1, 7.6), at(-1.1, 4.2)], carries: 'strap', voice: 'bun', pace: 1.25, stops: [{ at: 0, secs: 8 }, { at: 2, secs: 11, does: 'phone', facing: DOWN }] },
  ],
};
/** After mission 6 the hill lies on the upper flight and the landing: the two who walked home there are not in the street any more */
export const PEOPLE_BELOW: People = { ...PEOPLE, rounds: PEOPLE.rounds!.filter((r) => !['home', 'late'].includes(r.id)) };
