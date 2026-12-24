// What there is to do on the dam: a gang that takes a spoonful out of every bowl that is carried over it, a key for the valve keeper, a window to be found; two views, three finds, warm soup.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { put, Y } from '../north-road/road';
import { card } from './card';
import { people } from './people';
import { CAMP, M } from './where';

const TOLL = 'north-dam.toll', by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (along: number, across: number) => { const [x, z] = put(M, along, across); return { x, y: Y + .05, z }; };
/** they look back along the road, to where the bowls come from; so far from the middle of their ground */
const man = (id: string, along: number, across: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(CAMP + along, across), facing: put(M, CAMP + along, across, 90)[2] * Math.PI / 180 });
const ends = [[-9, -4.6], [-9, 4.6], [9, -4.6], [9, 4.6]].map(([a, c]) => at(CAMP + a!, c!));
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], rares: [], spots: card.spots, people, keepers: ['noodles'], quiet: [card.spots.noodles!.at, card.spots.stop!.at],
  finds: {
    views: [{ id: 'city', name: 'The whole city from the dam', on: card.spots.city!, from: card.spots.city!.facing - 1.1, to: card.spots.city!.facing + 1.1, shows: 120, down: .12 }, { id: 'sea', name: 'Nothing at all', on: card.spots.sea!, from: card.spots.sea!.facing - 1.1, to: card.spots.sea!.facing + 1.1, shows: 120, down: .06 }],
    hidden: [{ id: 'west-end', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 5 } }, { id: 'behind-the-house', look: 'red-chest', on: card.spots['find 2']!, holds: { pockets: 10 } }, { id: 'east-end', look: 'bundle', on: card.spots['find 3']!, holds: { pockets: 5 } }],
  },
  camps: [{ id: TOLL, name: 'Spoon toll', level: 3, respawn: 60, mark: at(CAMP, 0), box: { min: { x: Math.min(...ends.map((p) => p.x)), y: Y - 1.5, z: Math.min(...ends.map((p) => p.z)) }, max: { x: Math.max(...ends.map((p) => p.x)), y: Y + 2.5, z: Math.max(...ends.map((p) => p.z)) } }, bands: [
    [man('cleaver', -1.4, -1.2), man('docker', .6, 1.4), man('runner', 2, -.6)],
    [man('docker', -1, 1.2), man('cleaver', 1, -1.6), man('runner', 2.4, 1), man('cleaver', -2.4, -.4)],
  ] }],
  jobs: [
    { id: 'north-dam.toll', name: 'A spoon from every bowl', text: 'Beat the men who eat other people’s soup', of: 3, counts: (f) => f.den === TOLL, at: at(CAMP, 0) },
    workOf('north-dam.key', 'The keeper’s key', 'Bring the valve keeper his key', { kind: 'bring', take: { at: by('last'), word: 'Take the key' }, give: { at: by('keeper'), word: 'Give him the key' }, to: 'He stands before his locked house' }),
    workOf('north-dam.window', 'Which one is mine', 'Ask who can see a red curtain', { kind: 'find', at: ['looks-2', 'looks-3', 'bench-1'].map(by), word: 'Ask about the curtain', no: 'I am still looking for my own.' }),
  ],
};
