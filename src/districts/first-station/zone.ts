// What there is to do in the First Station: soup at the head of the tables, a counter in the east wall, six things to find and a place to look from.
// Two stores in the far end of the east wall are shut: whoever sits before them has rice behind them and won't share it. They move to the nave with it.
// Others walk along the bunks and take the red tags off whoever sleeps: no tag, no rice tomorrow. And in the nave they roll up the wire that was laid by hand, for its copper.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Finds } from '../../zone/finds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { FLOOR, REEL, STORES, TRUNK } from './where';

const { spots } = card, PI = Math.PI;
export const finds: Finds = {
  // from the front door's threshold down the whole hall, from its east wall round to the bunks
  views: [{ id: 'front-door', name: 'The long table', on: spots.view!, from: PI * 0.86, to: PI * 1.1, shows: 40 }],
  hidden: [
    // between the cable and its pier; behind the rice; and in the corner of the threshold, where nobody goes
    { id: 'cable', look: 'satchel', on: spots['find 1']!, holds: { pockets: 6 } },
    { id: 'rice', look: 'bundle', on: spots['find 2']!, holds: { pockets: 5 } },
    { id: 'threshold', look: 'keepsake-box', on: spots['find 3']!, holds: { pockets: 9 } },
    // where the bunks end, behind the lockers by the doors, and in the nave's far corner
    { id: 'bunks', look: 'bundle', on: spots['find 4']!, holds: { pockets: 5 } },
    { id: 'lockers', look: 'satchel', on: spots['find 5']!, holds: { pockets: 6 } },
    { id: 'wire', look: 'keepsake-box', on: spots['find 6']!, holds: { pockets: 9 } },
  ],
};
const STORE = 'first-station.stores', { x0, x1, z0, z1 } = STORES, from = (f: Foe): boolean => f.den === STORE, at = (x: number, z: number) => ({ x, y: FLOOR + 0.05, z }), middle = at(-58, -37);
/** Along the bunks and back, past the shops of the west wall: they stay so far from where he gets up, and he has a way round them between the tables */
const TAGS = 'first-station.tags', BEAT = { x: -76.4, z: -30, by: 18.6 }, WIRE = 'first-station.wire', BY_REEL = at(REEL[0] - 1.3, REEL[1]);
/** he comes up the aisle from the shops, at +z */
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(x, z), facing: 0 });
/** in step along the bunks, towards the front door */
const steps = (id: string, off: number, back: number): DenFoe => ({ ...man(id, BEAT.x + off, BEAT.z - back), facing: 0 });
/** round the reel in the nave's far end, between two of its pillars, with their eyes on the doors */
const cuts = (id: string, x: number, z: number): DenFoe => ({ ...man(id, x, z), facing: -PI / 2 });
/** he holds the key to both stores: as strong as two */
const HEAD = { ...OWN.docker!, elite: true, name: 'Head hoarder', hp: OWN.docker!.hp * 3, dmg: 1.25 };
/** at the end of a table, before two shops in the west wall, and by the two who talk */
const ASKED = [at(-69.5, -25.8), at(-77.9, -30), at(-77.9, -24.6), at(-59.4, -8.4)];
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], rares: [], spots, finds, board: spots.contract!.at,
  // (a camp's level is the highest it gets: it grows with him up to that, and is never above him)
  camps: [{ id: STORE, name: 'Rice hoarders', level: 12, respawn: 60, mark: middle, box: { min: { x: x0, y: FLOOR - 1.5, z: z0 }, max: { x: x1, y: FLOOR + 2.5, z: z1 } }, bands: [
    [man('docker', -58.2, -34.6), man('runner', -58.8, -37.4), man('slinger', -58, -41.4)],
    [man('docker', -58.7, -35.2), man('docker', -57.9, -38), man('slinger', -58.3, -41.6)],
    [{ ...man('docker', -58.3, -36.4), own: HEAD }, man('runner', -58.9, -34.4), man('slinger', -58.1, -41.5)],
  ] },
  { id: TAGS, name: 'Tag thieves', level: 11, respawn: 90, mark: at(BEAT.x, BEAT.z), walks: { by: { x: 0, y: 0, z: BEAT.by }, pace: 1.05, notices: 4 }, box: { min: { x: -78.8, y: FLOOR - 1.5, z: BEAT.z - 2 }, max: { x: -75.2, y: FLOOR + 2.5, z: BEAT.z + BEAT.by + 1 } }, bands: [
    [steps('cleaver', 0, 0), steps('runner', -0.5, 1.2), steps('cleaver', 0.5, 1.3)],
    [steps('docker', 0, 0), steps('cleaver', -0.5, 1.3), steps('runner', 0.5, 1.2)],
  ] },
  { id: WIRE, name: 'Copper thieves', level: 12, respawn: 60, mark: BY_REEL, /* (the city's felt floors have a slit across the nave at x -61.3: floors.ts closes it, and with the next feeling this line goes) */ roof: { min: { x: -70, y: FLOOR - .5, z: -58.5 }, max: { x: -36, y: FLOOR + 3, z: -46.2 } }, box: { min: { x: -48.5, y: FLOOR - 1.5, z: -57.6 }, max: { x: -36.4, y: FLOOR + 2.5, z: -47 } }, bands: [
    [cuts('cleaver', -43.6, -50.6), cuts('hookman', -42.4, -54.9), cuts('runner', -40.6, -50.2)],
    [cuts('docker', -43.8, -54.4), cuts('cleaver', -43.2, -50.4), cuts('slinger', -40.2, -53.6)],
    [cuts('hookman', -43.7, -51), cuts('cleaver', -43.6, -54.8), cuts('cleaver', -40.4, -52.2)],
  ] }],
  // (at the switchboard: a bad rivet in the trunk is heard before it is seen)
  rounds: [{ id: 'first-station.trunk', name: 'The bad rivet', word: 'Find the bad rivet', start: at(-57.6, TRUNK.z0 + 1), facing: PI / 2, from: { x: -56.6, y: FLOOR + TRUNK.top, z: TRUNK.z0 + 0.4 }, to: { x: -56.6, y: FLOOR + TRUNK.top, z: TRUNK.z1 - 0.4 }, heads: 12, finds: 3, medals: { bronze: 70, silver: 46, gold: 30 } }],
  jobs: each<Job>(card.id, 'contract', {
    'first-station.table': (id) => ({ id, name: 'One table', text: 'Beat the hoarders at the stores', of: 3, counts: from, at: middle }),
    'first-station.six': (id) => ({ id, name: 'Open the stores', text: 'Beat them and those who come after', of: 6, counts: from, at: middle }),
    'first-station.sleepers': (id) => ({ id, name: 'Under the pillow', text: 'Beat the thieves who walk along the bunks', of: 3, counts: (f) => f.den === TAGS, at: at(BEAT.x, BEAT.z + BEAT.by / 2) }),
    'first-station.copper': (id) => ({ id, name: 'Laid by hand', text: 'Beat the copper thieves in the nave', of: 3, counts: (f) => f.den === WIRE, at: BY_REEL }),
    // (the board has a tag for every table, red for who has eaten: those who eat, wash, mend and talk are asked, another one knows each time)
    // (the end of a chain that begins in the Black Streets. The pipe lies at the other end of the trader's counter: on his own spot stands his button)
    'first-station.pipe': (id) => workOf(id, 'Back in the wall', 'Fetch the pipe from the trader', { kind: 'bring', take: { at: { ...spots.trader!.at, z: spots.trader!.at.z + 1.7 }, word: 'Take the pipe' }, give: { at: spots['warm-wall']!.at, word: 'Put it back' }, to: 'Bring it to the warm wall' }, { after: 'foundry.cut', reward: 'pipe-jian' }),
    'first-station.tag': (id) => workOf(id, 'One tag left', 'Ask whose tag still hangs on the board', { kind: 'find', at: ASKED, word: 'Ask', no: 'Not mine. I\'ve eaten.' }),
  }),
};
