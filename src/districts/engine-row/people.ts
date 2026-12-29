// Who lives on Engine Row: keepers and their families, tied, dry and unhurried. Nobody lingers where the gust runs; they stand at both ends of it and
// wait for the shadow to pass. The most important first (src/zone/people.ts says how it is read).
import type { Dye } from '../../town/clothes';
import { MAN, OI } from '../../zone/neighbourhood/engine-row/workers';
import type { People, Stands } from '../../zone/people';
import { CRATES, DECK, FIVE, ROAD, TEA, by } from './where';

/** a coat dyed ochre, teal, brick or linen, over dark legs: the few one sees from near by. All others wear what `work` gives them */
const dyed = (coat: Dye['coat']): { dye: Dye } => ({ dye: { coat, trim: [coat[0] * .45, coat[1] * .45, coat[2] * .45], legs: [.022, .018, .015] } }), OCHRE = dyed([.22, .12, .045]), TEAL = dyed([.022, .11, .105]), BRICK = dyed([.25, .045, .025]), LINEN = dyed([.4, .32, .19]), SAIL = dyed([.3, .29, .2]), RUST = dyed([.17, .07, .03]);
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
    one('sews', -238.6, -114.4, W, 'hip', 'vendor', { voice: 'granny', hours: [5, 11], ...SAIL }), one('grease', -237.3, -109.9, W, 'over', 'vendor', { voice: 'tiles', hours: [5, 11], ...RUST }),
    // on engine five's deck, waiting for the pin
    { ...one('up-there', 0, 0, 110, 'behind', 'watcher', { voice: 'tiles', ...OCHRE }), at: ((p) => ({ x: p[0], y: p[1], z: p[2] }))(by(FIVE, .95, 2.55, DECK.y + .03)) },
    // in the north: two at a crate of pins, one who looks out where the company's men have turned round
    one('pins-1', -230.4, -194.1, S, 'over', 'vendor', { voice: 'porter', ...TEAL }), one('pins-2', -229.4, -194, S - 15, 'hip', 'watcher', { voice: 'granny' }), one('far-rail', -226.35, -201.8, E, 'rail', 'watcher', { voice: 'shop', ...BRICK }),
    // past the last wheel: two at a game under the engine and one who knows better, and two at the students' fire
    one('game-1', -236.79, -206.96, -152, 'over', 'customer', { voice: 'porter', ...OCHRE }), one('game-2', -237.73, -208.72, 28, 'chats', 'customer', { voice: 'tiles', ...TEAL }), one('game-3', -238.14, -207.15, 118, 'hip', 'watcher', { voice: 'granny', ...BRICK }),
    one('fire-1', -239.3, -213.9, W - 30, 'chats', 'watcher', { voice: 'shop', ...LINEN }), one('fire-2', -240.3, -213.5, S + 170, 'behind', 'watcher', { voice: 'porter', ...RUST }),
    one('eats-1', CRATES[0].x, CRATES[0].z, E, 'bowl', 'sitter', { voice: 'tiles', seat: .42, ...dyed([.035, .07, .17]) }), one('eats-2', CRATES[1].x, CRATES[1].z, E + 12, 'eat', 'sitter', { voice: 'shop', seat: .42, ...BRICK }),
    // she sells them their tea
    one('sells-tea', TEA.x + .1, TEA.z - .66, TEA.turn, 'sell', 'vendor', { voice: 'granny', ...OCHRE }),
    one('tells', -227.6, -142.2, 60, 'tells', 'watcher', { voice: 'skewer' }), one('hears', -226.7, -141.6, W - 30, 'hears', 'watcher', { voice: 'shop' }),
    // Three who have a day of their own, and the same coat all day long. The sailmaker sews while the sun is on her bench, eats by the tea stand, brings the rags in from the
    // line behind the grease shed, and stands at the rail when it is dark
    one('sews-noon', -225.9, -152.2, E, 'eat', 'customer', { voice: 'granny', hours: [11, 15], ...SAIL }), one('sews-late', -228.5, -197.8, W, 'up', 'watcher', { voice: 'granny', hours: [15, 20], ...SAIL }), one('sews-night', -223.95, -147, E, 'rail', 'watcher', { voice: 'granny', hours: [20, 5], ...SAIL }),
    // the greaser of number six: in the yard early, at the fruit at noon, over the pins in the north, and at night he looks at the lights before he goes in
    one('grease-noon', -227, -131.3, W, 'bag', 'customer', { voice: 'tiles', hours: [11, 15], ...RUST }), one('grease-late', -231.6, -194.3, S, 'over', 'watcher', { voice: 'tiles', hours: [15, 21], ...RUST }), one('grease-night', -224, -116.9, E, 'rail', 'watcher', { voice: 'tiles', hours: [21, 5], ...RUST }),
    // an old woman who goes where the sun is: the end of the row in the morning, the court behind the meter house at noon, the rail in the evening, and then her tea
    one('sun-early', -226.45, -203.2, E - 10, 'rail', 'watcher', { voice: 'granny', hours: [5, 10], ...LINEN }), one('sun-noon', -231.4, -162.6, 60, 'old', 'watcher', { voice: 'granny', hours: [10, 16], ...LINEN }), one('looks-out', -223.6, -127.6, E, 'rail', 'watcher', { voice: 'granny', hours: [16, 23], ...LINEN }), one('sun-night', -225.9, -157.4, E, 'cup', 'customer', { voice: 'granny', hours: [23, 5], ...LINEN }),
    // two more at the rail past the gangway (by name: the crowd below picks its own colours, and a pale coat glows there)
    one('rail-1', -223.9, -121.1, E, 'rail', 'watcher', { voice: 'porter', ...TEAL }), one('rail-2', -223.9, -119.2, E - 14, 'rail', 'watcher', { voice: 'shop', ...OCHRE }),
    // Oi leaves the chalk on the gear when she goes for tea. Man brings up the cutting from the loft.
    one('oi-seam', -231.62, -120.04, N, 'grips', 'watcher', { ...OI, hours: [11, 17] }),
    one('oi-tea', -227.48, -126.94, -34, 'bowl', 'customer', { ...OI, hours: [17, 21] }),
    one('oi-watch', -232.92, -119.83, N + 12, 'over', 'watcher', { ...OI, hours: [21, 5] }),
    one('man-stitch', -230.53, -120.04, N, 'pastes', 'watcher', { ...MAN, hours: [11, 17] }),
  ],
  rounds: [
    { id: 'carries', along: way([-226.2, -161], [-226.4, -150], [-226.4, -138], [-226.2, -126], [-225.6, -121]), carries: 'crate', pace: 1, voice: 'porter', dry: true, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 10, facing: S }] },
    { id: 'keeper', ...OI, hours: [5, 11], along: way([-226.8, -119.4], [-229.25, -119.53], [-231.4, -119.62], [-233.2, -119.75]), pace: .7, dry: true,
      stops: [{ at: 0, secs: 9, does: 'up', facing: E * RAD }, { at: 2, secs: 7, does: 'grips', facing: N * RAD }, { at: 3, secs: 14, does: 'pastes', facing: N * RAD }] },
  ],
  // the others: before the corner shop's fruit, at the tea stand, and up and down the boards. None of them in the gust, at the brake or where the gang stands
  crowd: { places: [
    { does: 'stands', along: way([-226.95, -125.2], [-226.95, -123.3]), facing: W * RAD, many: 2 },
    { does: 'walks', along: way([-225.7, -160], [-225.7, -146], [-225.5, -133], [-225.4, -122]), many: 1 },
  ], phone: 3 },
};
