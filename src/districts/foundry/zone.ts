// What there is to do in the Foundry's first street: the cutting crew, who cut up at the bend what comes through the gate and let nobody by; a smith, two
// contracts, three things to find and a place at the railing to look from.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Finds } from '../../zone/finds';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { FLOOR, TAP, south, spot } from './where';

const CREW = 'foundry.cutters', MIDDLE = { s: 70, q: 2 } as const, ROUND = 7.6, { spots } = card, from = (f: Foe): boolean => f.den === CREW;
const at = (s: number, q: number) => { const [x, y, z] = spot(s, q, .05); return { x, y, z }; }, middle = at(MIDDLE.s, MIDDLE.q);
/** he comes down the street from the north */
const man = (id: string, s: number, q: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(s, q), facing: (south(s) + 180) * Math.PI / 180 });
export const finds: Finds = {
  // over the railing at the bend, up the river's gap and down it
  views: [{ id: 'river-rail', name: 'Over the river', on: spots.view!, from: spots.view!.facing - .9, to: spots.view!.facing + .9, shows: 60, down: .2 }],
  hidden: [
    // behind the furnace; between the coke and the railing; and by the last ladle
    { id: 'furnace', look: 'kitbag', paint: 'olive', on: spots['find 1']!, holds: { pockets: 7 } }, { id: 'railing', look: 'satchel', on: spots['find 2']!, holds: { pockets: 9 } }, { id: 'ladle', look: 'red-chest', on: spots['find 3']!, holds: { base: 'step-boots', grade: 3 } },
  ],
};
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], spots, finds, rares: [], keepers: ['smith'],
  // he may tap the furnace himself: then the street has light when he wants it
  levers: [{ id: 'tap', at: at(TAP.s + .1, TAP.q + .6), on: 'Open the tap', off: 'Close the tap', show: 'foundry.tap' }],
  smith: spots.smith!.at,
  camps: [{ id: CREW, name: 'Cutting crew', level: 12, respawn: 60, mark: middle, box: { min: { x: middle.x - ROUND, y: FLOOR - 1.5, z: middle.z - ROUND }, max: { x: middle.x + ROUND, y: FLOOR + 2.5, z: middle.z + ROUND } }, bands: [
    [man('torch', 70, .4), man('hookman', 71.4, 4.4), man('hookman', 67.6, 3.4)],
    // (the winchman is worth two: with a second torch an ordinary man lost one fight in three)
    [man('winchman', 72.4, .6), man('torch', 67.8, -.6)],
  ] }],
  jobs: [
    { id: 'foundry.crew', name: 'Room to pour', text: 'Beat the cutting crew', of: 3, counts: from, at: middle },
    { id: 'foundry.crew-again', name: 'The bend stays free', text: 'Beat the crew and those who come after', of: 6, counts: from, at: middle },
  ],
};
