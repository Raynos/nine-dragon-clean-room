// Who is on the stair between Station Road and Red Door: one who carries a sack all the way up and down, those who live beside it, and some on the ledge at its foot.
// The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People } from '../../zone/people';
import { PAVE, STREETS, Y } from './plan';

const at = (x: number, y: number, z: number): Vec => ({ x, y: y + .02, z }), OUT = -.7226, STEP = 6.4445;
/** where he comes up to the landing at the rock, and where he goes on from it: below 211 the well is half a metre narrower */ const LOW = [[134.13, -39.9], [132.04, -41.75]] as const, HIGHER = [[134.5, -40.33], [132.41, -42.17]] as const;
/** the way up, `turns` times to the rock and back to the gorge */
const climb = (from: number, turns: number): Vec[] => Array.from({ length: turns }, (_, i) => { const y = from + i * STEP, mid = y + STEP / 2, [p, q] = y < 208 ? LOW : HIGHER; return [at(131.19, y, -36.57), at(p[0], mid, p[1]), at(p[0] + .45, mid, p[1] - .55), at(q[0] + .45, mid, q[1] - .5), at(q[0], mid, q[1]), at(129.1, y + STEP, -38.42), at(129.2, y + STEP, -36.9)]; }).flat();
const UP = [at(137, PAVE, -15.6), at(131.5, PAVE, -25.5), at(129.4, PAVE, -33.6), ...climb(Y, 3), ...climb(STREETS[0], 3), ...climb(STREETS[1], 1)], first = 3 + 20, second = first + 21;
export const people: People = {
  stands: [
    { id: 'rests-half-way', at: at(128.94, STREETS[1], -37.6), facing: OUT, does: 'cup', role: 'sitter', seat: .445, voice: 'porter' }, { id: 'at-her-stove', at: at(123.86, STREETS[0], -40.86), facing: OUT + Math.PI, does: 'fan', role: 'watcher', voice: 'granny', dry: true },
    { id: 'foot-bench', at: at(128.8, PAVE, -37.72), facing: OUT, does: 'tells', role: 'sitter', seat: .445, voice: 'tiles' }, { id: 'looks-down', at: at(124.32, STREETS[1], -36.1), facing: OUT, does: 'rail', role: 'watcher' },
    { id: 'shops-1', at: at(141, PAVE, -17.4), facing: 1.4, does: 'tells', role: 'watcher', voice: 'bun' }, { id: 'shops-2', at: at(142.1, PAVE, -17.2), facing: -1.6, does: 'pockets', role: 'watcher', voice: 'shop' }, { id: 'ledge-bench', at: at(125.9, PAVE, -25.1), facing: -.91, does: 'phone', role: 'sitter', seat: .46 },
  ],
  rounds: [{ id: 'carries-up', along: UP, pace: .8, carries: 'sack', stops: [{ at: 0, secs: 12, does: 'hip' }, { at: first, secs: 9, does: 'hip', facing: OUT }, { at: second, secs: 9, does: 'hip', facing: OUT }, { at: UP.length - 1, secs: 8, facing: OUT }] },
    { id: 'ledge', along: [at(152.6, PAVE, -12), at(146, PAVE, -14.2), at(138, PAVE, -15.8), at(131.8, PAVE, -21.5), at(128.4, PAVE, -28.8)], pace: 1, stops: [{ at: 0, secs: 6 }, { at: 4, secs: 9, does: 'pockets' }] }],
};
