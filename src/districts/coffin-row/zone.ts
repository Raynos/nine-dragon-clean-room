// What there is to fight on Coffin Row. An emptying crew clears homes at the south end of the lower road; a cable crew, who took the lamps down over the south end of the upper one, has its winch right below;
// and a company patrol counts beds in the north. Each that has been beaten is one hand less for Chow's side of the quarrel (docs: Chow, "Camps").
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import type { Camp, Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { RACE } from './race';
import { on, type Road } from './where';

const EMPTY = 'coffin-row.emptying', CABLE = 'coffin-row.cable', PATROL = 'coffin-row.patrol';
/** he comes down the road from the north, and that is where they look; the patrol looks where it goes */
const NORTH = Math.PI, SOUTH = 0;
const man = (road: Road, facing: number) => (id: string, z: number, away: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: on(road, z, away, .05), facing }), e = man('low', NORTH), c = man('low', NORTH), p = man('low', SOUTH);
const camp = (id: string, name: string, road: Road, from: number, to: number, more: Pick<Camp, 'level' | 'respawn' | 'bands'> & Partial<Camp>): Camp => {
  const a = on(road, from, 0), b = on(road, to, 0), mark = on(road, (from + to) / 2, 1, .05); return { id, name, mark, box: { min: { x: Math.min(a.x, b.x) - 2.4, y: a.y - 1.5, z: from }, max: { x: Math.max(a.x, b.x) + 2.4, y: a.y + 2.6, z: to } }, ...more };
};
const of = (den: string) => (f: Foe): boolean => f.den === den, beat = on('low', -119, 1.2, .05), end = on('low', -101, 1.2, .05);

export const zone: Ground = {
  id: 'coffin-row', name: 'Coffin Row', levels: [7, 9], spots: card.spots, finds, races: [RACE], keepers: ['noodles', 'tea'],
  // (a camp's level is the highest it gets: it grows with him up to that, and is never above him)
  // (the stair in the rock comes out at z -59.9, between the two crews of the lower road: at its mouth both are asleep, and whoever steps back from one by 8 m has not met the
  // other. The cable crew stood on the upper road until a footbridge came out there, and nobody steps off a bridge into three men. Their hook men stand at the far end: a line
  // pulls him away from the other crew, not towards it)
  camps: [
    camp(EMPTY, 'Emptying crew', 'low', -73.5, -64.8, { level: 8, respawn: 60, bands: [
      [e('hookman', -69.6, 1.2), e('baton', -67.8, .2), e('baton', -67.4, 1.6)],
      [e('hookman', -69.4, .4), e('torch', -67.2, 1.5), e('baton', -68.4, 1.7), e('baton', -65.6, .3)],
    ] }),
    camp(CABLE, 'Cable crew', 'low', -56.4, -50.5, { level: 9, respawn: 60, bands: [
      [c('torch', -55, 1.1), c('hookman', -52.4, .3), c('hookman', -52, 1.7)],
      // (the winchman is worth two)
      [c('torch', -55, .4), c('winchman', -52.2, 1.2)],
    ] }),
    camp(PATROL, 'Bed counters', 'low', -121, -98, { level: 9, hard: true, respawn: 90, mark: beat, walks: { by: { x: end.x - beat.x, y: 0, z: end.z - beat.z }, pace: 1.15, notices: 7 },
      bands: [[{ kind: 'cleaver_boy', own: Object.assign(sergeant(), { elite: true, name: 'Bed counter', hp: 1.4, dmg: 0.7 }), at: beat, facing: SOUTH }, p('shield', -120.6, .5), p('baton', -120.8, 1.7)]] }),
  ],
  rares: [{ id: 'night-porter', name: 'Night Porter', from: 18, to: 6, days: 6, at: ['upper'], level: 9, foe: { kind: 'cleaver_boy', variant: 'night_porter', facing: SOUTH }, spots: { upper: on('high', -118.6, 1.2, .05) } }],
  jobs: [
    { id: 'coffin-row.beds', name: 'Nobody loses a bed', text: 'Beat the emptying crew', of: 3, counts: of(EMPTY), at: on('low', -68, 1, .05) },
    { id: 'coffin-row.lamps', name: 'The lamps stay up', text: 'Beat the cable crew', of: 3, counts: of(CABLE), at: on('low', -53.6, 1, .05) },
    { id: 'coffin-row.count', name: 'Nobody counts here', text: 'Beat whoever leads the patrol', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: beat },
    { id: 'coffin-row.sleep', name: 'Let them sleep', text: 'Beat anyone who wakes the row', of: 7, counts: (f) => f.den === EMPTY || f.den === CABLE, at: on('low', -68, 1, .05) },
  ],
};
