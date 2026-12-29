import cityHours from '../../../story/city-hours.json';
// A round has three real stops. The middle one is where two hands meet. Long legs are walked
// over the city's floors. In particular the switchback at the Well isn't a straight line in space.
import type { Vec } from '../../core/hook';
import { Y } from '../../districts/cloud-gardens/where';
import { on as plank } from '../../districts/coffin-row/where';
import { spot as iron } from '../../districts/foundry/where';
import { spot as hum } from '../../districts/hum-street/where';
import { by } from '../../districts/riverside/where';
import { toCity as temple } from '../../districts/temple-street/where';
import { knot, market, point as p, road } from '../public/sites';
import type { Handle } from '../parts/wire';

export interface Stop { name: string; at: Vec }
export interface Strip {
  district: string;
  stops: readonly [Stop, Stop, Stop];
  /** Named public approach to higher ground. No secrets, hooks or story entrances. */
  up: Stop;
}
const a = (name: string, at: Vec): Stop => ({ name, at });
const run = (district: string, from: Stop, hands: Stop, to: Stop, up: Stop): Strip =>
  ({ district, stops: [from, hands, to], up });
const back = (s: Strip, other: Stop): Strip => run(s.district, other, s.stops[2], s.stops[1], s.up);
const deck = (s: number, q: number) => p(...hum(s, q, .04));
const cast = (s: number, q: number) => p(...iron(s, q, .04));
const tea = (x: number, z: number) => p(x, Y + .04, z);
const row = (name: string, x: number, z: number) => a(name, knot(x, z));
const quay = (name: string, z: number, out: number) => a(name, by(z, out, 64.04));
const meal = (name: string, x: number, z: number) => a(name, p(x, 250.15, z));
const cloth = (name: string, x: number, z: number) => a(name, p(x, 211.04, z));

const orders = run('kitchen-line', meal('kitchen gate', -167.65, -14.35), meal('bowl rack', -171.7, -5.15),
  meal('tea stall', -174.45, 3.95), meal('cliff stair', -162.1, -49.6));
const table = run('dragon-gate', meal('tea house', -8.35, 96.15), meal('red stools', -6.85, 94.92),
  meal('tea tray', -1.84, 94.83), meal('tea house corner', -11.7, 100.5));
const rolls = run('dyers-hall', cloth('dyers’ lift', -23.75, 108.8), cloth('dry rolls', -20.15, 113.9),
  cloth('blue vats', -20.2, 122.7), cloth('east stair', 33.5, 127));
const patch = run('night-market', a('market aisle', p(-1.8, 226.04, 94.75)), a('pillar', p(3.4, 226.04, 95.2)),
  a('striped awning', p(7.5, 226.04, 94.15)), a('square stair', p(7.5, 226.04, 89.7)));
const loads = run('west-market', a('scale stair', market(-3.6, -5.1)), a('cart wheel', market(.8, -2)),
  a('porter gate', market(9, -1.35)), a('bamboo hoist', market(3.6, -6.8)));
const bags = run('the-well', cloth('school landing', 6.85, 78.1), cloth('bag hook', 10.7, 87.6),
  a('first stair turn', p(19.75, 214.8, 86.6)), cloth('hall stair', 11.5, 87.6));
const bench = run('hum-street', a('radio counter', deck(5.7, 1.35)), a('fan bench', deck(8.2, 1.35)),
  a('lamp bench', deck(12.8, 1.35)), a('north grating', deck(-2, 1.85)));
const ferry = run('riverside', quay('ferry pole', -82.8, 11.75), quay('wet parcels', -90.3, 11.8),
  quay('brake wheel', -97, 11.8), quay('burial stair', -82, 11.3));
const bank = run('riverside', quay('inner quay', -107, 14.1), quay('tar pot', -100, 14.2),
  quay('high rail', -93, 14.2), ferry.up);
function soft(high: boolean): Strip {
  const mat = (name: string, z: number) => a(name, plank(high ? 'high' : 'low', z, 1.55, .035));
  return run('coffin-row', mat(high ? 'upper beds' : 'lower beds', -111), mat('third plank', -103.2),
    mat('soft step', -96.3), mat('north stair', -122));
}
const lights = run(cityHours.procession, a('coil door', temple(-2.5, .04, 10.6)), a('tin lid', temple(-2.45, .04, 17.1)),
  a('paper threshold', temple(-2.35, .04, 23.85)), a('north wall stair', temple(2.25, .04, -28.4)));
const strips = run('foundry', a('cold moulds', cast(31, 2.65)), a('pour line', cast(38, 2.6)),
  a('bracket rack', cast(45, 2.65)), a('flood gate', cast(25, 2.8)));
const rope = run('hanging-village', row('rope door', -174.3, -121), row('first cleat', -174.5, -116),
  row('plank turn', -174.45, -111.4), row('village stair', -174.9, -123.1));
const kites = run('kite-roofs', a('low roof', road(-141.4, .65)), a('tail post', road(-150, .4)),
  a('wind mark', road(-160.4, .35)), a('folding stair', road(-132)));
const leaves = run('cloud-gardens', a('garden wall', tea(215.4, -142.1)), a('shears bench', tea(221.5, -142.1)),
  a('garden seat', tea(225.55, -142.1)), a('garden stair', tea(232.2, -141.6)));

/** A different errand on the next shift, also for a regular the player let go. */
export const walks: Record<Handle, readonly [Strip, Strip]> = {
  'tin-cup': [orders, table],
  hem: [rolls, patch],
  'long-step': [loads, back(loads, a('basket stand', market(15, -1.2)))],
  chalk: [bags, run('the-well', cloth('kettle shelf', 5, 87.3), bags.stops[1],
    a('last bag', p(19.75, 214.8, 90.45)), bags.up)],
  'spare-coil': [bench, back(bench, a('noodle counter', deck(16.2, 1.45)))],
  reed: [ferry, bank],
  'small-hours': [soft(false), soft(true)],
  wax: [lights, back(lights, a('paper fans', temple(-2.5, .04, 26.7)))],
  offcut: [strips, back(strips, a('return moulds', cast(52.2, 2.7)))],
  'hook-eye': [rope, back(rope, row('far cleat', -174.6, -107.8))],
  'paper-bird': [kites, back(kites, a('north post', road(-164, .8)))],
  'last-leaf': [leaves, back(leaves, a('water jar', tea(227.1, -139.6)))],
};
export const gap = (a: Vec, b: Vec): number => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);
