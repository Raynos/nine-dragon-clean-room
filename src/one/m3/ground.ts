// The stair street once the new door hangs: a gang on the landing that takes toll, a company patrol at the foot with its sergeant, and now and then the
// Night Porter. Up at the red door nobody bothers him.
import type { Free } from '../../../pages/one/types';
import type { Foe } from '../../foes/foe';
import { OPEN } from '../../districts/red-door/open';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import { hatDoor } from '../../rooms/hat';
import type { Finds } from '../../zone/finds';
import type { Ground } from '../../zone/grounds';
import { door, wardrobe } from './beats';
import { Folk, ROLES, street } from './folk';
import { TO_HIS_ROOM } from './his-room';
import { PEOPLE, PEOPLE_BELOW } from './people';
import { RACE } from './roof-race';
import { TOPS } from './roofs';
import { groundAt, STAIR } from './stair';

const at = (x: number, z: number) => ({ x, y: groundAt(z) + 0.05, z }), { middle, foot } = STAIR, PI = Math.PI;
const own = (id: string, x: number, z: number, facing: number = PI) => ({ kind: 'cleaver_boy' as const, own: OWN[id], at: at(x, z), facing });
const of = (den: string) => (f: Foe): boolean => f.den === den, LANDING = 'stair-street.landing', PATROL = 'stair-street.patrol', DICE = 'stair-street.dice', ROOF = 'stair-street.roof';
/** the roof over the dice players (roofs.ts, w6), and a man on it */
const UP = TOPS.w6, up = (id: string, x: number, z: number, facing: number = PI / 2) => ({ kind: 'cleaver_boy' as const, own: OWN[id], at: { x, y: UP + 0.05, z }, facing }), OVER = { min: { x: -11.2, y: UP - 0.6, z: 37.2 }, max: { x: -4.5, y: UP + 2.4, z: 45.8 } };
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
  // (between the red door and the guardian east of it: the west of the shelf and the rest of the east belong to the side stories)
  ways: [{ id: 'to-night-market', from: { x: 1.9, y: 0.05, z: 0.6 }, name: 'Night Market', to: 'night-market', spot: 'west' },
    ...(OPEN ? [{ id: 'to-terrace', from: { x: 3.7, y: 0.05, z: 1.8 }, name: 'the terrace', to: 'city', spot: 'red-door/stair' }] : [])],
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
/** what lies on the roofs and in the corners, by the marks of roofs.ts */
const FINDS: Finds = {
  views: [
    { id: 'laundry', name: 'Laundry roof', from: -1.9, to: -3.05, shows: 27 },
    { id: 'theatre', name: 'Theatre roof', from: -0.75, to: 0.7, shows: 27, down: 0.18 },
    { id: 'tower', name: 'Water tower', from: -1.1, to: 1.1, shows: 80, down: 0.3 },
  ],
  hidden: [
    { id: 'cartons', look: 'satchel', holds: { pockets: 4 } }, { id: 'laundry', look: 'bundle', paint: 'red', holds: { pockets: 6 } }, { id: 'balcony', look: 'suitcase', paint: 'brown', holds: { base: 'step-boots', grade: 1 } },
    { id: 'canopy', look: 'cane-case', holds: { pockets: 6 } }, { id: 'raft', look: 'iron-chest', holds: { base: 'reed-hat', grade: 1 } }, { id: 'end', look: 'red-chest', holds: { base: 'post-coat', grade: 1 } },
    { id: 'pigeons', look: 'parcels', holds: { pockets: 7 } }, { id: 'shed', look: 'kitbag', paint: 'olive', holds: { pockets: 7 } }, { id: 'ledge', look: 'valise', paint: 'green', holds: { base: 'plate-coat', grade: 2 } },
    { id: 'wing', look: 'pipa-case', holds: { base: 'opera-hat', grade: 2 } }, { id: 'mast', look: 'iron-chest', holds: { base: 'roof-boots', grade: 2 } }, { id: 'arm', look: 'shoulder-bag', paint: 'oxblood', holds: { pockets: 12 } },
    { id: 'crown', look: 'iron-chest', holds: { base: 'rail-jian', grade: 3 } },
  ],
};
/** the street as the mission left it, and the bodies for its camps */
export const free: Free = {
  place: 'roofs', mark: { at: at(0, 2.7), facing: 0 }, ground: { ...GROUND, finds: FINDS, people: PEOPLE, races: [RACE] }, spot: (name) => GROUND.spots![name] ?? null,
  async opens(game) {
    door(game, 'new'); game.show('cart', 'none'); wardrobe(game, -3.1, middle.y, 13.9, STAIR.wardrobe.yaw, true); Folk.of(game).only(); await street(game);
    await game.readies?.({ cleaver: 4, docker: 2, tollgun: 1, runner: 1, baton: 2, sergeant: 1 });
  },
};
/** The same street once mission 6 is done: the page takes this one instead of `free` then. He comes in on the landing, below the hill, and the red door's spot and the next mission's
 *  mark are at its foot, since the door is gone. The toll gang stood there: it is gone too, with its two contracts, for people dig there now */
const LOWER = (r: Ground['rares'][number]): Ground['rares'][number] => { const spots = Object.fromEntries(Object.entries(r.spots).filter(([, p]) => p.z > 40)); return { ...r, at: Object.keys(spots), spots }; };
const FOOT = { at: at(0, 15.2), facing: PI }, SPOTS: Ground['spots'] = { ...GROUND.spots, 'red-door': FOOT, /** before his own door: the one room between the shops */ 'his-door': { at: at(3.3, 34.6), facing: -PI / 2 } };
/** The way to the market is dug free (fallen.ts, DUG). The one to the terrace lies under the hill: until there is another door for it, it is left out */
const WAYS_BELOW: Ground['ways'] = [...GROUND.ways!.filter((w) => w.id !== 'to-terrace'), TO_HIS_ROOM];
export const fallen: Free = {
  place: 'roofs-fallen', mark: FOOT, ground: { ...GROUND, camps: GROUND.camps.filter((c) => c.id !== LANDING), /* (he comes in on the landing: none of them there) */ rares: GROUND.rares.map(LOWER), jobs: GROUND.jobs!.filter((j) => !['stair-street.toll', 'stair-street.eight'].includes(j.id)), missions: at(0, 15.2), spots: SPOTS, finds: FINDS, /* (no roof race: it starts, turns and ends on the theatre) */ people: PEOPLE_BELOW, ways: WAYS_BELOW }, spot: (name) => SPOTS![name] ?? null,
  async opens(game) { game.show('cart', 'none'); game.show('wardrobe', '0,-4000,0,0'); Folk.of(game).only(); await street(game); game.scene.add(await hatDoor([4.4, foot.y, 34.6], -90)); await game.readies?.({ cleaver: 4, docker: 2, tollgun: 1, runner: 1, baton: 2, sergeant: 1 }); },
};
