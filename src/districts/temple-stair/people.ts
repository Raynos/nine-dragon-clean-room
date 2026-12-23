// Who is on the western stair: people of the row on their way, and one who looks out for somebody. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People } from '../../zone/people';
import { on, STREET, TOP } from './plan';

const at = (x: number, y: number, z: number): Vec => ({ x, y: y + .02, z }), [bx, , bz] = on(9.6, -.75), R = Math.PI / 180;
export const people: People = {
  stands: [
    { id: 'bridge-head', at: at(bx, STREET, bz), facing: 114 * R, does: 'rail', role: 'watcher' }, { id: 'ledge-out', at: at(-98.35, TOP, -35.1), facing: 61 * R, does: 'rail', role: 'watcher', voice: 'granny', dry: true },
    { id: 'street-smoke', at: at(-103.6, STREET, -29.2), facing: 20 * R, does: 'pockets', role: 'watcher' }, { id: 'yard-side', at: at(-119.4, TOP, -40.1), facing: 120 * R, does: 'fan', role: 'watcher' },
  ],
  rounds: [{ id: 'ledge-walk', along: [at(-99, TOP, -33.5), at(-103.8, TOP, -36.4), at(-108.8, TOP, -39), at(-113.2, TOP, -41.7), at(-116.6, TOP, -39.2), at(-119.8, TOP, -39)], pace: .95, stops: [{ at: 0, secs: 8, does: 'pockets' }, { at: 5, secs: 7 }] }],
};
