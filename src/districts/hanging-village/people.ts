// Who is at home in the Hanging Village. They make rope before their doors, and they look down a good deal. src/zone/people.ts says how it is read.
import type { People, Stands } from '../../zone/people';
import { SECOND, before } from './second';
import { MENDER } from './stall';
import { ROW, floorOf } from './where';

const RAD = Math.PI / 180, E = 90, W = 270;
const one = (id: string, row: number, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: floorOf(row) + .03, z }, facing: turn * RAD, does, dry: true, role: 'watcher', ...more });
/** before a house of the second street: at the wall, or at the rail */
const by = (house: string, where: 'wall' | 'rail'): Stands['at'] => { const [x, y, z] = before(SECOND.find((q) => q.id === house)!, where === 'wall' ? .1 : .3, where === 'wall' ? 1.95 : 2.62); return { x, y, z }; }, on = (row: number, x: number, z: number): Stands['at'] => ({ x, y: floorOf(row) + .03, z });
/** Three whom one meets again and again, each with a day: one entry for each part of it, and the hours join up. They change places where he doesn't see it */
const BIRDS = { voice: 'tiles', name: 'Bird seller', dry: true } as const, COOK = { voice: 'granny', name: 'Fish cook', dry: true } as const, LAMPS = { voice: 'porter', name: 'Lamplighter', dry: true, lamp: true } as const;
const DAYS: People['stands'] = [
  // he airs the cage at the rail, takes it over to the kitchens at noon, goes a row up for the evening sun, and sits before his door at night
  { id: 'birds', ...BIRDS, hours: [5, 11], at: on(1, -174.2, -119.8), facing: E * RAD, does: 'cage' }, { id: 'birds-noon', ...BIRDS, hours: [11, 16], at: by('b2h0', 'rail'), facing: E * RAD, does: 'cage' },
  { id: 'birds-evening', ...BIRDS, hours: [16, 21], at: on(2, -174.95, -111.6), facing: E * RAD, does: 'cage' }, { id: 'birds-night', ...BIRDS, hours: [21, 5], at: on(1, -174.85, -114.2), facing: E * RAD, role: 'sitter', seat: .42 },
  // she guts the fish while it is cool, has her bowl at the rail, sees to those that hang and dry, and leans there when all have eaten
  { id: 'gutters', ...COOK, hours: [5, 11], at: by('b2h1', 'wall'), facing: W * RAD, does: 'wash' }, { id: 'cook-noon', ...COOK, hours: [11, 14], at: by('b1h1', 'rail'), facing: E * RAD, does: 'bowl' },
  { id: 'cook-evening', ...COOK, hours: [14, 20], at: by('b0h1', 'rail'), facing: W * RAD, does: 'up' }, { id: 'cook-night', ...COOK, hours: [20, 5], at: by('b1h1', 'rail'), facing: E * RAD, does: 'rail' },
  // by day he mends what the wind has torn; his walk is below, among the rounds; after it he looks down the rows, whether all of them burn
  { id: 'lamps-day', ...LAMPS, hours: [8, 17], at: by('b2h2', 'wall'), facing: W * RAD, does: 'fold' }, { id: 'lamps-night', ...LAMPS, hours: [21, 5], at: on(1, -174.75, -108.4), facing: E * RAD, does: 'over' },
];
/** along the second row and back, with his lamp */
const LIGHTS = [on(1, -174.45, -118.6), on(1, -174.4, -115.4), on(1, -174.6, -112.7), on(1, -175.05, -111.7), on(1, -175, -109.9), on(1, -174.95, -107.4)] as const;
export const people: People = {
  stands: [
    ...DAYS,
    // at the rope makers': she combs the hemp on the rack, and the strands wait on the wheel
    one('combs', 0, -174.88, -120.3, W, 'wash', { voice: 'tiles' }),
    // at the rails
    one('leans', 0, -173.84, -112.6, E, 'rail', { voice: 'granny' }), one('looks-out', 0, -176.62, -90.9, E, 'rail', { voice: 'shop' }),
    one('calls-down', 1, -174.5, -111.3, E, 'calls', { voice: 'granny' }), one('child', 2, -174.55, -119.4, E, 'rail', { child: true }),
    // the mender of hooks and irons, behind his bench (stall.ts)
    one('bench-keeper', 2, MENDER.back - .38, -121.2, E, 'fold', { role: 'vendor', voice: 'shop' }),
    // the second street cooks: fish hang from the eaves, and there is always somebody at the stove
    ...([['stirs', 'b1h0', 'stove', 'pot', 'granny'], ['tastes', 'b1h0', 'beside', 'bowl', 'shop'], ['watches-the-path', 'b2h1', 'rail', 'rail', 'granny'], ['hangs-over', 'b0h2', 'rail', 'rail', 'shop'], ['tells', 'b1h2', 'talks', 'tells', 'granny'], ['hears', 'b1h2', 'hears', 'hears', 'tiles']] as const).map(([id, house, where, does, voice]): Stands => {
      const h = SECOND.find((q) => q.id === house)!, [along, out, turn] = ({ stove: [.55, 1.95, W], beside: [-.55, 2.05, 200], rail: [.3, 2.62, E], talks: [-.5, 2.2, 0], hears: [.7, 2.2, 180] } as const)[where], [x, y, z] = before(h, along, out);
      return { id, at: { x, y, z }, facing: turn * RAD, does, dry: true, role: 'watcher', voice };
    }),
  ],
  rounds: [
    ...([['lamps-evening', [17, 21]], ['lamps-morning', [5, 8]]] as const).map(([id, hours]) => ({ id, ...LAMPS, hours, along: LIGHTS, pace: .9, stops: [{ at: 0, secs: 6, does: 'up' as const, facing: E * RAD }, { at: 2, secs: 5, does: 'up' as const, facing: E * RAD }, { at: 5, secs: 9, does: 'up' as const, facing: E * RAD }] })),
    // water and rice, from the foot of the stair along the doors to the end and back. Not past the stop: whoever arrived stood in him
    { id: 'carries', along: [[-174.95, -122.9], [-174.25, -121.1], [-174.25, -118.4], [-174.25, -115], [-174.8, -110], [-174.8, -106.2], [-175, -102], [-176, -99.5], [-176, -94], [-176.9, -92.6]].map(([x, z]) => ({ x: x!, y: ROW + .03, z: z! })), carries: 'pole', voice: 'porter', dry: true, pace: 1.05, stops: [{ at: 0, secs: 8 }, { at: 9, secs: 14, does: 'talk', facing: W * RAD }] },
  ],
};
