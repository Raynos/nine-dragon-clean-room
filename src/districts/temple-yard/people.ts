// Who is in the brass yard: four who sell, whoever comes to them with what a grandmother left, and the man at the lift. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, STALLS } from './plan';
import { Y } from './where';

const RAD = Math.PI / 180, at = (x: number, z: number): Vec => ({ x, y: Y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
/** behind a stall's counter, or so many metres before it and so many to its side */
const by = (stall: keyof typeof STALLS, out: number, side = 0): readonly [number, number] => { const [x, z, turn] = STALLS[stall], s = Math.sin(turn * RAD), c = Math.cos(turn * RAD); return [x + s * out + c * side, z + c * out - s * side]; };
const keeps = (id: keyof typeof STALLS, more: Partial<Stands>): Stands => one(id, ...by(id, -.55), STALLS[id][2], 'sell', { role: 'vendor', ...more }), buys = (id: string, stall: keyof typeof STALLS, side: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => one(id, ...by(stall, 1.75, side), STALLS[stall][2] + 180, does, { role: 'customer', ...more });
export const people: People = {
  stands: [
    keeps('bells', { voice: 'granny', name: 'Auntie Ding' }), keeps('handles', { voice: 'tiles', name: 'Handle Fai' }), one('liftman', -172.3, 88.7, 200, 'hip', { voice: 'porter', name: 'Slow Ming' }), keeps('soup', { voice: 'bun' }), keeps('oil', { voice: 'skewer' }),
    buys('hears', 'bells', -.4, 'over'), buys('sells', 'handles', .3, 'haggles', { voice: 'shop' }), buys('eats', 'soup', -.5, 'cup'), buys('eats-too', 'soup', .5, 'cup'),
    { ...one('waits', BENCHES[0]![0], BENCHES[0]![1], BENCHES[0]![2], 'phone', { voice: 'shop' }), role: 'sitter', seat: .46 }, { ...one('rests', BENCHES[1]![0], BENCHES[1]![1], BENCHES[1]![2], 'old', { voice: 'granny' }), role: 'sitter', seat: .46 },
    one('looks', -139.7, 60.4, 53, 'rail', { voice: 'bun' }),
  ],
  rounds: [
    { id: 'brass', along: [at(-153.6, 52), at(-157.4, 58.8), at(-161.4, 65.8), at(-170.4, 72.4), at(-175.4, 80.2), at(-178.6, 86.8)], pace: .95, carries: 'sack', stops: [{ at: 0, secs: 7 }, { at: 5, secs: 9, does: 'hip' }] },
    { id: 'pole', along: [at(-177.6, 84), at(-172.4, 76), at(-168.4, 71.4)], pace: 1, carries: 'pole', stops: [{ at: 0, secs: 6 }, { at: 2, secs: 8 }] },
  ],
  crowd: { most: 8, phone: 4, places: [{ does: 'walks', along: [at(-152, 49), at(-160.6, 64.6)], many: 3 }, { does: 'walks', along: [at(-170.6, 71), at(-179.6, 87.2)], many: 3 }, { does: 'walks', along: [at(-172, 88.6), at(-163.2, 88.4)], many: 2 }] },
};
