// Who is on Tower Road: two at the house's door, one who cuts the trees, one who sweeps, an old guest with his bird. And behind the green door those who do the
// work: they eat standing, they wash, they carry. The most important first (src/zone/people.ts says how it is read).
import type { People, Stands } from '../../zone/people';
import { C, D, HALL, LANE, RAFT, ROCK, SHOP, Y, moved, onTerrace } from './plan';

const RAD = Math.PI / 180, N = 180, E = 90, S = 0, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], y = Y, more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: y + .03, z }, facing: turn * RAD, does, role: 'watcher', ...more });
const way = (y: number, ...p: readonly (readonly [number, number])[]): { x: number; y: number; z: number }[] => p.map(([x, z]) => ({ x, y: y + .03, z }));
const dry = { dry: true } as const, C_DOOR = moved(C, 137.1, -121.9), D_DOOR = moved(D, 137.1, -125.5), STAIR_TOP = onTerrace(5.3, 2), TERRACE_NIGHT = onTerrace(3.9, 1.6);
const CLEANER: Partial<Stands> = { ...dry, is: 'night-cleaner', voice: 'granny', dye: { coat: [.1, .17, .15], trim: [.34, .32, .26], legs: [.05, .055, .06] } }, LIFTS: Partial<Stands> = { ...dry, is: 'lift-attendant', voice: 'bun', dye: { coat: [.33, .06, .045], trim: [.42, .29, .1], legs: [.035, .035, .04] } }, OFF: Partial<Stands> = { ...dry, is: 'doorman-off', voice: 'porter', dye: { coat: [.3, .24, .16], trim: [.03, .1, .07], legs: [.06, .055, .05] } };
const gardener: Partial<Stands> = {
  ...dry, is: 'sze-wai', name: 'Gardener Sze-wai', voice: 'tiles',
  dye: { coat: [.075, .249, .141], trim: [.62, .477, .265], legs: [.148, .107, .064] },
};
const second: Partial<Stands> = {
  ...dry, is: 'steward-luk', name: 'Luk, Yeung’s second', voice: 'shop',
  dye: { coat: [.072, .073, .081], trim: [.561, .32, .12], legs: [.048, .042, .046] },
};
const cook: Partial<Stands> = {
  ...dry, is: 'ping', name: 'The night cook', voice: 'granny',
  dye: { coat: [.462, .303, .194], trim: [.64, .061, .026], legs: [.097, .092, .084] },
};
export const people: People = {
  sky: [{ box: HALL, sky: 0 }],
  stands: [
    one('door-south', 137.1, -121.9, W, 'behind', RAFT, { ...dry, voice: 'shop' }), one('door-north', 137.1, -125.5, W, 'behind', RAFT, { ...dry, voice: 'porter' }),
    // The net comes up before a leaf touches the water. Fresh gloves for the afternoon tea run.
    one('sze-leaf', 130.46, -122.67, W, 'rakes', Y, { ...gardener, hours: [5, 10] }),
    one('sze-gloves', 130.29, -130.43, W, 'fold', Y, { ...gardener, hours: [10, 15] }),
    one('sze-tea', 144.37, LANE.z0 + .868, N, 'cup', ROCK, { ...gardener, hours: [15, 20] }),
    one('ping-water', 130.44, -125.04, W, 'over', Y, { ...cook, hours: [5, 8] }),
    one('ping-lids', 136.97, LANE.z1 - .733, S, 'up', ROCK, { ...cook, hours: [8, 13] }),
    one('ping-spoons', 145.96, LANE.z0 + .836, N, 'fold', ROCK, { ...cook, hours: [14, 19] }),
    // The steward keeps his appointment in the gallery. His second does these inspections when he cannot leave it.
    one('luk-water', 130.37, -124.08, W, 'over', Y, { ...second, hours: [6, 9] }),
    one('luk-spoon', 135.29, -147.68, E, 'cup', 330.45, { ...second, hours: [11, 15] }),
    one('luk-door', 134.92, -140.35, E, 'listen', Y, { ...second, hours: [18, 22] }),
    // at the hatch
    one('eats-1', 141.6, LANE.z0 + .75, 150, 'bowl', ROCK, { ...dry, voice: 'bun', role: 'customer' }), one('eats-2', 145.3, LANE.z0 + .75, 205, 'eat', ROCK, { ...dry, voice: 'porter', role: 'customer' }),
    one('cuts-tree', 130.3, -136.1, W, 'up', Y, { ...dry, voice: 'tiles' }), one('bird', 129.1, -133.2, E, 'cage', Y, { voice: 'granny', role: 'sitter', seat: .5 }),
    one('washes', 140.2, LANE.z1 - .6, S + 180, 'wash', ROCK, { ...dry, voice: 'granny' }),
    one('tells', 143.9, LANE.z1 - .5, 120, 'tells', ROCK, { ...dry, voice: 'skewer' }), one('hears', 144.9, LANE.z1 - .75, W, 'hears', ROCK, { ...dry, voice: 'bun' }),
    one('trader-keeper', SHOP.x, LANE.z1 - .34, N, 'sell', ROCK, { ...dry, voice: 'granny', role: 'vendor' }),
    // before the third and the fourth tower: a doorman each, somebody's nurse with nobody to look after, one at the shutters
    one('door-third', C_DOOR.x, C_DOOR.z, W, 'behind', RAFT, { ...dry, voice: 'porter' }), one('door-fourth', D_DOOR.x, D_DOOR.z, W + D.turn, 'behind', RAFT, { ...dry, voice: 'tiles' }), one('bench-north', 129.15, -190.2, E, 'cup', Y, { voice: 'bun', role: 'sitter', seat: .5, hours: [7, 20] }),
    one('shutters', 134.6, -204.6, E, 'up', Y, { ...dry, voice: 'tiles' }),
    // three for one pine
    one('pine-looks', 144, -103.9, E, 'hip', Y, { ...dry, voice: 'tiles' }), one('pine-tells', 144.4, -101, 100, 'tells', Y, { ...dry, voice: 'granny' }), one('pine-rakes', 149.9, -102.9, W, 'behind', Y, { ...dry, voice: 'skewer' }),
    // one at each gate, who has never yet had to open it
    one('gate-south', 135.4, -97, N, 'behind', Y, { ...dry, voice: 'porter' }), one('gate-lifts', 153.7, -105.7, W, 'behind', Y, { ...dry, voice: 'shop' }),
    // and one where the stair from Station Road comes up: he looks at the shoes of whoever has climbed it
    one('stair-top', STAIR_TOP[0], STAIR_TOP[1], W, 'behind', ROCK, { ...dry, voice: 'porter' }),
    // Three who have a day here, each the same one wherever he meets them. The night cleaner: brass in the evening, the gate at night, then her soup in the morning sun
    one('brass', 129, -201.6, W, 'wash', Y, { ...CLEANER, hours: [17, 23] }), one('cleans-gate', 139.2, -97.2, S, 'up', Y, { ...CLEANER, hours: [23, 6] }), one('has-soup', 129.34, -114.7, E, 'bowl', Y, { ...CLEANER, role: 'sitter', seat: .5, hours: [6, 11] }), one('folds', 138.5, LANE.z0 + .75, S, 'fold', ROCK, { ...CLEANER, hours: [11, 17] }),
    // the lift attendant: at the garden tower's door till noon, at the hatch, in the court where nobody rings for him, and at night on the nurse's bench
    one('at-the-door', 137.1, -153.5, W, 'behind', RAFT, { ...LIFTS, hours: [6, 12] }), one('eats-noon', 146.3, LANE.z0 + .8, 170, 'bowl', ROCK, { ...LIFTS, role: 'customer', hours: [12, 14] }), one('waits', 140.6, -108.6, N, 'pockets', Y, { ...LIFTS, hours: [14, 22] }), one('lift-sits', 129.15, -190.2, E, 'phone', Y, { ...LIFTS, role: 'sitter', seat: .5, hours: [22, 6] }),
    // the doorman off duty, who can't stop looking at doors: a bench across from one, the railing, the beads he doesn't bet on, and the terrace by night
    one('off-sits', 129.15, -178.4, E, 'cup', Y, { ...OFF, role: 'sitter', seat: .5, hours: [8, 13] }), one('looks-out', 128.68, -119.6, W, 'rail', Y, { ...OFF, hours: [13, 18] }), one('sees-beads', 147.8, LANE.z0 + .62, 70, 'hip', ROCK, { ...OFF, hours: [18, 23] }), one('off-terrace', TERRACE_NIGHT[0], TERRACE_NIGHT[1], 200, 'behind', ROCK, { ...OFF, hours: [23, 8] }),
  ],
  rounds: [
    { id: 'sweeps-north', along: way(Y, [132, -176], [132, -188], [132.2, -202], [132.6, -214]), pace: .5, voice: 'porter', dry: true, stops: [{ at: 0, secs: 10, does: 'behind', facing: W * RAD }, { at: 2, secs: 9, does: 'hip', facing: E * RAD }] },
    // out of one house and into the other, with the third tower's sheets
    { id: 'sheets', along: way(Y, [135.2, -169.2], [133.4, -172], [133.2, -186], [133.4, -203], [134.9, -204.9]), carries: 'parcel', pace: 1.05, voice: 'bun', dry: true, stops: [{ at: 0, secs: 9 }, { at: 4, secs: 10 }] },
    // out of the green door, along the road to the garden tower's steps, and back with the empty one
    { id: 'carries', along: way(ROCK, [149.1, -138.9], [138.8, -139.14], [135.2, -139.14], [133.6, -141], [133.2, -148.6]), carries: 'crate', pace: 1, voice: 'porter', dry: true, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 9, facing: E * RAD }] },
    { id: 'sweeps', along: way(Y, [131.6, -116], [131.6, -122], [131.6, -128.4]), pace: .5, voice: 'skewer', dry: true, stops: [{ at: 0, secs: 9, does: 'behind', facing: W * RAD }, { at: 2, secs: 12, does: 'hip', facing: S }] },
    { id: 'walks', along: way(Y, [133.2, -111.5], [133.1, -124], [133.2, -137], [132.9, -148]), carries: 'behind', pace: .6, voice: 'granny', stops: [{ at: 0, secs: 11, does: 'behind', facing: W * RAD }, { at: 3, secs: 12, does: 'behind', facing: N * RAD }] },
  ],
};
