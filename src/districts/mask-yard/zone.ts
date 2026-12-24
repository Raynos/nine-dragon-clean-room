// What there is to do in the mask yard: those who took the stage and want to be paid for leaving it, a mask that has to be worn tonight, a face nobody can name, a race round the benches; two views, three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { on, STAGE, Y } from './where';

const TOOK = 'mask-yard.stage', S = card.spots, M = S.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (x: number, z: number) => ({ x, y: Y + .05, z });
/** on the boards: `a` along the stage, `b` to its front */
const man = (id: string, a: number, b: number): DenFoe => { const [x, z] = on(a, b); return { kind: 'cleaver_boy', own: OWN[id], at: { x, y: M.y, z }, facing: S.camp!.facing }; };
const HEAD = { ...OWN.docker!, elite: true, name: 'Curtain Kit', hp: OWN.docker!.hp * 2.5, dmg: 1.1 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [2, 5], rares: [], spots: S, people, keepers: ['tea'], quiet: [S.tea!.at], board: at(136.4, -1.9),
  finds: {
    views: [{ id: 'gorge', name: 'The gorge from the mask yard', on: S.gorge!, from: -1.4, to: .4, shows: 120, down: .1 }, { id: 'towers', name: 'Red Door from its yard', on: S.towers!, from: -1.2, to: .5, shows: 90, down: .1 }],
    hidden: [{ id: 'costumes', look: 'satchel', on: S['find 1']!, holds: { pockets: 7 } }, { id: 'wings', look: 'suitcase', on: S['find 2']!, holds: { pockets: 10 } }, { id: 'bridge', look: 'bundle', on: S['find 3']!, holds: { pockets: 7 } }],
  },
  camps: [{ id: TOOK, name: 'Stage takers', level: 4, respawn: 70, mark: M, /* (down to the ground before the steps: whoever comes up to them wakes them) */ box: { min: { x: 121.6, y: Y - .6, z: 3.4 }, max: { x: 129.6, y: Y + STAGE.high + 3, z: 12.8 } }, bands: [
    [man('cleaver', -2, .4), man('runner', 2, .2)], [man('runner', -1.6, 1), man('cleaver', 0, -.6), man('docker', 2.2, .8)], [{ ...man('docker', 0, .3), own: HEAD }, man('cleaver', -2.4, .6), man('runner', 2.4, .6)],
  ] }],
  jobs: [
    { id: 'mask-yard.stage', name: 'Not in the play', text: 'Beat the men who took the stage', of: 3, counts: (f) => f.den === TOOK, at: M },
    workOf('mask-yard.mask', 'The second face', 'Bring Wen the mask he wears tonight', { kind: 'bring', take: { at: by('paints'), word: 'Take the mask' }, give: { at: by('waits-mask'), word: 'Give him the mask' }, to: 'The paint is still wet' }),
    workOf('mask-yard.face', 'Whose face is it', 'Ask who the blue mask is', { kind: 'find', at: ['knows-1', 'knows-2', 'knows-3'].map(by), word: 'Ask about the blue mask', no: 'I only come for the red one.' }),
    workOf('mask-yard.run', 'Before the curtain', 'Run to the ledge and back', { kind: 'run', word: 'Start running', secs: 30, through: [at(133, 10.6), at(134.2, 4.6), at(135, -2), at(135.7, -8.6), at(135, -2), at(134, 5), at(132.8, 13), at(132.8, 18.4)] }),
  ],
};
