// The gardens as a place of fights: her students practise on the great lawn, at the foot of the garden stair company guards check names against a list, and on the last
// lawn the head gardener walks his round.
// The way from the round gate to the tea house stays quiet. Mok's fight and mission 17 are not here.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { workOf, type Camp, type Ground } from '../../zone/grounds';
import { finds } from './finds';
import { MIDDLE, inCity } from './last';
import { people } from './people';
import { AT, SPOUT } from './spout';
import { BEFORE, BEHIND } from './whet';
import { Y } from './where';

const YARD = 'cloud-gardens.yard', LIST = 'cloud-gardens.list', ROUND = 'cloud-gardens.round', RAD = Math.PI / 180;
type Mid = { x: number; z: number };
const yard: Mid = { x: 217.6, z: -134.6 }, list: Mid = { x: 230.2, z: -138.4 };
const at = (m: Mid, x: number, z: number) => ({ x: m.x + x, y: Y + .05, z: m.z + z }), man = (m: Mid, id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(m, x, z), facing: turn * RAD });
const camp = (id: string, name: string, m: Mid, hx: number, hz: number, more: Pick<Camp, 'level' | 'respawn' | 'bands'>): Camp => ({ id, name, mark: at(m, 0, 0), box: { min: { x: m.x - hx, y: Y - 1, z: m.z - hz }, max: { x: m.x + hx, y: Y + 2.5, z: m.z + hz } }, ...more });
/** a spear man's rules, and shears as long as a spear: nobody walks on his lawn */
const GARDENER = { ...OWN.spear!, look: 'gardener', elite: true, name: 'Head gardener', hp: OWN.spear!.hp * 4, dmg: 1.6 };
/** the last lawn, with its water: the head gardener's ground. He walks along the white wall, from the footbridge's end to past the pool, 19 m */
const LAWN = { min: { x: 222, y: MIDDLE.y - 1, z: -63.5 }, max: { x: 248.4, y: MIDDLE.y + 2.5, z: -27 } }, there = (x: number, z: number) => { const [a, b] = inCity(x, z); return { x: a, y: MIDDLE.y + .05, z: b }; };
const BEAT = { from: 11, to: -8, z: 2.5 } as const, starts = there(BEAT.from, BEAT.z), ends = there(BEAT.to, BEAT.z), ahead = Math.atan2(ends.x - starts.x, ends.z - starts.z);
const from = (den: string) => (f: Foe): boolean => f.den === den;
export const zone: Ground = {
  id: 'cloud-gardens', name: 'Cloud Gardens', levels: [16, 18], people, rares: [], finds, levers: [{ id: 'spout', at: AT, on: 'Stop the water', off: 'Let the water run', show: SPOUT }], quiet: [{ x: 225.4, y: Y, z: -125.5 }],
  camps: [
    // in pairs, face to face, one arm tied; the one who watches stands by himself
    camp(YARD, 'Practice yard', yard, 5.6, 5, { level: 17, respawn: 120, bands: [
      [man(yard, 'student', -2.4, -1.4, 90), man(yard, 'student', -.6, -1.4, -90), man(yard, 'senior', 1.4, .8, -120)],
      [man(yard, 'student', -1.8, 1.2, 90), man(yard, 'student', 0, 1.2, -90), man(yard, 'senior', 1.8, -2, -60)],
    ] }),
    camp(LIST, 'Company gate', list, 2.7, 3.2, { level: 18, respawn: 120, bands: [
      [man(list, 'shield', -1.2, .4, -60), man(list, 'shield', .7, 1.2, -45), man(list, 'baton', 1.6, -1.6, -80)],
      [man(list, 'shield', -1, -1, -80), man(list, 'baton', 1, .8, -45), man(list, 'dashsword', 1.7, -1.7, -80)],
    ] }),
    // the garden's best man, one of the company's guards beside him and a rifle behind. There is room to get round his shield: the lawn is 12 m deep
    { id: ROUND, name: 'Lawn patrol', level: 18, hard: true, respawn: 120, mark: starts, walks: { by: { x: ends.x - starts.x, y: 0, z: ends.z - starts.z }, pace: 1.15, notices: 6 }, box: LAWN, /* (the city's felt floors end before it) */ roof: LAWN,
      bands: [[{ kind: 'cleaver_boy', own: GARDENER, at: starts, facing: ahead }, { kind: 'cleaver_boy', own: OWN.baton, at: there(BEAT.from + 1.5, BEAT.z + .9), facing: ahead }, { kind: 'cleaver_boy', own: OWN.rifle, at: there(BEAT.from + 3, BEAT.z + .4), facing: ahead }]] },
  ],
  jobs: [
    { id: 'cloud-gardens.one-arm', name: 'One arm behind the back', text: 'Beat the students on the lawn', of: 3, counts: from(YARD), at: at(yard, 0, 0) },
    // (nobody calls out here, so he has to go and ask: those who are there at every hour, people.ts)
    workOf('cloud-gardens.shears', 'Shears in the water', 'Ask whose shears lie in the channel', { kind: 'find', at: ['cuts-hedge', 'listens', 'guest-2', 'looks-out'].map((id) => people.stands.find((p) => p.id === id)!.at), word: 'Show the shears', no: 'Mine are dry.' }),
    { id: 'cloud-gardens.the-list', name: 'Off the list', text: 'Beat the guards at the garden stair', of: 3, counts: from(LIST), at: at(list, 0, 0) },
    { id: 'cloud-gardens.the-marshal', name: 'Keep off the grass', text: 'Beat the head gardener on the last lawn', of: 1, counts: (f) => f.den === ROUND && f.rank === 'elite', at: starts },
  ],
  spots: { tea: { at: { x: 225.5, y: Y + .05, z: -127.12 }, facing: 90 * RAD }, 'tea-keeper': { at: { x: 226.42, y: Y + .05, z: -127.12 }, facing: -90 * RAD },
    /* (who grinds the shears stands in people.ts) */ bench: { at: { x: BEFORE.x, y: Y + .05, z: BEFORE.z }, facing: 0 }, 'bench-keeper': { at: { x: BEHIND.x, y: Y + .05, z: BEHIND.z }, facing: Math.PI } }, keepers: ['tea'],
};
