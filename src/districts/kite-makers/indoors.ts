// The rooms of the kite makers' street one can go into (src/zone/rooms/kinds.ts): in the middle of the house across the yard, between the pillars of its roof, and in the last one before the flying ground. They keep out of
// the string men's ground (zone.ts).
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { doorIn, frontOf } from '../door-in';
import { QUARTER, Y } from './plan';

/** the house door that its front already has */
const inHouse = (id: string): Pick<Line, 'door' | 'aside'> => { const f = frontOf(QUARTER.plan.fronts, id); return doorIn(f, Y, f.doors[0]!.at); };
const PASTE = [.5, .42, .26] as const, INK = [.05, .07, .2] as const, NOON = [1, .8, .52] as const, LAMP = [1, .6, .26] as const;

export const indoors = roomsOf([
  { kind: 'teahouse', id: 'while-it-dries', game: 'pours', name: 'While it dries', only: 'A pot of tea lasts here exactly as long as glue takes to dry, and she sells it by the frame.', ...doorIn(frontOf(QUARTER.plan.fronts, 'east 1'), Y), who: 'Grandma Koon', voice: 'granny', says: ['“Small kite, one cup. Dragon, two pots. Do not touch it.”', '“It is dry when I say so. I said so once too early, in the year of the rat.”'], cloth: PASTE, light: NOON, taste: 'neat', finish: 1, mirror: true, find: 'A kite no longer than a finger, folded round some coins.' },
  { kind: 'tailor', id: 'cut-loose', name: 'Cut loose', only: 'She sews up kites that were cut out of the sky, and their owners never know them again.', ...inHouse('last west'), who: 'Auntie Lung', voice: 'bun', says: ['“A carp in front, a swallow behind. It flies. Do not ask it where it is from.”', '“Whoever lets go gets it back smaller. That is the price.”'], cloth: INK, light: LAMP, taste: 'old', finish: 0, find: 'Sewn into a carp’s mouth: a boy’s whole savings.' },
]);
