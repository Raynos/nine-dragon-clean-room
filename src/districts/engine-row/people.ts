// Who lives on Engine Row: keepers and their families, tied, dry and unhurried. Nobody lingers where the gust runs; they stand at both ends of it and
// wait for the shadow to pass. The most important first (src/zone/people.ts says how it is read).
import type { Dye } from '../../town/clothes';
import type { People, Stands } from '../../zone/people';
import { ROAD } from './where';

/** a coat dyed ochre, teal, brick or linen, over dark legs: the few one sees from near by. All others wear what `work` gives them */
const dyed = (coat: Dye['coat']): { dye: Dye } => ({ dye: { coat, trim: [coat[0] * .45, coat[1] * .45, coat[2] * .45], legs: [.022, .018, .015] } }), OCHRE = dyed([.22, .12, .045]), TEAL = dyed([.022, .11, .105]), BRICK = dyed([.25, .045, .025]), LINEN = dyed([.4, .32, .19]);
const RAD = Math.PI / 180, N = 180, E = 90, S = 0, W = -90;
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], role: Stands['role'] = 'watcher', more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: ROAD + .03, z }, facing: turn * RAD, does, role, dry: true, ...more });
const way = (...p: readonly (readonly [number, number])[]): { x: number; y: number; z: number }[] => p.map(([x, z]) => ({ x, y: ROAD + .03, z }));
export const people: People = {
  // (keepers and their kin: dark, worn clothes, and now and then a warm coat. A pale one glows under the lamps by the rail)
  work: true,
  stands: [
    // two who wait at the near end of the gust, one at the far end
    one('waits-1', -225.4, -110, S, 'behind', 'watcher', { voice: 'porter' }), one('waits-2', -224.3, -110.6, S, 'crate', 'watcher', { voice: 'tiles' }), one('waits-3', -226.4, -94.6, N, 'hip', 'watcher', { voice: 'bun' }),
    // the three stalls at the rail, their sellers beside them
    one('tea-1', -225.9, -156, E, 'bowl', 'customer', { voice: 'porter' }),
    one('rope', -224.2, -148.9, W, 'sell', 'vendor', { voice: 'shop' }), one('cakes', -224.2, -134.7, W, 'calls', 'vendor', { voice: 'bun' }), one('cakes-1', -225.9, -136.4, E, 'over', 'customer', { voice: 'skewer' }),
    // she serves at the tea stand, between it and her stove
    one('pours', -227.7, -122.55, E, 'sell', 'vendor', { voice: 'granny', ...BRICK }),
    // two who choose their fruit
    one('fruit-1', -227.02, -129.75, W, 'points', 'customer', { voice: 'shop', ...OCHRE }), one('fruit-2', -226.95, -128.5, W + 24, 'bag', 'customer', { voice: 'granny', ...TEAL }),
    // at the sails in the yard, and over a barrel
    one('sews', -238.6, -114.4, W, 'hip', 'vendor', { voice: 'granny' }), one('grease', -237.3, -109.9, W, 'over', 'vendor', { voice: 'tiles' }),
    one('tells', -227.6, -142.2, 60, 'tells', 'watcher', { voice: 'skewer' }), one('hears', -226.7, -141.6, W - 30, 'hears', 'watcher', { voice: 'shop' }),
    one('looks-out', -223.6, -127.6, E, 'rail', 'watcher', { voice: 'granny', hours: [16, 23], ...LINEN }),
    // two more at the rail past the gangway (by name: the crowd below picks its own colours, and a pale coat glows there)
    one('rail-1', -223.9, -121.1, E, 'rail', 'watcher', { voice: 'porter', ...TEAL }), one('rail-2', -223.9, -119.2, E - 14, 'rail', 'watcher', { voice: 'shop', ...OCHRE }),
  ],
  rounds: [
    { id: 'carries', along: way([-226.2, -161], [-226.4, -150], [-226.4, -138], [-226.2, -126], [-225.6, -121]), carries: 'crate', pace: 1, voice: 'porter', dry: true, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 10, facing: S }] },
    { id: 'keeper', along: way([-226.8, -119.4], [-233, -119.4], [-237, -117.2], [-236.8, -112]), pace: .7, voice: 'tiles', dry: true, stops: [{ at: 0, secs: 9, does: 'behind', facing: E * RAD }, { at: 3, secs: 14, does: 'up', facing: 60 * RAD }] },
  ],
  // the others: before the corner shop's fruit, at the tea stand, and up and down the boards. None of them in the gust, at the brake or where the gang stands
  crowd: { places: [
    { does: 'stands', along: way([-226.95, -125.2], [-226.95, -123.3]), facing: W * RAD, many: 2 },
    { does: 'walks', along: way([-225.7, -160], [-225.7, -146], [-225.5, -133], [-225.4, -122]), many: 1 },
  ], phone: 3 },
};
