// Mission 18, Quiet (missions/m16-m20.md, M18), for the page that plays missions (?m=18). The front door and the black tower at the end are front.ts, the way up
// climb.ts, floor thirty-one loud.ts, the fight outside the sixth door quiet.ts (her rules: src/duel/zhen.ts, WAYS.softly, bottles, edge), the home behind it and
// the next ones knock.ts, and the cutscene of a year ago that-night.ts, on the roof of src/one/roof. A first plain staging: every beat is named in `plain`.
import type { Game, Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { roof } from '../roof/roof';
import type { Beat as Listed } from '../run';
import { climb, lift, well } from './climb';
import { after, door, folk, front, street } from './front';
import { lampOf } from './eye';
import { herself } from './her';
import { bag, doorTalk, knock, next, table } from './knock';
import { forty, thirtyOne } from './landings';
import { loud, loudTalk } from './loud';
import { bottles, edge, milk, softly, swordOf, tassel } from './quiet';
import { cast, thatNight } from './that-night';

/** the story's level for it (story/quests/m18.json) */
export const LEVEL = 18;
export const M18 = [
  { id: 'door', place: 'gate', goal: true }, { id: 'climb', place: 'well', goal: true }, { id: 'lift', place: 'well', goal: true },
  { id: 'loud', place: 'thirty-one', goal: true }, { id: 'loud-talk', place: 'thirty-one', goal: false }, { id: 'door-talk', place: 'forty', goal: true },
  { id: 'softly', place: 'forty', goal: false }, { id: 'bottles', place: 'forty', goal: false }, { id: 'edge', place: 'forty', goal: false }, { id: 'tassel', place: 'forty', goal: false },
  { id: 'knock', place: 'forty', goal: false }, { id: 'that-night', place: 'roof', goal: false }, { id: 'next', place: 'forty', goal: false, step: 'forty' },
  { id: 'street', place: 'gate-night', goal: true, step: 'home' },
] as const satisfies readonly Listed[];
export const mission: Mission = {
  id: 'm18', beats: M18, places: { gate: { build: front }, 'gate-night': { build: after }, well: { build: well }, 'thirty-one': { build: thirtyOne }, forty: { build: forty }, roof: { build: roof({ clock: 23.98, upper: [0.78, 1], lower: [0, 1] }) } },
  starts: { door, climb, lift, loud, 'loud-talk': loudTalk, 'door-talk': doorTalk, softly, bottles, edge, tassel, knock, 'that-night': thatNight, next, street },
  scenes: { door: null, climb: 'stair', lift: 'stair', loud: null, 'loud-talk': null, 'door-talk': null, softly: 'fight', bottles: 'fight', edge: 'fight', tassel: null, knock: 'knock', 'that-night': null, next: 'next-one', street: null }, streets: { door: 'street-before', street: 'street-after' },
  retry: { softly: 'fight', bottles: 'fight', edge: 'fight' }, armed: ['loud', 'softly', 'bottles', 'edge'], plain: M18.map((b) => b.id),
  async opened(game: Game) {
    game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id.startsWith('gate')) folk(game); if (game.id === 'well') lampOf(game); if (['thirty-one', 'forty', 'roof'].includes(game.id)) await herself(game); if (game.id === 'forty') { milk(game); bag(game); table(game); swordOf(game); } if (game.id === 'roof') cast(game);
  },
};
