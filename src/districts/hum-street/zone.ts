// What there is to fight in Hum Street: gate contractors in grey coats, who come with a number and a net and want the benches shut, and now and then the
// Bell Runner. The gallery is 3.7 m wide, so there are three of them and no more. North of the bridge and on the grating over the gap nobody stands.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { EDGE, FLOOR, spot } from './where';

const CAMP = 'hum-street.contractors', GANG = { from: 30.5, to: 41, middle: 35.5 } as const;
const at = (s: number, out: number): { x: number; y: number; z: number } => { const [x, y, z] = spot(s, out, 0.05); return { x, y, z }; };
/** he comes from the bridge, so that is where they look */
const man = (id: string, s: number, out: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(s, out), facing: Math.PI });
const a = at(GANG.from, EDGE), b = at(GANG.to, 0), from = (f: Foe): boolean => f.den === CAMP;

export const zone: Ground = {
  id: 'hum-street', name: 'Hum Street', levels: [4, 6], spots: card.spots, finds,
  // (a camp's level is the highest it gets: it grows with him up to that, and is never above him)
  camps: [{ id: CAMP, name: 'Gate contractors', level: 6, respawn: 60, mark: at(GANG.middle, 1.8), box: { min: { x: Math.min(a.x, b.x), y: FLOOR - 1.5, z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), y: FLOOR + 2.5, z: Math.max(a.z, b.z) } }, bands: [
    [man('shield', 34.4, 1.8), man('baton', 36, 0.9), man('baton', 36.6, 2.6)],
    [man('baton', 34.4, 1.2), man('baton', 35.2, 2.6), man('rifle', 38.6, 1.9)],
    // (he fills the gallery, so there are two)
    [{ ...man('baton', 35.4, 1.8), own: Object.assign(sergeant(), { elite: true, /* (2.6 is mission 1's: here he comes with guards) */ hp: 2, name: 'Contractors\' sergeant' }) }, man('baton', 37.4, 1.2)],
  ] }],
  // (beyond the gap: he once stood before the noodles, and from five in the afternoon on nobody could eat)
  rares: [{ id: 'bell-runner', name: 'Bell Runner', from: 17, to: 3, days: 6, at: ['shops'], level: 6, foe: { kind: 'painted_knife', variant: 'bell_runner', facing: Math.PI }, spots: { shops: at(28.6, 1.9) } }],
  jobs: [
    { id: 'hum-street.open-benches', name: 'The benches stay open', text: 'Beat the gate contractors', of: 3, counts: from, at: at(GANG.middle, 1.8) },
    { id: 'hum-street.no-numbers', name: 'Nobody gets a number', text: 'Beat them and those who come after', of: 6, counts: from, at: at(GANG.middle, 1.8) },
  ],
};
