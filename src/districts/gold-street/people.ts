// Who is on the gold street: four who sell, those who eat, a dish washer, a porter up from the stair. The most important first; an id never changes once it is out (src/zone/people.ts).
// From z -142 to -125 nobody stands: there the collectors are.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { BENCHES, HEAD, middle, STALLS, Y } from './where';

const RAD = Math.PI / 180, E = 90, W = -90, at = (x: number, z: number, y: number = Y): Vec => ({ x, y: y + .03, z });
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: at(x, z), facing: turn * RAD, does, role: 'watcher', ...more });
const sells = (i: number, does: Stands['does'], voice: Stands['voice'], name?: string): Stands => one(`stall-${i + 1}`, STALLS[i]![0] - .5, STALLS[i]![1], E, does, { role: 'vendor', voice, ...(name ? { name } : {}) });
const buys = (id: string, i: number, off: number, does: Stands['does']): Stands => one(id, STALLS[i]![0] + 1.9, STALLS[i]![1] + off, W, does, { role: 'customer' });
const bench = (id: string, k: number, along: number, does: Stands['does'], voice: Stands['voice']): Stands => { const [x, z, turn] = BENCHES[k]!, t = turn * RAD; return one(id, x + Math.cos(t) * along, z - Math.sin(t) * along, turn, does, { role: 'sitter', seat: .46, voice }); };
export const people: People = {
  stands: [
    sells(0, 'sell', 'bun', 'Noodles over the gorge'), sells(1, 'calls', 'skewer'), sells(2, 'sell', 'granny'), sells(3, 'over', 'porter'), one('washes', -152.4, -146.2, E, 'wash', { voice: 'granny', name: 'Plate washer' }),
    buys('buys-1', 0, .2, 'eat'), buys('buys-2', 1, -.3, 'haggles'), buys('buys-3', 2, .3, 'bag'), buys('buys-4', 3, 0, 'eat'), bench('bench-1', 0, .3, 'cup', 'tiles'), bench('bench-2', 1, -.2, 'eat', 'shop'), bench('bench-3', 2, .2, 'old', 'granny'),
    one('talks-1', -148.4, -169.6, 160, 'talk', { voice: 'tiles' }), one('talks-2', -148.2, -170.9, -20, 'laughs', { voice: 'bun' }), one('view-1', -121.9, -188.4, E, 'rail', { at: at(-121.9, -188.4, HEAD), voice: 'shop' }), one('alley', -155.6, -118, -70, 'phone', { voice: 'porter' }),
  ],
  rounds: [{ id: 'plates', along: [at(-149.6, -147.8), at(-150, -160), at(-149.4, -172), at(-149.8, -184)], pace: .95, carries: 'bag', stops: [{ at: 0, secs: 8 }, { at: 3, secs: 7 }] }],
  crowd: { most: 12, phone: 5, places: [{ does: 'walks', along: [at(middle(-189) - .3, -189), at(middle(-168) + .2, -168)], many: 6 }, { does: 'walks', along: [at(middle(-166), -166), at(middle(-146) - .2, -146)], many: 5 }] },
};
