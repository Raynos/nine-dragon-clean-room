// Engine Row as a place of its own in his save. The company's men stand before the bolted gate behind the sheds and check names against a list, for they may not
// go in either. That corner is out of the gust and off the way. Behind the gate nothing is offered: it stays shut.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { BRAKE, ROAD } from './where';

export const CAMP = 'engine-row.gate', MID = { x: -238.4, z: -103 } as const;
const at = (x: number, z: number) => ({ x: MID.x + x, y: ROAD + .05, z: MID.z + z }), man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(x, z), facing: Math.PI }), from = (f: Foe): boolean => f.den === CAMP;
export const zone: Ground = {
  id: 'engine-row', name: 'Engine Row', levels: [19, 20], fixed: true, keepers: ['tea'], finds, rares: [],
  // The street ends in the north, and a beginner who ran from the gate stood there with nowhere to go: they turn back before the travel stop, and before the tea
  quiet: [card.spots.stop!.at, { x: -225.5, y: ROAD, z: -154.2 }],
  // she pours beside the first stall at the rail, between two gusts
  spots: { ...card.spots, tea: { at: { x: -225.5, y: ROAD + .03, z: -154.2 }, facing: Math.PI / 2 }, 'tea-keeper': { at: { x: -224.4, y: ROAD + .03, z: -154.2 }, facing: -Math.PI / 2 } },
  // The rail beside the gust hums with every blade, and one of its rivets is bad. Whoever taps along it has the wind to reckon with, or pulls the brake first
  rounds: [{ id: 'engine-row.rail', name: 'The bad rivet', word: 'Tap along the rail', start: { x: -224.9, y: ROAD + .03, z: -108.6 }, facing: Math.PI / 2, from: { x: -223.42, y: ROAD + 1.1, z: -107 }, to: { x: -224.62, y: ROAD + 1.1, z: -98.2 }, heads: 12, finds: 3, medals: { bronze: 75, silver: 50, gold: 34 } }],
  // engine five's: the wheel runs down, and with it the gust and the lift
  levers: [{ id: 'five', at: { x: BRAKE.x, y: ROAD, z: BRAKE.z }, on: 'Pull the brake', off: 'Let the brake go', show: 'engine-row.brake' }],
  camps: [{ id: CAMP, name: 'Company gate', level: 19, respawn: 60, mark: at(0, 0), box: { min: { x: MID.x - 2.9, y: ROAD - 1, z: MID.z - 4.4 }, max: { x: MID.x + 2.7, y: ROAD + 2.5, z: MID.z + 3 } }, bands: [
    [man('shield', 0, -1.6), man('baton', -1.4, -.4), man('baton', 1.3, -.2)],
    [man('baton', -1.2, -1), man('shield', 1, -1.2), man('rifle', 0, 1.6)],
  ] }],
  jobs: [{ id: 'engine-row.gate-list', name: 'No list for this street', text: 'Beat the men at the company gate', of: 3, counts: from, at: at(0, 0) }],
};
