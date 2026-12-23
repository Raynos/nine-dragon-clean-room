// The first garden as a place of fights: her students practise on the great lawn, and at the foot of the garden stair company guards check names against a list.
// The way from the round gate to the tea house stays quiet. Mok's fight and mission 17 are not here.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Camp, Ground } from '../../zone/grounds';
import { finds } from './finds';
import { people } from './people';
import { AT, SPOUT } from './spout';
import { Y } from './where';

const YARD = 'cloud-gardens.yard', LIST = 'cloud-gardens.list', RAD = Math.PI / 180;
type Mid = { x: number; z: number };
const yard: Mid = { x: 217.6, z: -134.6 }, list: Mid = { x: 230.2, z: -138.4 };
const at = (m: Mid, x: number, z: number) => ({ x: m.x + x, y: Y + .05, z: m.z + z }), man = (m: Mid, id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(m, x, z), facing: turn * RAD });
const camp = (id: string, name: string, m: Mid, hx: number, hz: number, more: Pick<Camp, 'level' | 'respawn' | 'bands'>): Camp => ({ id, name, mark: at(m, 0, 0), box: { min: { x: m.x - hx, y: Y - 1, z: m.z - hz }, max: { x: m.x + hx, y: Y + 2.5, z: m.z + hz } }, ...more });
const from = (den: string) => (f: Foe): boolean => f.den === den;
export const zone: Ground = {
  id: 'cloud-gardens', name: 'Cloud Gardens', levels: [16, 18], people, rares: [], finds, levers: [{ id: 'spout', at: AT, on: 'Stop the water', off: 'Let the water run', show: SPOUT }], quiet: [{ x: 225.4, y: Y, z: -125.5 }],
  camps: [
    // in pairs, face to face, one arm tied; the one who watches stands by himself
    camp(YARD, 'Practice yard', yard, 5.6, 5, { level: 17, respawn: 120, bands: [
      [man(yard, 'student', -2.4, -1.4, 90), man(yard, 'student', -.6, -1.4, -90), man(yard, 'senior', 2.2, 1.6, -120)],
      [man(yard, 'student', -1.8, 1.2, 90), man(yard, 'student', 0, 1.2, -90), man(yard, 'senior', 1.8, -2, -60)],
    ] }),
    camp(LIST, 'Company gate', list, 2.7, 3.2, { level: 18, respawn: 120, bands: [
      [man(list, 'shield', -1.2, .4, -60), man(list, 'shield', .7, 1.2, -45), man(list, 'baton', 1.6, -1.6, -80)],
      [man(list, 'shield', -1, -1, -80), man(list, 'baton', 1, .8, -45), man(list, 'dashsword', 1.7, -1.7, -80)],
    ] }),
  ],
  jobs: [
    { id: 'cloud-gardens.one-arm', name: 'One arm behind the back', text: 'Beat the students on the lawn', of: 3, counts: from(YARD), at: at(yard, 0, 0) },
    { id: 'cloud-gardens.the-list', name: 'Off the list', text: 'Beat the guards at the garden stair', of: 3, counts: from(LIST), at: at(list, 0, 0) },
  ],
  spots: { tea: { at: { x: 225.5, y: Y + .05, z: -127.12 }, facing: 90 * RAD }, 'tea-keeper': { at: { x: 226.42, y: Y + .05, z: -127.12 }, facing: -90 * RAD } }, keepers: ['tea'],
};
