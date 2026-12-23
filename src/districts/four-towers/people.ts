// Who is on Tower Road: two at the house's door, one who cuts the trees, one who sweeps, an old guest with his bird. And behind the green door those who do the
// work: they eat standing, they wash, they carry. The most important first (src/zone/people.ts says how it is read).
import type { People, Stands } from '../../zone/people';
import { HALL, LANE, RAFT, ROCK, Y } from './plan';

const RAD = Math.PI / 180, N = 180, E = 90, S = 0, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], y = Y, more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: y + .03, z }, facing: turn * RAD, does, role: 'watcher', ...more });
const way = (y: number, ...p: readonly (readonly [number, number])[]): { x: number; y: number; z: number }[] => p.map(([x, z]) => ({ x, y: y + .03, z }));
const dry = { dry: true } as const;
export const people: People = {
  sky: [{ box: HALL, sky: 0 }],
  stands: [
    one('door-south', 137.1, -121.9, W, 'behind', RAFT, { ...dry, voice: 'shop' }), one('door-north', 137.1, -125.5, W, 'behind', RAFT, { ...dry, voice: 'porter' }),
    // at the hatch
    one('eats-1', 141.6, LANE.z0 + .75, 150, 'bowl', ROCK, { ...dry, voice: 'bun', role: 'customer' }), one('eats-2', 145.3, LANE.z0 + .75, 205, 'eat', ROCK, { ...dry, voice: 'porter', role: 'customer' }),
    one('cuts-tree', 130.3, -136.1, W, 'up', Y, { ...dry, voice: 'tiles' }), one('bird', 129.1, -133.2, E, 'cage', Y, { voice: 'granny', role: 'sitter', seat: .5 }),
    one('washes', 140.8, LANE.z1 - .6, S + 180, 'wash', ROCK, { ...dry, voice: 'granny' }), one('looks-out', 128.68, -119.6, W, 'rail', Y, { voice: 'shop', hours: [16, 23] }),
    one('tells', 143.2, LANE.z1 - .5, 120, 'tells', ROCK, { ...dry, voice: 'skewer' }), one('hears', 144.2, LANE.z1 - .75, W, 'hears', ROCK, { ...dry, voice: 'bun' }),
  ],
  rounds: [
    // out of the green door, along the road to the garden tower's steps, and back with the empty one
    { id: 'carries', along: way(ROCK, [146.8, -139.0], [138.8, -139.14], [135.2, -139.14], [133.6, -141], [133.2, -148.6]), carries: 'crate', pace: 1, voice: 'porter', dry: true, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 9, facing: E * RAD }] },
    { id: 'sweeps', along: way(Y, [131.6, -116], [131.6, -122], [131.6, -128.4]), pace: .5, voice: 'skewer', dry: true, stops: [{ at: 0, secs: 9, does: 'behind', facing: W * RAD }, { at: 2, secs: 12, does: 'hip', facing: S }] },
    { id: 'walks', along: way(Y, [133.2, -111.5], [133.1, -124], [133.2, -137], [132.9, -148]), carries: 'behind', pace: .6, voice: 'granny', stops: [{ at: 0, secs: 11, does: 'behind', facing: W * RAD }, { at: 3, secs: 12, does: 'behind', facing: N * RAD }] },
  ],
};
