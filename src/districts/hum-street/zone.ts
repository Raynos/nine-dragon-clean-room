// What there is to fight in Hum Street: gate contractors in grey coats, who come with a number and a net and want the benches shut, and now and then the
// Bell Runner. The gallery is 3.7 m wide, so there are three of them and no more. On the landing and on the grating over the gap nobody stands. On the Gauge's
// bridge their crew is putting up a gate, dockers carry its leaves; and beyond it two walk up and down, a shield before a rifle, where nothing gives cover.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import type { Ground } from '../../zone/grounds';
import { BACK, GATE, over } from './bridge-where';
import { card } from './card';
import { finds } from './finds';
import { EDGE, FLOOR, spot } from './where';

const CAMP = 'hum-street.contractors', /* (12 m and more from the small gate in the rail, where one comes up the Hum stair) */ GANG = { from: 29.2, to: 38, middle: 31.7 } as const;
const at = (s: number, out: number): { x: number; y: number; z: number } => { const [x, y, z] = spot(s, out, 0.05); return { x, y, z }; };
/** he comes from the bridge, so that is where they look */
const man = (id: string, s: number, out: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(s, out), facing: Math.PI });
const a = at(GANG.from, EDGE), b = at(GANG.to, 0), from = (f: Foe): boolean => f.den === CAMP;
const CREW = 'hum-street.gate-crew', PATROL = 'hum-street.patrol', on = (t: number, o: number): { x: number; y: number; z: number } => { const [x, y, z] = over(t, o, .08); return { x, y, z }; };
/** on the bridge they look at the landing */
const hand = (id: string, t: number, o: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: on(t, o), facing: BACK });
/** who puts up the gate: in work coats, with their number on the back (src/foes/looks) */
const fits = (id: string, t: number, o: number): DenFoe => ({ ...hand(id, t, o), own: { ...OWN[id]!, look: 'gate-hands', /* (whoever comes too early meets a plain one of their people: a guard, and none of the Golden Carp) */ family: OWN.baton!.family } });
/** so much of the bridge, as a box (it lies aslant); the city's own ways don't reach it, so they get their floor from it */
const part = (t0: number, t1: number, more = 0): { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } } => { const c = [on(t0, -2.4), on(t0, 2.4), on(t1, -2.4), on(t1, 2.4)], x = c.map((p) => p.x), z = c.map((p) => p.z); return { min: { x: Math.min(...x) - more, y: FLOOR - 1.5, z: Math.min(...z) - more }, max: { x: Math.max(...x) + more, y: FLOOR + 2.8, z: Math.max(...z) + more } }; };
const BEAT = { from: 24, to: 13.5 }, step = { x: on(BEAT.to, 0).x - on(BEAT.from, 0).x, y: 0, z: on(BEAT.to, 0).z - on(BEAT.from, 0).z };

export const zone: Ground = {
  id: 'hum-street', name: 'Hum Street', levels: [4, 6], spots: card.spots, finds, keepers: ['tea'],
  // (a camp's level is the highest it gets: it grows with him up to that, and is never above him)
  camps: [{ id: CAMP, name: 'Gate contractors', level: 6, respawn: 60, mark: at(GANG.middle, 1.8), box: { min: { x: Math.min(a.x, b.x), y: FLOOR - 1.5, z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), y: FLOOR + 2.5, z: Math.max(a.z, b.z) } }, bands: [
    [man('shield', 31, 1.8), man('baton', 32.1, 0.9), man('baton', 32.15, 2.5)],
    [man('baton', 30.9, 1.1), man('baton', 31.5, 2.4), man('rifle', 32.3, 1.5)],
    // (he fills the gallery, so there are two)
    [{ ...man('baton', 31.2, 1.8), own: Object.assign(sergeant(), { elite: true, /* (2.6 is mission 1's: here he comes with guards) */ hp: 1.4, dmg: 0.7, name: 'Contractors\' sergeant' }) }, man('baton', 32.3, 1.1)],
  ] }, { id: CREW, name: 'Gate crew', level: 5, respawn: 75, mark: on(GATE + 1.2, .4), box: part(GATE - 7, GATE + 8), roof: part(-19, 26.5), bands: [
    [fits('docker', GATE + 1, .9), fits('baton', GATE - 2.9, .5), fits('docker', GATE + 2.4, -.2)],
    [fits('docker', GATE + 2, .2), hand('shield', GATE - .8, 1.1), fits('baton', GATE + 3.8, .9)],
  ] }, { id: PATROL, name: 'Number patrol', level: 6, hard: true, respawn: 90, mark: on(BEAT.from, 0), walks: { by: step, pace: 1.15, notices: 7 }, box: part(BEAT.to - 3, BEAT.from + 2.5), roof: part(-19, 26.5), bands: [
    [hand('shield', BEAT.from - .6, -.3), hand('rifle', BEAT.from + 1.5, .4)],
    [hand('shield', BEAT.from - .6, -.8), hand('shield', BEAT.from - .6, .8)],
  ] }],
  // (on the bridge, between the trolley and the gate: before the noodles, where he stood first, nobody could eat from five in the afternoon on)
  rares: [{ id: 'bell-runner', name: 'Bell Runner', from: 17, to: 3, days: 6, at: ['bridge'], level: 6, roof: part(-19, 26.5), foe: { kind: 'painted_knife', variant: 'bell_runner', facing: BACK }, spots: { bridge: on(-9.4, .4) } }],
  jobs: [
    { id: 'hum-street.open-benches', name: 'The benches stay open', text: 'Beat the gate contractors', of: 3, counts: from, at: at(GANG.middle, 1.8) },
    { id: 'hum-street.no-numbers', name: 'Nobody gets a number', text: 'Beat them and those who come after', of: 6, counts: from, at: at(GANG.middle, 1.8) },
    { id: 'hum-street.no-gate', name: 'No gate on the bridge', text: 'Beat the crew at the half-built gate', of: 3, counts: (f) => f.den === CREW, at: on(GATE - 2, 0) },
  ],
};
