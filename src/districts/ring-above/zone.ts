// What there is to do over the white door and on the crown: two gangs, a board, linen and herbs to carry, noodles and a trader's stall, a climb over the houses on stilts, and the whole city to look at.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { RAD, mark, roof, turnOf } from './where';

const SHEETS = 'ring-above.sheets', BOILERS = 'ring-above.boilers', out = (bay: number): number => (turnOf(bay) + 180) * RAD, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
/** a camp's ground: the steps to the next bay on both sides are in it */
const around = (bay: number) => { const m = roof(bay, -.8, -9.6, 180).at, box = (r: number, down: number, up: number) => ({ min: { x: m.x - r, y: m.y - down, z: m.z - r }, max: { x: m.x + r, y: m.y + up, z: m.z + r } }); return { m, box: box(5.5, 1.6, 2.8), roof: box(10, 3, 3.4) }; };
const man = (bay: number) => (id: string, x: number, z: number, turn = -60): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], ...roof(bay, x, z, turn) }), A = around(37), B = around(44), sheet = man(37), fire = man(44), BOSS = { ...OWN.torch!, elite: true, name: 'Boiler hand', hp: OWN.torch!.hp * 3, dmg: 1.25 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [13, 15], spots: card.spots, people, keepers: ['noodles', 'trader'], rares: [], board: card.spots.board!.at, quiet: [card.spots.clinic!.at],
  camps: [
    { id: SHEETS, name: 'Sheet sellers', level: 14, respawn: 75, mark: A.m, roof: A.roof, box: A.box, bands: [[sheet('docker', -1.7, -9.2), sheet('hookman', .6, -10.2), sheet('runner', -.6, -11)], [sheet('hookman', -1.6, -10.4), sheet('docker', .4, -9.3), sheet('docker', -.7, -11.2)]] },
    { id: BOILERS, name: 'The crew at the boilers', level: 15, respawn: 90, mark: B.m, roof: B.roof, box: B.box, bands: [[fire('torch', -1.8, -9.6), fire('docker', .4, -9.4), fire('docker', -.8, -11)], [{ ...fire('torch', -1, -10), own: BOSS }, fire('hookman', .7, -9.2), fire('docker', -2.2, -11)]] },
  ],
  jobs: each<Job>(card.id, 'contract', {
    [SHEETS]: (id) => ({ id, name: 'Still warm from the line', text: 'Beat the men who sell the ward\'s sheets', of: 3, counts: (f) => f.den === SHEETS, at: A.m }),
    [BOILERS]: (id) => ({ id, name: 'Hot water for nobody', text: 'Beat the crew at the boilers', of: 3, counts: (f) => f.den === BOILERS, at: B.m }),
    'ring-above.linen': (id) => workOf(id, 'Dry by noon', 'Bring dry towels down to the bath house', { kind: 'bring', take: { at: by('folds'), word: 'Take the towels' }, give: { at: by('towels'), word: 'Hand them over' }, to: 'Down the crown, to the two pools' }),
    'ring-above.roots': (id) => workOf(id, 'Something for the cough', 'Fetch what the roof doctor wrote down', { kind: 'bring', take: { at: by('roots'), word: 'Take the roots' }, give: { at: by('doctor'), word: 'Give them to the doctor' }, to: 'To the clinic in the open air' }),
  }),
  finds: {
    views: [{ id: 'city', name: 'All of it at once', on: card.spots.city!, from: out(36) - .9, to: out(36) + .9, shows: 160, down: .25 }, { id: 'top', name: 'The end of the ring', on: card.spots.top!, from: out(47) - .9, to: out(47) + .9, shows: 160, down: .25 }, { id: 'houses', name: 'Over the seven houses', on: card.spots['house-roof']!, from: out(32) - .8, to: out(32) + .8, shows: 160, down: .3 }],
    hidden: [
      { id: 'on-the-house', look: 'keepsake-box', on: mark(31, 1.6, -7.4, 0, 11.65), holds: { base: 'step-boots', grade: 2 } }, { id: 'behind-the-boiler', look: 'kitbag', paint: 'olive', on: roof(45, .9, -6.4, 0), holds: { pockets: 14 } }, { id: 'under-the-linen', look: 'bundle', on: roof(39, -2.2, -6.6, 0), holds: { pockets: 12 } },
      { id: 'by-the-pool', look: 'satchel', on: mark(16, 2.35, -1.5, -90), holds: { pockets: 12 } }, { id: 'last-bay', look: 'suitcase', on: roof(47, 1.6, -6.6, 0), holds: { pockets: 16 } },
    ],
  },
};
