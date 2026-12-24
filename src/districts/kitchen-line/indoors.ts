// The rooms of Kitchen Line one can go into (src/zone/rooms/kinds.ts): three in the cooks' own houses behind their yard, two in the houses at the long tables. Each door takes the place of a
// window or of a shutter, and all keep out of the gangs' ground (zone.ts) and away from what lies hidden (finds.ts).
import type { Front } from '../../look/street/plan';
import { turnOf } from '../../look/street/plan';
import { roomsOf, type Line } from '../../zone/rooms/kinds';
import { FRONTS } from '../kitchen-line-arm/plan';
import { FOOT } from './card';
import { PLAN } from './plan';

/** a door in a front, so many metres from its left end */
const inFront = (f: Front, along: number): Line['door'] => { const turn = (turnOf(f) * Math.PI) / 180; return { at: [f.left[0] + Math.cos(turn) * along + Math.sin(turn) * 0.02, FOOT - 0.02, f.left[1] - Math.sin(turn) * along + Math.cos(turn) * 0.02], out: turn }; };
const cooks = (n: number, along: number): Line['door'] => inFront(PLAN.fronts.find((f) => f.id === `cooks ${n}`)!, along), tables = (n: number, along: number): Line['door'] => inFront(FRONTS[n]!, along);
const STOVE = [1, 0.6, 0.27] as const, TILE = [0.04, 0.22, 0.24] as const, CLOTH = [0.05, 0.1, 0.3] as const, RED = [0.4, 0.05, 0.03] as const, MUSTARD = [0.46, 0.25, 0.04] as const;

export const indoors = roomsOf([
  { shut: true, kind: 'teahouse', id: 'no-soup', name: 'No talk of soup', only: 'Only cooks drink here, when their shift is over, and nobody may speak of food.', door: cooks(1, 3.8), who: 'Old Ping', voice: 'granny', says: ['“They feed a thousand people a night. In here somebody else boils the water.”', '“You may sit. You may not say the word soup.”'], cloth: [0.02, 0.3, 0.14], taste: 'trade', finish: 0, game: 'tray', light: STOVE, find: 'Behind the steamers: a few coins, and a list of who still owes for supper.' },
  { shut: true, kind: 'clinic', id: 'burnt-hands', name: 'Burns and cuts', only: 'Every patient is a cook: burns are done in the morning, knife cuts at night.', door: cooks(2, 1.2), who: 'Doctor Heung', voice: 'bun', says: ['“Oil or steam? Oil hurts longer. Steam lies about it.”', '“Keep it dry for three days. They never do. They are cooks.”'], cloth: CLOTH, taste: 'trade', finish: 0, game: 'grinds', light: STOVE, find: 'A glove with three fingers sewn shut, and coins in the other two.' },
  { shut: true, kind: 'den', id: 'loser-washes', name: 'The loser washes up', only: 'They play for tomorrow\'s dirty bowls; money is for those who have none.', door: cooks(2, 5.7), who: 'Long Kwan', voice: 'tiles', says: ['“Forty bowls on the table. Dirty ones.”', '“The man at the sink had the better cricket. Yesterday.”'], cloth: MUSTARD, taste: 'neat', finish: 0, game: 'crickets', light: STOVE, find: 'A soap dish that is far too heavy. There are coins under the soap.' },
  { shut: true, kind: 'teahouse', id: 'second-pour', name: 'The second pour', only: 'The first water goes to the tables outside; she sells only the second.', door: tables(0, 3), who: 'Auntie Shuk', voice: 'bun', says: ['“The first pour is for the terrace. The second one has the taste.”', '“Blow on it. The gorge has time.”'], cloth: RED, light: STOVE, taste: 'company', finish: 0, game: 'pours', mirror: true, find: 'A purse that somebody has been sitting on for years.' },
  { shut: true, kind: 'den', id: 'goose-bone', name: 'Goose bone', only: 'The tiles are cut from the bones of the roast shop, a new set every New Year.', door: tables(1, 4.5), who: 'Goose Tam', voice: 'skewer', says: ['“Goose bone. It lies warm in the hand.”', '“You want a fair set? That is the other shop. There is no other shop.”'], cloth: TILE, taste: 'trade', finish: 2, game: 'marked', light: STOVE, mirror: true, find: 'In the ledger, between two pages: what the goose was going to cost.' },
]);
