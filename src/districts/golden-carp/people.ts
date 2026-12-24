// Who is in the Golden Carp on a full night: cooks who stop for nobody, dish hands, guests at their tables, gamblers, and two who sit on the stairs. The most important first; an id never changes once it
// is out (src/zone/people.ts). Nobody stands on the gaming floor's middle, in the lodging or round the winches: there men fight.
import type { People, Stands } from '../../zone/people';
import { city, KITCHEN, TABLES, UP } from './where';

const S = 0, N = 180, E = 90, W = -90, { x0, z0, boards: [b0, b1] } = KITCHEN;
const one = (id: string, x: number, y: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: city(x, y, z), facing: turn * Math.PI / 180, does, role: 'watcher', dry: true, ...more });
/** at a table of the hall, `k` a fifth of the way round: the stools of house.ts */
const guest = (id: string, table: number, k: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, z] = TABLES[table]!, a = k * 1.256 + x, dx = Math.cos(a), dz = Math.sin(a); return one(id, x + dx * 1.35, 0, z + dz * 1.35, Math.atan2(-dx, -dz) * 180 / Math.PI, does, { role: 'sitter', seat: .45, ...more }); };
export const people: People = {
  brave: true, work: true, sky: .12, rounds: [
    { id: 'plates', along: [city(1.9, 0, -17.6), city(1.9, 0, -14.6), city(2.4, 0, -9), city(2.4, 0, 1)], pace: 1.15, carries: 'bowl', dry: true, stops: [{ at: 0, secs: 4 }, { at: 3, secs: 5 }] },
    { id: 'trays', along: [city(-7.9, 0, -19), city(-7.9, 0, -14.6), city(-2.6, 0, -13.8), city(-2.6, 0, 4)], pace: 1.1, carries: 'bowl', dry: true, stops: [{ at: 0, secs: 5 }, { at: 3, secs: 6 }] },
  ],
  stands: [
    // of the work: she has the staff's food, he is hungry at the hoist
    one('pass', b1 + .75, 0, -20.4, W, 'over', { role: 'vendor', voice: 'granny', name: 'Auntie Lin' }), one('stoker', -5.4, -5.6, 7.4, E, 'hip', { voice: 'porter', name: 'Stoker' }), one('host', 2.6, 0, 13.6, S, 'fan', { voice: 'shop', name: 'Doorman' }),
    ...([[-29, 'porter'], [-26.6, 'skewer'], [-22.6, 'shop'], [-18.2, 'porter']] as const).map(([z, voice], i) => one(`wok-${i + 1}`, x0 + 1.95, 0, z, W, 'cook', { voice })),
    ...([[-27.6, 'bun'], [-21.4, 'skewer']] as const).map(([z, voice], i) => one(`board-${i + 1}`, b0 - .5, 0, z, E, 'over', { voice })),
    one('washes-1', -9.4, 0, -28.6, W, 'wash', { voice: 'granny' }), one('washes-2', -9.4, 0, -20.4, W, 'wash', { voice: 'bun' }), one('stacks', -4.6, 0, -27, E, 'over', { voice: 'tiles' }),
    guest('eats-1', 0, 0, 'eat', { voice: 'shop' }), guest('eats-2', 0, 2, 'talk', { voice: 'bun' }), guest('eats-3', 1, 1, 'eat', { voice: 'tiles' }), guest('eats-4', 2, 3, 'eat', { voice: 'porter' }), guest('eats-5', 3, 0, 'talk', { voice: 'granny' }), guest('eats-6', 3, 2, 'eat', { voice: 'shop' }),
    guest('eats-7', 4, 1, 'eat', { voice: 'skewer' }), guest('eats-8', 5, 0, 'talk', { voice: 'granny' }), guest('eats-9', 5, 3, 'eat', { voice: 'tiles' }), guest('eats-10', 6, 2, 'eat', { voice: 'bun' }), guest('eats-11', 7, 1, 'eat', { voice: 'porter' }), guest('eats-12', 8, 3, 'talk', { voice: 'shop' }),
    one('smokes', -13.2, 0, 2, W, 'rail', { voice: 'porter' }), one('breath', 9.4, 0, -33, N, 'rail', { voice: 'skewer' }), one('books', -.6, UP, -25.2, S, 'over', { voice: 'tiles', name: 'Bookkeeper' }), one('waits', 7.6, UP, -14.4, S, 'fan', { voice: 'granny' }),
  ],
};
