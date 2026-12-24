// The water carriers' hoist, from the servants' lane up the garden tower's side to the market on its roof, and back. Both ends have one of their own (here and in ../four-towers/look.ts), for
// up there the lane is 120 m away and not drawn any more: whoever pulls the handle is set down by his own end, under the dark, and it lifts when the other one stands.
import type { Mark } from '../../../pages/one/types';
import { stands } from '../../zone/city/now';
import type { Ground } from '../../zone/grounds';
import { Lift, type Ride } from '../four-towers/lift';
import { LANE, ROCK, spot } from '../four-towers/plan';
import { HOIST, MARKET } from './plan';

const down: Mark = spot(HOIST.lane, LANE.z0 + .75, 0, ROCK), up: Mark = { at: { x: HOIST.x, y: MARKET.y + .06, z: HOIST.z }, facing: Math.PI };
const RIDE: Ride = { car: down, hall: up, shows: 'mill-roofs.hoist', inCar: ({ x, y, z }) => Math.hypot(x - HOIST.lane, z - LANE.z0) < 2.4 && Math.abs(y - ROCK) < 1.5, doors: () => [] };
export const HANDLES = {
  lane: { id: 'mill-roofs.hoist up', at: down.at, reach: 1.1, hold: .5, on: 'Take the hoist to the roofs', off: 'Take the hoist to the roofs', show: 'mill-roofs.hoist-up' },
  roof: { id: 'mill-roofs.hoist down', at: up.at, reach: 1.2, hold: .5, on: 'Take the hoist to the lane', off: 'Take the hoist to the lane', show: 'mill-roofs.hoist-down' },
} satisfies Record<string, NonNullable<Ground['levers']>[number]>;
class Hoist extends Lift { override begin(game: Parameters<Lift['begin']>[0]): ReturnType<Lift['begin']> { return super.begin(game, () => stands(game.hero.pos.y > 400 ? 'mill-roofs' : 'four-towers')); } }
export const hoist = (): Lift => new Hoist(RIDE);
