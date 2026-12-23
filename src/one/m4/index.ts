// The fourth mission, The Show (missions/m01-m05.md, M4): by day a woman he can see only in the water, by night a door that he minds for an old man.
// The page finds it here (pages/one, ?m=4); what is not the real thing yet is named in `plain`.
import addresses from '../../../story/talks/m4/addresses.json';
import favour from '../../../story/talks/m4/favour.json';
import late88 from '../../../story/talks/m4/eighty-eight.json';
import late from '../../../story/talks/m4/late.json';
import leftBoot from '../../../story/talks/m4/left-boot.json';
import list from '../../../story/talks/m4/list.json';
import type { Beat as Plays, Mission } from '../../../pages/one/types';
import { film } from '../../../pages/one/film';
import type { Beat } from '../run';
import { backstage } from './backstage';
import { Cast } from './cast';
import * as red from './door';
import { leaves, leftBoot as boot, theList } from './hall';
import { door, hall, roofs, store } from './places';
import { rain } from './rain';
import { glide, stairs, talkAtTable } from './roofs';

export const M4 = [
  { id: 'addresses', place: 'roofs', after: addresses.skip },
  { id: 'glide', place: 'roofs', step: 'glide', goal: true, loads: 'hall' },
  { id: 'queue', place: 'roofs', step: 'hall', goal: true },
  { id: 'left-boot', place: 'hall', after: leftBoot.skip },
  { id: 'rain', place: 'hall', step: 'rain', goal: true },
  { id: 'list', place: 'hall', after: list.skip, loads: 'door' },
  { id: 'leaves', place: 'hall', goal: true },
  { id: 'home', place: 'door', step: 'home', goal: true },
  { id: 'favour', place: 'door', after: favour.skip },
  { id: 'coat-off', place: 'door', goal: true },
  { id: 'regulars', place: 'door', goal: true },
  { id: 'stream', place: 'door', goal: true, loads: 'store' },
  { id: 'late', place: 'door', after: late.skip },
  { id: 'squad', place: 'door', step: 'in', goal: true },
  { id: 'passage', place: 'door', goal: true },
  { id: 'backstage', place: 'store', step: 'stage', goal: true },
  { id: 'coat', place: 'door', goal: false },
  { id: 'knock', place: 'door' },
  { id: 'count-out', place: 'door', goal: true },
  { id: 'seat', place: 'door', goal: true },
  { id: 'eighty-eight', place: 'door', after: late88.skip },
  { id: 'last', place: 'door', step: 'out', goal: true },
] as const satisfies readonly Beat[];
export type M4Beat = (typeof M4)[number]['id'];

const starts: Record<M4Beat, Plays> = {
  addresses: talkAtTable, glide, queue: stairs, 'left-boot': boot, rain, list: theList, leaves, home: red.home, favour: red.theFavour, 'coat-off': red.coatOff, regulars: red.regulars, stream: red.stream, late: red.late, squad: red.squad, passage: red.passage,
  backstage, coat: film('coat', red.theCoat), knock: film('knock', red.knock), 'count-out': red.countOut, seat: red.seat, 'eighty-eight': red.talk88, last: red.last,
};
export const mission: Mission = {
  id: 'm4', beats: M4, starts, places: { roofs: { build: roofs, mark: 'table' }, hall: { build: hall }, door: { build: door }, store: { build: store } },
  scenes: { glide: 'landing', queue: 'queue', 'left-boot': null, rain: 'hall-fight', list: null, home: null, 'coat-off': 'coat-off', regulars: 'regulars', stream: 'lift', late: null, squad: 'squad', backstage: null, coat: null, knock: 'coat', seat: 'coat', last: null },
  /* (opened in the middle, a beat showed her for a moment with the body's own head) */ before: () => Cast.ready(),
  streets: { queue: 'street-before' }, after: 'street-after', ends: 'steps',
  retry: { rain: 'hall-fight' },
  plain: ['stream', 'coat', 'seat'] satisfies M4Beat[],
};
