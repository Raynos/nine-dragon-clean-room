// What there is to fight on the west quay. Lady Sung's collectors stand among the stalls in the south, with spears and quick swords; hook men have come for the
// boats and stand between the roofed bridge and the crane.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Camp, Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { people } from './people';
import { GAME } from './trade';
import { STREET, by, over } from './where';

const DEBTS = 'riverside.collectors', HOOKS = 'riverside.hook-men', Y = STREET + 0.05;
type Mid = readonly [z: number, out: number];
/** the open ground between the southern stalls, and that between the bridge's steps and the crane */
const debts: Mid = [-85, 14.6], hooks: Mid = [-104.6, 17.4];
/** metres down the quay and towards the houses from a camp's middle; they look south, from where he comes by the stop */
const man = ([z, out]: Mid) => (id: string, along: number, back: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: by(z + along, out + back, Y), facing: over(z) - Math.PI / 2 }), d = man(debts), h = man(hooks);
const camp = (id: string, name: string, [z, out]: Mid, round: number, more: Pick<Camp, 'level' | 'respawn' | 'bands'>): Camp => { const m = by(z, out, Y); return { id, name, mark: m, box: { min: { x: m.x - round, y: Y - 1.5, z: m.z - round }, max: { x: m.x + round, y: Y + 2.5, z: m.z + round } }, ...more }; };
const from = (den: string) => (f: Foe): boolean => f.den === den, at = ([z, out]: Mid) => by(z, out, Y);

export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], finds, people, keepers: ['tea'], /* (no `quiet` of its own: stops and counters have theirs by themselves, smaller where a gang is near. Four full circles here kept both gangs asleep) */ tables: [GAME],
  camps: [
    camp(DEBTS, 'Collectors', debts, 5, { level: 8, respawn: 75, bands: [[d('spear', -1.4, -0.4), d('dashsword', 0.9, 1.2), d('dashsword', 1.2, -1.4)], [d('spear', -0.6, 1.3), d('spear', 0.4, -1.8), d('dashsword', 1.8, 0.2)]] }),
    camp(HOOKS, 'Hook men', hooks, 4.6, { level: 9, respawn: 75, bands: [[h('hookman', -0.8, 0.4), h('docker', 1, -1.3), h('docker', 1.3, 1.3)], [h('hookman', -0.6, -1), h('hookman', 0.9, 1.2), h('docker', 1.7, -0.4)]] }),
  ],
  jobs: [
    { id: 'riverside.debts', name: 'Nobody owes tonight', text: 'Beat the collectors on the quay', of: 3, counts: from(DEBTS), at: at(debts) },
    { id: 'riverside.boats', name: 'The boats stay', text: 'Beat the men with hooks', of: 3, counts: from(HOOKS), at: at(hooks) },
    { id: 'riverside.both', name: 'A quiet quay', text: 'Beat anyone who bothers them', of: 7, counts: (f) => f.den === DEBTS || f.den === HOOKS, at: at(debts) },
  ],
};
