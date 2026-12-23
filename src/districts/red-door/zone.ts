// What there is to do on the terrace. It is the same place as the stair street (src/one/m3/ground.ts), so it has its id: the missions that begin at the
// red door begin here too, and the save knows only one. So its contracts are the street's as well: a list of its own here would take away the one he has on.
// (Its people are in people.ts: the street life finds them there by itself.)
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import { ALONG, inLane, spot } from '../../look/street/where';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { TO_ROOMS } from './m3';
import type { WayOut } from '../../zone/open/ways';
import { card } from './card';
import { findsNow } from './finds';
import { lampsNow } from './lamps';
import { people } from './people';
import { ROOF_DOWN } from './roof-homes';

const TOWER = 'red-door.tower', LANE = 'red-door.lane', PATROL = 'red-door.patrol';
/** On the stair tower, where the way from the terrace turns behind the small house: whoever climbs up to the theatre comes by here, and pays. The stair from below comes out on the tower's
 *  other side, and the one from above at the lane's far end: 12 m round both nobody waits for him */
const up = (s: number, q: number) => { const [x, y, z] = spot(s, q, 0.05); return { x, y, z }; }, own = (id: string, s: number, q: number, facing: number) => ({ kind: 'cleaver_boy' as const, own: OWN[id], at: up(s, q), facing });
/** one of them keeps a lookout towards the terrace: whoever comes from there sees him, and so finds the others */
const corners = [[-21, -4], [-21, .4], [-13.6, -4], [-13.6, .4]].map(([s, q]) => up(s!, q!)), x = corners.map((p) => p.x), z = corners.map((p) => p.z), BACK = Math.atan2(ALONG.out[0], ALONG.out[1]) + 1.5 * Math.PI, LOOKOUT = Math.atan2(ALONG.u[0], ALONG.u[1]);
/** in the kitchens' lane, 13 to 18 m along it: they take from the kitchens what comes in at night */
const deep = (s: number, q: number) => { const [x, y, z] = inLane(s, q, 0.05); return { x, y, z }; }, thief = (id: string, s: number, q: number) => { const at = deep(s, q), to = deep(s - 4, q); return { kind: 'cleaver_boy' as const, own: OWN[id], at, facing: Math.atan2(to.x - at.x, to.z - at.z) }; };
const ends = [[12.8, .3], [12.8, 3.2], [18, .3], [18, 3.2]].map(([s, q]) => deep(s!, q!)), ex = ends.map((p) => p.x), ez = ends.map((p) => p.z);
/** who stands there, by his name in people.ts */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
/** the company's patrol, from the passage 7 m into the same lane and back: three in step, their sergeant first */
const beat = deep(2.6, 1.7), turn = deep(7.2, 1.7), guard = (s: number, q: number) => ({ kind: 'cleaver_boy' as const, own: OWN['baton'], at: deep(s, q), facing: Math.atan2(turn.x - beat.x, turn.z - beat.z) });
const sides = [[-.6, .2], [-.6, 3.2], [9.4, .2], [9.4, 3.2]].map(([s, q]) => deep(s!, q!)), px = sides.map((p) => p.x), pz = sides.map((p) => p.z);
/** with the spots as the card has them now: after mission 6 they are others */
export const zoneNow = ({ spots } = card): Ground => ({
  id: 'stair-street', name: 'Red Door', levels: [1, 3], keeps: 'red-door',
  // before the first carts she is up here, at the south end of the rail; until two she is down on the stair.
  // (Not once the theatre lies there: then he himself gets up at that place)
  rares: spots.south && !('heap-top' in spots) ? [{ id: 'red-thread', name: 'Red Thread', from: 2, to: 6, days: 6, at: ['rail'], level: 3, foe: { kind: 'rope_dart', variant: 'red_thread', facing: BACK }, spots: { rail: spots.south.at } }] : [],
  jobs: each<Job>('red-door', 'contract', {
    'red-door.no-toll': (id) => ({ id, name: 'Nobody pays to climb', text: 'Beat the gang on the stair tower', of: 4, counts: (f) => f.den === TOWER, at: up(-17.5, -2) }),
    // (once the theatre lies there the two who give and take the parcel are gone, and the heap covers the ground he would hold)
    ...('heap-top' in spots ? {} : { 'red-door.parcel': (id) => workOf(id, 'Up to the rail', 'Fetch the parcel from the old one', { kind: 'bring', take: { at: by('old-one'), word: 'Take the parcel' }, give: { at: by('looks-out'), word: 'Hand it over' }, to: 'Bring it to the one at the rail' }) }),
    'red-door.kitchen': (id) => ({ id, name: 'What the kitchens need', text: 'Beat the thieves in the lane', of: 3, counts: (f) => f.den === LANE, at: deep(15.3, 1.6) }),
    'red-door.badge': (id) => ({ id, name: 'Send them down again', text: 'Beat whoever leads the patrol', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: beat }),
    ...('heap-top' in spots ? {} : { 'red-door.terrace': (id) => workOf(id, 'The terrace stays open', 'Hold the terrace', { kind: 'hold', at: up(1.5, 4.4), word: 'Stand here', reach: 5, secs: 45, level: 3, from: [up(-6.6, 3), up(13.4, 4.6)], men: [OWN.cleaver!, OWN.runner!, OWN.docker!, OWN.cleaver!] }) }),
  }),
  camps: [{ id: TOWER, name: 'Tower toll', level: 2, respawn: 45, mark: up(-17.5, -2), box: { min: { x: Math.min(...x), y: 191, z: Math.min(...z) }, max: { x: Math.max(...x), y: 194, z: Math.max(...z) } },
    bands: [
      [own('runner', -15.4, -1.3, LOOKOUT), own('cleaver', -17, -3.3, LOOKOUT), own('docker', -18, -1, LOOKOUT), own('cleaver', -19.7, -2.5, LOOKOUT)],
      [own('docker', -15.4, -1.3, LOOKOUT), own('runner', -16.8, -3.3, LOOKOUT), own('cleaver', -18.2, -1.1, LOOKOUT), own('tollgun', -19.8, -2.6, LOOKOUT)],
      [own('cleaver', -15.4, -1.3, LOOKOUT), own('docker', -17, -3.2, LOOKOUT), own('docker', -18, -1.1, LOOKOUT), own('cleaver', -19.7, -2.6, LOOKOUT)],
    ] },
  { id: LANE, name: 'Kitchen thieves', level: 3, respawn: 45, mark: deep(15.3, 1.6), box: { min: { x: Math.min(...ex), y: 191, z: Math.min(...ez) }, max: { x: Math.max(...ex), y: 194, z: Math.max(...ez) } },
    bands: [
      [thief('cleaver', 14, 2.5), thief('runner', 15.3, 1.9), thief('cleaver', 16.7, 2.5)],
      [thief('runner', 14, 2.2), thief('docker', 15.4, 2.5), thief('cleaver', 16.7, 2)],
    ] },
  { id: PATROL, name: 'Company patrol', level: 3, hard: true, respawn: 90, mark: beat, walks: { by: { x: turn.x - beat.x, y: 0, z: turn.z - beat.z }, pace: 1.15, notices: 5 }, box: { min: { x: Math.min(...px), y: 191, z: Math.min(...pz) }, max: { x: Math.max(...px), y: 194, z: Math.max(...pz) } },
    bands: [[{ ...guard(2.6, 1.7), own: Object.assign(sergeant(), { elite: true, name: 'Patrol sergeant', /* (2.6 is mission 1's: here he comes with two guards) */ hp: 2 }) }, guard(1.2, 1), guard(1.2, 2.4)]] }],
  lamps: lampsNow('heap-top' in spots), finds: findsNow('heap-top' in spots),
  missions: spots.door!.at, /* (all of them: the noodle cart's among them, or nobody could eat there) */ spots: { ...spots, 'red-door': spots.door! },
  keepers: ['tailor'],
  ways: each<WayOut>('red-door', 'way out', { /* up to the homes on the roof beside the theatre, and down again */ 'to-roof': (id) => ({ id, from: spots['roof-door']!.at, name: 'Roof homes', to: 'city', spot: 'red-door/roof', within: true }), 'from-roof': (id) => ({ id, from: ROOF_DOWN, name: 'the terrace', to: 'city', spot: 'red-door/roof-door', within: true }), 'to-stair-street': (id) => ({ id, from: spots.stair!.at, name: 'Stair street', to: 'stair-street', spot: 'red-door' }), /* over the theatre, so only while it stands: later his things are in the room on the stair (src/one/m3/his-room.ts) */ ...('rooms' in spots ? { 'to-rooms': (id) => ({ ...TO_ROOMS, id }) } : {}) }),
});
