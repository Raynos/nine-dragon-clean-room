// What there is to do in the Foundry's first street: the cutting crew, who cut up at the bend what comes through the gate and let nobody by; a smith,
// contracts, six things to find and a view. And by the bars that lie glowing before the north gate, those who carry them off while they are still warm.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Finds } from '../../zone/finds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { FLOOR, TAP, south, spot } from './where';

const CREW = 'foundry.cutters', MIDDLE = { s: 76, q: 1.6 } as const, ROUND = 9, { spots } = card, from = (f: Foe): boolean => f.den === CREW;
const at = (s: number, q: number) => { const [x, y, z] = spot(s, q, .05); return { x, y, z }; }, middle = at(MIDDLE.s, MIDDLE.q);
/** he comes down the street from the north */
const man = (id: string, s: number, q: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(s, q), facing: (south(s) + 180) * Math.PI / 180 });
/** he says what is cut up: as strong as two of his men */
const HEAD = { ...OWN.torch!, elite: true, name: 'Head cutter', hp: OWN.torch!.hp * 3.25, dmg: 1.4 };
/** harder than the one of the missions, whose kind this is */
const WINCH = { ...OWN.winchman!, hp: OWN.winchman!.hp * 1.5, dmg: 1.15 };
/** between the glowing bars and the gate, on the road to the river's bank: they look at the gate */
const THIEVES = 'foundry.bar-thieves', BARS = { x: -70.2, y: FLOOR + .05, z: 91.6 } as const, FAR = 7, thief = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: BARS.x + x, y: BARS.y, z: BARS.z + z }, facing: Math.PI });
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const finds: Finds = {
  // from the glowing slag (east) over the castings to the low houses and the sky behind them (south): the one side where neither rock nor roofs stand
  views: [{ id: 'slag', name: 'Over the slag', on: spots.view!, from: spots.view!.facing + .1, to: spots.view!.facing - 1.6, shows: 60, down: .06 },
    // from the tin roof over the smith's, back over the yard and its fires to the evening
    { id: 'tin-roof', name: 'The fires from above', on: { at: { x: -53.4, y: 73.65, z: 129.1 }, facing: -5 * Math.PI / 180 }, from: -65 * Math.PI / 180, to: 55 * Math.PI / 180, shows: 70, down: 0.25 }],
  hidden: [
    // behind the furnace; between the coke and the railing; and by the last ladle
    { id: 'furnace', look: 'kitbag', paint: 'olive', on: spots['find 1']!, holds: { pockets: 7 } }, { id: 'railing', look: 'satchel', on: spots['find 2']!, holds: { pockets: 9 } }, { id: 'ladle', look: 'red-chest', on: spots['find 3']!, holds: { base: 'step-boots', grade: 3 } },
    // between the casting pit and the gate; under the painted hammer, where a blade was left to be fetched; and at the shut store, past the crew
    { id: 'pit', look: 'cash-box', on: spots['find 4']!, holds: { pockets: 8 } }, { id: 'hammer', look: 'long-case', on: spots['find 5']!, holds: { base: 'rail-jian', grade: 2 } }, { id: 'store', look: 'chest', paint: 'red', on: spots['find 6']!, holds: { pockets: 10 } },
    // up on the tin roof, at its far side
    { id: 'tin-roof', look: 'iron-chest', on: { at: { x: -49.6, y: 73.65, z: 125.9 }, facing: -20 * Math.PI / 180 }, holds: { pockets: 14 } },
  ],
};
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], spots, finds, rares: [], keepers: ['smith', 'noodles'],
  // he may tap the furnace himself: then the street has light when he wants it
  levers: [{ id: 'tap', at: at(TAP.s + .1, TAP.q + .6), on: 'Open the tap', off: 'Close the tap', show: 'foundry.tap' }],
  smith: spots.smith!.at,
  // (their middle lies 20 m from the kitchen: at 15 m a dodge to the north ended the fight, since nobody follows him to a counter)
  camps: [{ id: CREW, name: 'Cutting crew', level: 12, respawn: 60, mark: middle, box: { min: { x: middle.x - ROUND, y: FLOOR - 1.5, z: middle.z - ROUND }, max: { x: middle.x + ROUND, y: FLOOR + 2.5, z: middle.z + ROUND } }, bands: [
    [man('torch', 76, .4), man('hookman', 77.4, 4.4), man('hookman', 73.6, 3.4)],
    // (the winchman is worth two: with a second torch an ordinary man lost one fight in three)
    [{ ...man('torch', 78.4, .6), own: WINCH }, man('torch', 73.8, -.6)],
    [{ ...man('torch', 76, 1.2), own: HEAD }, man('docker', 77.8, 4.6), man('hookman', 73.4, 3.6)],
  ] }, { id: THIEVES, name: 'Bar thieves', level: 11, respawn: 75, mark: BARS, box: { min: { x: BARS.x - FAR, y: FLOOR - 1.5, z: BARS.z - FAR }, max: { x: BARS.x + FAR, y: FLOOR + 2.5, z: BARS.z + FAR } }, bands: [
    [thief('docker', -1.6, -.4), thief('docker', 1.4, -.9), thief('slinger', .3, 2.2)],
    [thief('docker', .6, -1.1), thief('runner', -1.6, -.4), thief('slinger', 1.8, 1.7)],
  ] }],
  jobs: each<Job>(card.id, 'contract', {
    'foundry.crew': (id) => ({ id, name: 'Room to pour', text: 'Beat the cutting crew', of: 3, counts: from, at: middle }),
    // (from the bars' seller to the slag's railing: past the noodles, and not through the bend)
    'foundry.bars': (id) => workOf(id, 'Two bars short', 'Fetch the bars from who sells them', { kind: 'bring', take: { at: by('sells-bars'), word: 'Take the bars' }, give: { at: by('looks-down'), word: 'Hand them over' }, to: 'Bring them to the slag\'s railing' }),
    'foundry.cut': (id) => ({ id, name: 'Cut up at the bend', text: 'Beat who leads the cutting crew', of: 1, counts: (f) => from(f) && f.rank === 'elite', at: middle, chain: { after: 'black-streets.cut', next: 'first-station.pipe', says: 'One pipe is left. The First Station needs it' } }),
    'foundry.crew-again': (id) => ({ id, name: 'The bend stays free', text: 'Beat the crew and those who come after', of: 6, counts: from, at: middle }),
    'foundry.count': (id) => ({ id, name: 'Count them again', text: 'Beat the men who take the bars', of: 3, counts: (f) => f.den === THIEVES, at: BARS }),
    'foundry.pour': (id) => workOf(id, 'Before it sets', 'Run from the gate to the casting bed', { kind: 'run', word: 'Start running', through: [spots.gate!.at, spots.yard!.at, spots.head!.at, spots.bed!.at], secs: 12 }),
  }),
};
