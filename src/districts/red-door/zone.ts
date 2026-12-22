// What there is to do on the terrace. It is the same place as the stair street (src/one/m3/ground.ts), so it has its id: the missions that begin at the
// red door begin here too, and the save knows only one. So its contracts are the street's as well: a list of its own here would take away the one he has on.
// (Its people are in people.ts: the street life finds them there by itself.)
import { OWN } from '../../foes/kinds';
import { ALONG, spot } from '../../look/street/where';
import type { Ground } from '../../zone/grounds';
import { card } from './card';

const TOWER = 'red-door.tower';
/** the roof of the stair tower, 8 m past the terrace's north end: whoever climbs up to the theatre comes by here, and pays */
const up = (s: number, q: number) => { const [x, y, z] = spot(s, q, 0.05); return { x, y, z }; }, own = (id: string, s: number, q: number, facing: number) => ({ kind: 'cleaver_boy' as const, own: OWN[id], at: up(s, q), facing });
const corners = [[-29, 8.4], [-29, 11.6], [-17.5, 10.6], [-17.5, 13.8]].map(([s, q]) => up(s!, q!)), x = corners.map((p) => p.x), z = corners.map((p) => p.z), BACK = Math.atan2(ALONG.out[0], ALONG.out[1]) + 1.5 * Math.PI;
/** with the spots as the card has them now: after mission 6 they are others */
export const zoneNow = ({ spots: { door, foot, stair } } = card): Ground => ({
  id: 'stair-street', name: 'Red Door', levels: [1, 3], jobs: [], rares: [],
  camps: [{ id: TOWER, name: 'Tower toll', level: 2, respawn: 45, mark: up(-23, 11), box: { min: { x: Math.min(...x), y: 191, z: Math.min(...z) }, max: { x: Math.max(...x), y: 194, z: Math.max(...z) } },
    bands: [
      [own('cleaver', -20.4, 11.6, BACK), own('docker', -22.8, 10.4, BACK), own('cleaver', -24.6, 11.4, BACK)],
      [own('runner', -20.8, 11, BACK), own('cleaver', -22.6, 11.9, BACK), own('tollgun', -25.4, 10.6, BACK)],
      [own('docker', -20.6, 11.2, BACK), own('docker', -23, 11.6, BACK), own('cleaver', -25, 10.4, BACK)],
    ] }],
  missions: door!.at, spots: { 'red-door': door!, foot: foot! },
  ways: [{ id: 'to-stair-street', from: stair!.at, name: 'Stair street', to: 'stair-street', spot: 'red-door' }],
});
