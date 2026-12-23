// What there is to do in the Hanging Village's first street. Rope thieves sit at the south end of the second row; the Company's men hang tags on the great
// ropes on the third, and once a rope has a tag it may be cut. A lad runs the first row with a coil that isn't his. A patrol walks the second street's fourth floor. A kitchen, a mender, six things to find, and a race up the rows (line.ts).
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Finds } from '../../zone/finds';
import { workOf, type Ground } from '../../zone/grounds';
import { passer, type TroubleAt } from '../../zone/open/trouble';
import { BELOW } from './below';
import { card } from './card';
import { LINE_RACE, TRIED } from './line';
import { SECOND, STAIR, TERRACES } from './second';
import { ROW, floorOf } from './where';

const THIEVES = 'hanging-village.thieves', TAGS = 'hanging-village.tags', PATROL = 'hanging-village.patrol', NORTH = Math.PI, EAST = Math.PI / 2;
const man = (row: number, own: DenFoe['own']) => (x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own, at: { x, y: floorOf(row) + .05, z }, facing: NORTH });
const two = (id: string) => man(1, { ...OWN[id]!, look: 'climbers' }), three = (id: string) => man(2, OWN[id]), /* (no sergeant: with those two beside him the ordinary test player beat him 4 times of 12) */ chief = man(2, { ...OWN.baton!, elite: true, name: 'Rope inspector', hp: OWN.baton!.hp * 3.1, dmg: 1.3 });
const of = (den: string) => (f: Foe): boolean => f.den === den, box = (row: number, from: number, to: number) => ({ min: { x: -180.6, y: floorOf(row) - 1.2, z: from }, max: { x: -173.6, y: floorOf(row) + 2.6, z: to } });
/** The company looks in on the kitchens: along the second street's fourth floor, where nobody of the village stands, from the first house to the terrace and
 *  back. Two in file: the way is 1.9 m wide, and the terrace leaves room for a fight */
const FOURTH = SECOND.find((h) => h.id === 'b0h3')!, WALK = { from: -154, to: -136.6 } as const;
const beat = (back: number): { x: number; y: number; z: number } => ({ x: FOURTH.x + 2.3, y: FOURTH.y! + .05, z: WALK.from + back });
const walker = (id: string, back: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: beat(back), facing: 0 });
/** the first row from the rope makers' post to the last house, between the wall and the drop: the galleries hang a little further back from house to house */
const LINE = { x: -174.33, z: -117.23, yaw: Math.atan2(-1.57, 21.4) } as const;
/** no room for two against one: here somebody only runs */
export const trouble: TroubleAt = { from: LINE, spots: [], ends: [0, 21.5], floor: () => ROW + .03, half: 1, man: passer(1631, [.12, .1, .07], 52), thief: passer(1637, [.07, .1, .12], 18) };

const at = (x: number, y: number, z: number, facing: number) => ({ on: { at: { x, y: y + .05, z }, facing } });
export const finds: Finds = {
  // from the third row's landing out over the gap and down on Gold Street
  views: [{ id: 'landing', name: 'Over the gap', on: card.spots.view!, from: EAST + 1, to: EAST - 1, shows: 60, down: .3 }],
  hidden: [
    // under the floors, at both ends of the boards that hang there; and behind the last house of the third row
    { id: 'boards-north', look: 'kitbag', paint: 'olive', ...at(-173.95, BELOW, -116.3, NORTH), holds: { pockets: 7 } }, { id: 'boards-south', look: 'red-chest', ...at(-175.42, BELOW, -96.1, 0), holds: { base: 'step-boots', grade: 2 } },
    { id: 'third-row', look: 'satchel', ...at(-176.05, floorOf(2), -119.3, EAST), holds: { pockets: 6 } },
    // over the third row, on the planks at the head of the stair; and in the second street on the fourth floor's terrace, where the patrol turns, and where its own stair ends
    { id: 'stair-head', look: 'shoulder-bag', ...at(-176.5, floorOf(4), -118.1, EAST), holds: { pockets: 8 } }, { id: 'fourth-terrace', look: 'sack', ...at(-175.4, TERRACES[3]!.y, -135.5, EAST), holds: { base: 'reed-hat', grade: 2 } },
    { id: 'second-stair', look: 'parcels', ...at(-176.6, STAIR.landings.at(-1)!.y, -162.35, 0), holds: { pockets: 7 } },
  ],
};
export const zone: Ground = {
  id: card.id, name: card.name, levels: [13, 15], spots: card.spots, finds, keepers: ['noodles'], quiet: [card.spots.noodles!.at], trouble, races: TRIED ? [LINE_RACE] : [], rares: [],
  camps: [
    { id: THIEVES, name: 'Rope thieves', level: 14, respawn: 90, mark: { x: -176.9, y: floorOf(1) + .05, z: -96.2 }, box: box(1, -104, -89.4), bands: [
      // (no dockers: they need a run-up of four metres, and up here one would back into the rock and wait there for good)
      [two('cleaver')(-177.3, -95.9), two('cleaver')(-176.2, -97.2), two('spear')(-176.3, -94.9)],
      [two('cleaver')(-177.2, -96.6), two('knives')(-177.4, -95.1), two('runner')(-176.05, -96)],
    ] },
    { id: TAGS, name: 'Rope inspectors', level: 15, hard: true, respawn: 120, mark: { x: -176.9, y: floorOf(2) + .05, z: -99.9 }, box: box(2, -106.4, -91.2), bands: [
      // (over seven metres from the thieves' post a floor below, or they would take turns with them)
      [chief(-177.3, -99.9), three('shield')(-176.1, -100.75), three('baton')(-176.4, -98.6)],
    ] },
    { id: PATROL, name: 'Company patrol', level: 14, respawn: 90, mark: beat(0), walks: { by: { x: .25, y: 0, z: WALK.to - WALK.from - 1.5 }, pace: 1.15, notices: 5 }, box: { min: { x: -179, y: FOURTH.y! - 1.2, z: -155.2 }, max: { x: -173, y: FOURTH.y! + 2.6, z: -134.9 } }, bands: [
      [walker('shield', 1.5), walker('baton', 0)], [walker('baton', 1.5), walker('shield', 0)],
    ] },
  ],
  jobs: [
    { id: 'hanging-village.thieves', name: 'What holds the houses', text: 'Beat the rope thieves on the second row', of: 3, counts: of(THIEVES), at: { x: -176.9, y: floorOf(1) + .05, z: -96.2 } },
    { id: 'hanging-village.inspector', name: 'Not that rope', text: 'Beat the inspector on the third row', of: 1, counts: (f) => f.den === TAGS && f.rank === 'elite', at: { x: -176.9, y: floorOf(2) + .05, z: -99.9 } },
    { id: 'hanging-village.patrol', name: 'Boots over the kitchens', text: 'Beat the patrol on the fourth floor', of: 2, counts: of(PATROL), at: beat(0) },
    // (to who combs the hemp. The White Wards want the same cable)
    workOf('hanging-village.cable', 'One more house', 'Give the cable to who combs the hemp. The White Wards go without', { kind: 'find', at: [card.spots.work!.at], word: 'Give her the cable', no: '' }, { after: 'sparrow-town.cable', or: ['white-wards.cable'], reward: 'rope-soles' }),
    { id: 'hanging-village.runner', name: 'The rope runner', text: 'Catch him on the first row', of: 1, deed: 'thief', counts: () => false, at: card.spots.doors!.at },
  ],
};
