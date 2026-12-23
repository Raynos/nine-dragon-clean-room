// What there is to do on the dark stair. Three of the company's guards walk its steps up and down; at the top, before the boarded end, three carry off by night
// what the strip crew has cut loose by day. And two things lie where one finds them only by going up to the beams, or behind the crates.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Hidden } from '../../zone/finds';
import type { Camp, Ground } from '../../zone/grounds';
import { NORTH, OUT, SOUTH } from '../sparrow-town/where';
import { card } from './card';
import { BEAMS, FLOOR, ROWS, rise, spot } from './where';

const RAD = Math.PI / 180, PATROL = 'sparrow-town-below.patrol', NIGHT = 'sparrow-town-below.night';
/** on the step at s, or so much over it */
const at = (s: number, q: number, up = .05) => { const [x, y, z] = spot(s, q, rise(s) + up); return { x, y, z }; };
const man = (id: string, s: number, q: number, facing: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(s, q), facing: facing * RAD });
/** one who carries: dark clothes, a cloth over the mouth, the frame with the sacks on his back (their guards with spear and sword have their hands free) */
const carrier = (id: string, s: number, q: number): DenFoe => ({ ...man(id, s, q, NORTH), own: { ...OWN[id]!, look: 'sack-carriers' } });
const box = (from: number, to: number): Camp['box'] => { const a = at(from, 2.4), b = at(to, -2.4); return { min: { x: Math.min(a.x, b.x), y: FLOOR - 1, z: a.z }, max: { x: Math.max(a.x, b.x), y: FLOOR + 5, z: b.z } }; };
/** Their beat, down the upper steps and back: clear of whoever meets the guide at the foot (the `rests` of a story counts only once he has it), and 12 m short of the men at the top.
 *  It begins at its upper end: one comes in on foot at s 0, and a gang nearer than 25 m to that isn't there for him (grounds.ts, SUDDEN) */
const BEAT = { from: 34, to: 22 } as const, TOP = 51, first = at(BEAT.from, 0), last = at(BEAT.to, 0);
const of = (den: string) => (f: Foe): boolean => f.den === den, lies = (s: number, q: number, up: number, facing: number): Pick<Hidden, 'on'> => ({ on: { at: at(s, q, up), facing: facing * RAD } });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [13, 15], spots: card.spots, rares: [],
  finds: { views: [], hidden: [
    { id: 'beam', look: 'valise', ...lies(39, ROWS[0], BEAMS + .02, NORTH), holds: { pockets: 12 } },
    { id: 'crates', look: 'bundle', ...lies(2.9, -2, .06, OUT), holds: { pockets: 7 } },
  ] },
  camps: [
    { id: PATROL, name: 'Company guards', level: 14, respawn: 90, mark: at(BEAT.from, .4), walks: { by: { x: last.x - first.x, y: last.y - first.y, z: last.z - first.z }, pace: 1.15, notices: 7 }, box: box(BEAT.to - 3, BEAT.from + 4), bands: [[man('spear', BEAT.from, .5, NORTH), man('baton', BEAT.from + 1.3, -.7, NORTH), man('baton', BEAT.from + 2.6, .8, NORTH)]] },
    { id: NIGHT, name: 'Night carriers', level: 14, respawn: 60, mark: at(TOP, 0), /* (he may stand by the door at s 45 and wake nobody) */ box: box(TOP - 3, 58), bands: [
      [carrier('docker', TOP - .6, .5), carrier('hookman', TOP + 1.4, -1), man('spear', TOP + 3, .9, NORTH)],
      [carrier('docker', TOP - .4, -.8), carrier('torch', TOP + 1.6, .9), man('dashsword', TOP + 3.2, -.5, NORTH)],
    ] },
  ],
  jobs: [
    { id: 'sparrow-town-below.night', name: 'It stays in the street', text: 'Beat those who carry it off', of: 3, counts: of(NIGHT), at: at(TOP, 0) },
    { id: 'sparrow-town-below.guards', name: 'Nobody asked for guards', text: 'Beat the guards on the stair', of: 3, counts: of(PATROL), at: first },
  ],
};
