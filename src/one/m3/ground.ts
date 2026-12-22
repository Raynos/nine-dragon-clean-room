// The stair street once the new door hangs: a gang on the landing that takes toll, a company patrol at the foot with its sergeant, and now and then the
// Night Porter. Up at the red door nobody bothers him.
import type { Free } from '../../../pages/one/types';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import type { Ground } from '../../zone/grounds';
import { door } from './beats';
import { Folk, street } from './folk';
import { groundAt, STAIR } from './stair';

const at = (x: number, z: number) => ({ x, y: groundAt(z) + 0.05, z }), { middle, foot } = STAIR;
const own = (id: string, x: number, z: number, facing = Math.PI) => ({ kind: 'cleaver_boy' as const, own: OWN[id], at: at(x, z), facing });
const of = (den: string) => (f: Foe): boolean => f.den === den, LANDING = 'stair-street.landing', PATROL = 'stair-street.patrol';
export const GROUND: Ground = {
  id: 'stair-street', name: 'Stair street', levels: [1, 4],
  camps: [
    { id: LANDING, name: 'Toll gang', level: 3, respawn: 90, mark: at(0, 17), box: { min: { x: -4.4, y: middle.y - 1, z: middle.z }, max: { x: 4.4, y: middle.y + 2, z: middle.to + 0.6 } },
      foes: [own('cleaver', -1.1, 15.4), own('cleaver', 1.3, 16.6), own('docker', -0.4, 18.4), own('tollgun', 1.9, 19.2)] },
    { id: PATROL, name: 'Company patrol', level: 4, elite: true, respawn: 120, mark: at(0, 38), box: { min: { x: -4.4, y: foot.y - 1, z: 34 }, max: { x: 4.4, y: foot.y + 2, z: 41.5 } },
      foes: [{ kind: 'cleaver_boy', own: Object.assign(sergeant(), { elite: true, name: 'Patrol sergeant' }), at: at(0.2, 39), facing: Math.PI }, own('baton', -1.7, 37), own('baton', 1.9, 37.4)] },
  ],
  rare: { id: 'night-porter', from: 0, to: 24, days: 7, at: ['steps', 'end'], level: 4, foe: { kind: 'cleaver_boy', variant: 'night_porter', facing: Math.PI }, spots: { steps: at(-1.6, 24.5), end: at(1, 43.4) } },
  missions: at(0, 0.6),
  jobs: [
    { id: 'stair-street.toll', name: 'No more toll', text: 'Beat the gang on the landing', of: 4, counts: of(LANDING), at: at(0, 17) },
    { id: 'stair-street.sergeant', name: 'Break the patrol', text: 'Beat the patrol sergeant', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: at(0, 37) },
    { id: 'stair-street.ten', name: 'Clear the stair', text: 'Beat anyone who fights here', of: 10, counts: (f) => f.den !== '', at: at(0, 24) },
  ],
};
/** the street as the mission left it, and the bodies for its camps */
export const free: Free = {
  place: 'stair', mark: { at: at(0, 1.9), facing: 0 }, ground: GROUND,
  async opens(game) {
    door(game, 'new'); game.show('cart', 'none'); game.show('wardrobe', [-3.1, middle.y, 13.9, STAIR.wardrobe.yaw].join()); Folk.of(game).only(); await street(game);
    await game.readies?.({ cleaver: 2, docker: 1, tollgun: 1, baton: 2, sergeant: 1 });
  },
};
