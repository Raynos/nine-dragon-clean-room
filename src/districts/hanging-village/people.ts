// Who is at home in the Hanging Village. They make rope before their doors, and they look down a good deal. src/zone/people.ts says how it is read.
import type { People, Stands } from '../../zone/people';
import { ROW, floorOf } from './where';

const RAD = Math.PI / 180, E = 90, W = 270;
const one = (id: string, row: number, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: floorOf(row) + .03, z }, facing: turn * RAD, does, dry: true, role: 'watcher', ...more });
export const people: People = {
  stands: [
    // at the rope makers': she combs the hemp on the rack, and the strands wait on the wheel
    one('combs', 0, -174.88, -120.3, W, 'wash', { voice: 'tiles' }),
    // at the rails
    one('leans', 0, -174.15, -110, E, 'rail', { voice: 'granny' }), one('looks-out', 0, -175.35, -98.6, E, 'rail', { voice: 'shop' }),
    one('calls-down', 1, -174.5, -111.3, E, 'calls', { voice: 'granny' }), one('birds', 1, -174.2, -119.8, E, 'cage', { voice: 'tiles' }), one('child', 2, -174.55, -119.4, E, 'rail', { child: true }),
  ],
  rounds: [
    // water and rice, from the path along the doors to the end and back
    { id: 'carries', along: [[-175.6, -132], [-175.3, -124.3], [-174.25, -122.5], [-174.25, -118.4], [-174.25, -115], [-174.8, -110], [-174.8, -106.2], [-175, -102], [-176, -99.5], [-176, -94], [-176.9, -92.6]].map(([x, z]) => ({ x: x!, y: ROW + .03, z: z! })), carries: 'pole', voice: 'porter', dry: true, pace: 1.05, stops: [{ at: 0, secs: 8 }, { at: 10, secs: 14, does: 'talk', facing: W * RAD }] },
  ],
};
