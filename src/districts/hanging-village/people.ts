// Who is at home in the Hanging Village. They make rope before their doors, and they look down a good deal. src/zone/people.ts says how it is read.
import type { People, Stands } from '../../zone/people';
import { SECOND, before } from './second';
import { MENDER } from './stall';
import { ROW, floorOf } from './where';

const RAD = Math.PI / 180, E = 90, W = 270;
const one = (id: string, row: number, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: floorOf(row) + .03, z }, facing: turn * RAD, does, dry: true, role: 'watcher', ...more });
export const people: People = {
  stands: [
    // at the rope makers': she combs the hemp on the rack, and the strands wait on the wheel
    one('combs', 0, -174.88, -120.3, W, 'wash', { voice: 'tiles' }),
    // at the rails
    one('leans', 0, -173.84, -112.6, E, 'rail', { voice: 'granny' }), one('looks-out', 0, -176.62, -90.9, E, 'rail', { voice: 'shop' }),
    one('calls-down', 1, -174.5, -111.3, E, 'calls', { voice: 'granny' }), one('birds', 1, -174.2, -119.8, E, 'cage', { voice: 'tiles' }), one('child', 2, -174.55, -119.4, E, 'rail', { child: true }),
    // the mender of hooks and irons, behind his bench (stall.ts)
    one('bench-keeper', 2, MENDER.back - .38, -121.2, E, 'fold', { role: 'vendor', voice: 'shop' }),
    // the second street cooks: fish hang from the eaves, and there is always somebody at the stove
    ...([['stirs', 'b1h0', 'stove', 'pot', 'granny'], ['tastes', 'b1h0', 'beside', 'bowl', 'shop'], ['gutters', 'b2h1', 'wall', 'wash', 'tiles'], ['watches-the-path', 'b2h1', 'rail', 'rail', 'granny'], ['hangs-over', 'b0h2', 'rail', 'rail', 'shop'], ['tells', 'b1h2', 'talks', 'tells', 'granny'], ['hears', 'b1h2', 'hears', 'hears', 'tiles']] as const).map(([id, house, where, does, voice]): Stands => {
      const h = SECOND.find((q) => q.id === house)!, [along, out, turn] = ({ stove: [.55, 1.95, W], beside: [-.55, 2.05, 200], wall: [.1, 1.95, W], rail: [.3, 2.62, E], talks: [-.5, 2.2, 0], hears: [.7, 2.2, 180] } as const)[where], [x, y, z] = before(h, along, out);
      return { id, at: { x, y, z }, facing: turn * RAD, does, dry: true, role: 'watcher', voice };
    }),
  ],
  rounds: [
    // water and rice, from the foot of the stair along the doors to the end and back. Not past the stop: whoever arrived stood in him
    { id: 'carries', along: [[-174.95, -122.9], [-174.25, -121.1], [-174.25, -118.4], [-174.25, -115], [-174.8, -110], [-174.8, -106.2], [-175, -102], [-176, -99.5], [-176, -94], [-176.9, -92.6]].map(([x, z]) => ({ x: x!, y: ROW + .03, z: z! })), carries: 'pole', voice: 'porter', dry: true, pace: 1.05, stops: [{ at: 0, secs: 8 }, { at: 9, secs: 14, does: 'talk', facing: W * RAD }] },
  ],
};
