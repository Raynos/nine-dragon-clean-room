// What there is to do in the White Wards. The company's men stand in the yard at its upper end with a list of names, and whoever is on
// it finds that the clinic has no bed for them (story/camp-kinds.json, company-gate). In the turn
// below a crew takes the pumps apart that breathe for the ward (strip-crew).
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { RAD, mark, turnOf } from './where';

const LIST = 'white-wards.list', M = mark(12, -0.4, -1.8, 0).at, ROUND = 5;
/** the yard, and the walk before it from two bays below to the white door: steps, no holes */
const FLOOR = { min: { x: M.x - 4.8, y: M.y - 2.6, z: M.z - 9 }, max: { x: M.x + 9, y: M.y + 2.6, z: M.z + 9 } };
/** they look out of the yard at whoever comes up the steps */
const man = (id: string, x: number, z: number, turn = -30): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], ...mark(12, x, z, turn) });
/** he has the list in his pocket */
const KEEPER = { ...OWN.baton!, elite: true, name: 'List keeper', hp: OWN.baton!.hp * 3, dmg: 1.3 };
const PUMPS = 'white-wards.pumps', N = mark(-10, -0.4, -1.8, 0).at, UNDER = { min: { x: N.x - 9, y: N.y - 2.6, z: N.z - 9 }, max: { x: N.x + 9, y: N.y + 2.6, z: N.z + 9 } };
const works = (id: string, x: number, z: number, turn = 20): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], ...mark(-10, x, z, turn) });
const out = (turnOf(6) + 0) * RAD;
/** Two of the company's look at whoever comes over the bridge: from the porch through the great arch to the street, the only 12 m here that are straight and level */
const BRIDGE = 'white-wards.bridge', PORCH = { x: -4.6, y: 337.8, z: -110.9 }, BEAT = { x: 3.6, y: 0, z: -11 }, PASSAGE = { min: { x: -7.5, y: PORCH.y - 1.5, z: PORCH.z + BEAT.z - 2 }, max: { x: 1.8, y: PORCH.y + 2.6, z: PORCH.z + 2.2 } };
const watch = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: PORCH.x + x, y: PORCH.y, z: PORCH.z + z }, facing: Math.atan2(BEAT.x, BEAT.z) });
export const zone: Ground = {
  id: 'white-wards', name: 'White Wards', levels: [13, 15], /* (whoever makes arms and legs mends his gear too: `bench` is what the shops call that counter) */ spots: { ...card.spots, bench: mark(-7, -0.6, -0.55, 180), 'bench-keeper': mark(-7, -0.6, -2.2, 0) }, keepers: ['tea'], rares: [],
  camps: [{ id: LIST, name: 'Names on a list', level: 14, respawn: 75, mark: M, /* (the city's own ways know neither the yard nor the ring: without a floor of their own they are gone in the first tick) */ roof: FLOOR, box: { min: { x: M.x - ROUND, y: M.y - 1.5, z: M.z - ROUND }, max: { x: M.x + ROUND, y: M.y + 2.6, z: M.z + ROUND } }, bands: [
    [man('baton', -1.4, -1.2), man('shield', 0.5, -1.0), man('baton', -0.6, -2.7), man('baton', 1.2, -4.2)],
    [man('shield', -0.9, -1.0), man('baton', 0.9, -1.8), man('baton', -1.6, -3.0), man('grenade', 0.6, -4.4)],
    [{ ...man('baton', -0.4, -2.6), own: KEEPER }, man('shield', -1.2, -1.1), man('baton', 1.0, -1.7)],
  ] }, { id: PUMPS, name: 'The crew at the pumps', level: 14, respawn: 75, mark: N, roof: UNDER, box: { min: { x: N.x - ROUND, y: N.y - 1.5, z: N.z - ROUND }, max: { x: N.x + ROUND, y: N.y + 2.6, z: N.z + ROUND } }, bands: [
    [works('docker', -0.9, -1.4), works('hookman', 1.0, -2.1), works('docker', 0.7, -0.9)],
    [works('torch', 1.0, -2.0), works('docker', -0.8, -1.2), works('docker', 0.4, -1.2)],
  ] }, { id: BRIDGE, name: 'Bridge watch', level: 14, respawn: 90, mark: PORCH, walks: { by: BEAT, pace: 1.1, notices: 5 }, box: PASSAGE, roof: PASSAGE, bands: [[watch('shield', 0.5, -0.6), watch('grenade', -0.4, 0.6)]] }],
  jobs: [{ id: 'white-wards.list', name: 'Names on a list', text: 'Beat the company\'s men in the yard', of: 4, counts: (f) => f.den === LIST, at: M }, { id: PUMPS, name: 'Somebody wants the copper', text: 'Stop the crew that takes the pumps apart', of: 3, counts: (f) => f.den === PUMPS, at: N },
    { id: BRIDGE, name: 'Who comes across', text: 'Beat the two who watch the bridge', of: 2, counts: (f) => f.den === BRIDGE, at: PORCH },
    // (to who keeps the pumps, for the motor that stands still. The Hanging Village wants the same cable)
    workOf('white-wards.cable', 'The still pump', 'Give the cable to who keeps the pumps. The Hanging Village goes without', { kind: 'find', at: [card.spots.cable!.at], word: 'Give him the cable', no: '' }, { after: 'sparrow-town.cable', or: ['hanging-village.cable'], reward: 'wound-cuff' }),
    // (from the one who makes them, up the whole street to the one who fits them)
    workOf('white-wards.foot', 'The left one', 'Fetch a foot from who makes them', { kind: 'bring', take: { at: card.spots.limbs!.at, word: 'Take the foot' }, give: { at: card.spots.feet!.at, word: 'Hand it over' }, to: 'Bring it up to the sign of the foot' }),
    workOf('white-wards.number', 'Number sixty-one', 'Ask whose number was called', { kind: 'find', at: ['midwife', 'eyes', 'dentist'].map((s) => card.spots[s]!.at), word: 'Ask for number sixty-one', no: 'Not mine. I have a while to go.' })],
  breaths: [{ id: 'white-wards.bag', name: 'Twelve breaths', word: 'Take the bag', start: card.spots.bag!.at, facing: card.spots.bag!.facing, of: 12 }],
  finds: {
    views: [{ id: 'arch', name: 'The tooth, the eye and the foot', on: card.spots.view!, from: out - 0.7, to: out + 0.7, shows: 45, down: 0.12 }],
    hidden: [{ id: 'behind-desk', look: 'parcels', on: card.spots['find 1']!, holds: { pockets: 5 } }, { id: 'yard', look: 'kitbag', paint: 'olive', on: card.spots['find 2']!, holds: { base: 'step-boots', grade: 2 } }, { id: 'behind-pumps', look: 'parcels', on: mark(-9, 0, -5.2, 180), holds: { pockets: 5 } },
      // in the porch; beside the shutter of the bridge to the west; in the last room, before the white door
      { id: 'porch', look: 'satchel', /* (4 m from the border: whoever comes home over the bridge still belongs to the other side for the first 3) */ on: { at: { x: -6.2, y: 337.8, z: -112.8 }, facing: -Math.PI / 2 }, holds: { pockets: 7 } }, { id: 'west-gate', look: 'bundle', on: mark(-12, 2.2, -6.0, 180), holds: { pockets: 6 } }, { id: 'white-door', look: 'keepsake-box', on: mark(13, 1.9, -2.4, 180), holds: { pockets: 9 } }],
  },
};
