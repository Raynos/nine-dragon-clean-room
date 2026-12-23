// The street the tests of the city's grounds are played on: gangs, a patrol, rares and contracts on the floors of mission 3's stair. No player comes here.
import type { Foe } from '../../src/foes/foe';
import { OWN } from '../../src/foes/kinds';
import { sergeant } from '../../src/kit/sergeant';
import { ROLES } from '../../src/one/m3/folk';
import { groundAt, STAIR } from '../../src/look/terrace/stair';
import type { Ground } from '../../src/zone/grounds';

const at = (x: number, z: number) => ({ x, y: groundAt(z) + 0.05, z }), { middle, foot } = STAIR, PI = Math.PI;
const own = (id: string, x: number, z: number, facing: number = PI) => ({ kind: 'cleaver_boy' as const, own: OWN[id], at: at(x, z), facing });
const of = (den: string) => (f: Foe): boolean => f.den === den, LANDING = 'stair-street.landing', PATROL = 'stair-street.patrol', DICE = 'stair-street.dice', ROOF = 'stair-street.roof';
/** the roof over the dice players (roofs.ts, w6), and a man on it */
const UP = 4.13, up = (id: string, x: number, z: number, facing: number = PI / 2) => ({ kind: 'cleaver_boy' as const, own: OWN[id], at: { x, y: UP + 0.05, z }, facing }), OVER = { min: { x: -11.2, y: UP - 0.6, z: 37.2 }, max: { x: -4.5, y: UP + 2.4, z: 45.8 } };
const BOARD = at(-3.5, 29.1);
export const GROUND: Ground = {
  id: 'stair-street', name: 'Stair street', levels: [1, 6],
  camps: [
    { id: LANDING, name: 'Toll gang', level: 3, respawn: 40, mark: at(0, 18.8), box: { min: { x: -4.4, y: middle.y - 1, z: 14.4 }, max: { x: 4.4, y: middle.y + 2, z: middle.to + 0.6 } },
      bands: [
        [own('cleaver', -1.2, 18), own('cleaver', 1.4, 18.4), own('docker', -2.5, 19.4), own('tollgun', 0.2, 19.7)],
        [own('cleaver', 1, 18), own('runner', -1.6, 18.3), own('cleaver', 2.4, 19.3), own('cleaver', -0.2, 19.6)],
        [{ kind: 'red_pole', variant: 'toll_collector', at: at(0.1, 18.8), facing: PI }, own('cleaver', -1.8, 18), own('cleaver', 1.8, 18.1), own('tollgun', -1.8, 19.6)],
      ] },
    { id: PATROL, name: 'Company patrol', level: 6, hard: true, respawn: 45, mark: at(0, 43.9), box: { min: { x: -4.4, y: foot.y - 1, z: 41.2 }, max: { x: 4.4, y: foot.y + 2, z: 45.8 } },
      bands: [
        [{ kind: 'cleaver_boy', own: Object.assign(sergeant(), { elite: true, name: 'Patrol sergeant' }), at: at(0.2, 44.8), facing: PI }, own('baton', -1.7, 43.2), own('baton', 1.9, 43.5)],
        [{ kind: 'visor_blade', variant: 'stair_marshal', at: at(-0.2, 44.8), facing: PI }, own('baton', -1.5, 43.2), own('baton', 1.6, 43.2)],
      ] },
    { id: DICE, name: 'Dice players', level: 2, respawn: 35, mark: at(0, 43.8), box: { min: { x: -4.4, y: foot.y - 1, z: 41.4 }, max: { x: 4.4, y: foot.y + 2, z: 45.6 } },
      bands: [
        [own('docker', -1.3, 44), own('cleaver', 0.4, 44.6), own('docker', 1.7, 43.4)],
        [own('tollgun', 0.2, 44.7), own('cleaver', -1.5, 43.6), own('runner', 1.6, 43.8)],
      ] },
    { id: ROOF, name: 'Roof crew', level: 6, respawn: 45, mark: { x: -7.6, y: UP + 0.05, z: 40.2 }, box: OVER, roof: OVER,
      bands: [
        [up('cleaver', -7.6, 40.2), up('runner', -9.6, 41.8), up('cleaver', -9.8, 44.4)],
        [up('docker', -8, 39.6), up('cleaver', -9.9, 42.6), up('tollgun', -9.6, 44.8)],
      ] },
  ],
  rares: [
    { id: 'night-porter', name: 'Night Porter', from: 0, to: 24, days: 7, at: ['steps', 'end'], level: 6, foe: { kind: 'cleaver_boy', variant: 'night_porter', facing: PI }, spots: { steps: at(-1.6, 18.8), end: at(1, 44.4) } },
    { id: 'red-thread', name: 'Red Thread', from: 19, to: 2, days: 6, at: ['wall', 'corner'], level: 6, foe: { kind: 'rope_dart', variant: 'red_thread', facing: PI }, spots: { wall: at(2.2, 18.8), corner: at(-2, 44.6) } },
  ],
  ways: [{ id: 'to-night-market', from: { x: 1.9, y: 0.05, z: 0.6 }, name: 'Night Market', to: 'city', spot: 'night-market/in' }],
  trouble: { spots: [12.1], ends: [5, 42], floor: groundAt, half: 4.4, man: ROLES.right, thief: ROLES.left },
  // (between the landing and the lower end nobody fights: the shops, the playbills, and up there the way to the market. The lower end is one ground: the
  // patrol and the dice players take turns there)
  board: BOARD, quiet: [BOARD, at(-5.3, 33.3), at(5.3, 31.2), at(1.9, 0.6), /* the third mission's door */ at(-1.4, 31.8)], smith: at(3.8, 31.2),
  missions: at(0, 0.6), spots: { /* (out on the landing: beside the door a stone guardian fills the lens) */ 'red-door': { at: at(0, 2.7), facing: 0 }, /** below the stair, on the quiet ground by the shops */ foot: { at: at(-1.4, 31.8), facing: PI }, /** the food stall's uphill end, between the fruit and the wall: whoever comes down along that wall stands there */ 'cook-end': { at: at(-4.1, 28.3), facing: 0 } },
  jobs: [
    { id: 'stair-street.toll', name: 'No more toll', text: 'Beat the gang on the landing', of: 4, counts: of(LANDING), at: at(0, 17) },
    { id: 'stair-street.sergeant', name: 'Break the patrol', text: 'Beat whoever leads the patrol', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: at(0, 43.9) },
    { id: 'stair-street.dice', name: 'Game over', text: 'Beat the dice players', of: 3, counts: of(DICE), at: at(0, 43.8) },
    { id: 'stair-street.up', name: 'Clear the roof', text: 'Hook up to the roof and beat the crew', of: 3, counts: of(ROOF), at: { x: -7.6, y: UP, z: 40.2 } },
    { id: 'stair-street.ten', name: 'Clear the stair', text: 'Beat anyone who fights here', of: 10, counts: (f) => f.den !== '', at: at(0, 24) },
    { id: 'stair-street.eight', name: 'Hold the landing', text: 'Beat two gangs on the landing', of: 8, counts: of(LANDING), at: at(0, 17) },
    { id: 'stair-street.foot', name: 'Out of our street', text: 'Beat the company\'s men', of: 6, counts: of(PATROL), at: at(0, 43.9) },
  ],
};
