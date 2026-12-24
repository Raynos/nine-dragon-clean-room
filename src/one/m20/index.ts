// Mission 20, Both Hands (missions/m16-m20.md, M20), for the page that plays missions (?m=20), as far as it goes without the endings: the last clash, the choice, the
// switch and what comes after are the owner's and are not here. A first plain staging: every beat is named in `plain`.
import type { Mission } from '../../../pages/one/types';
import { expectedTier } from '../../combat/balance';
import { herself } from '../m18/her';
import type { Beat as Listed } from '../run';
import { blades, c10, paperBeat } from './both-hands';
import { gap, hers, pairs, runs } from './duel';
import { lastLamp, roofTalk } from './lamps';
import { seniors } from './seniors';
import { stairs } from './stairs';
import { click, people, screenBeat, street } from './street';
import { nine, students } from './students';
import { top } from './up';
import { waterOf } from './water';
import { stairsOne, stairsTwo } from './windows';

/** the end is played in the city only (../stories/city/both-hands.ts) */ const closed = () => ({ hands: 'walk' as const, tick: () => 'on' as const, stop() { /* nothing began */ } });

/** the story's level for it (story/quests/m20.json) */
export const LEVEL = 20;
export const M20 = [
  { id: 'screen', place: 'street', goal: true }, { id: 'click', place: 'street', goal: false, step: 'street', loads: 'stairs' },
  { id: 'stairs-one', place: 'stairs', goal: true }, { id: 'seniors', place: 'stairs', goal: false }, { id: 'stairs-two', place: 'stairs', goal: true }, { id: 'students', place: 'stairs', goal: true, step: 'tower', loads: 'top' },
  { id: 'roof-talk', place: 'top', goal: false }, { id: 'last-lamp', place: 'top', goal: true, step: 'lamp', loads: 'dark' }, { id: 'paper', place: 'dark', goal: false, step: 'paper' }, { id: 'c10', place: 'dark', goal: false },
  // fight five, and each stage of it is a save
  { id: 'gap', place: 'dark', goal: false }, { id: 'pairs', place: 'dark', goal: false }, { id: 'runs', place: 'dark', goal: false }, { id: 'hers', place: 'dark', goal: false, step: 'duel' },
  // (what comes after it is closed: the story file has these steps, and the page wants a beat for each)
  { id: 'zhen', place: 'dark', goal: false, step: 'zhen' }, { id: 'lever', place: 'dark', goal: false, step: 'lever' }, { id: 'lever-shared', place: 'dark', goal: false, step: 'lever-shared' }, { id: 'home', place: 'dark', goal: false, step: 'home' },
] as const satisfies readonly Listed[];
export const mission: Mission = {
  id: 'm20', beats: M20, places: { street: { build: street }, stairs: { build: stairs }, top: { build: top('top') }, dark: { build: top('dark') } },
  starts: { screen: screenBeat, click, 'stairs-one': stairsOne, seniors, 'stairs-two': stairsTwo, students, 'roof-talk': roofTalk, 'last-lamp': lastLamp, paper: paperBeat, c10, gap, pairs, runs, hers, zhen: closed, lever: closed, 'lever-shared': closed, home: closed },
  scenes: { screen: 'every-screen', click: null, 'stairs-one': 'windows', seniors: 'landings', 'stairs-two': 'windows', students: 'landings', 'roof-talk': 'towers', 'last-lamp': 'last-lamp', paper: null, c10: null, gap: 'duel', pairs: 'duel', runs: 'duel', hers: 'duel', zhen: null, lever: null, 'lever-shared': null, home: null },
  retry: { gap: 'duel', pairs: 'duel', runs: 'duel', hers: 'duel' }, armed: ['seniors', 'gap', 'pairs', 'runs', 'hers'], plain: M20.map((b) => b.id),
  async opened(game) {
    game.fight.fighter.grow(LEVEL, expectedTier(LEVEL)); if (game.id === 'street') people(game); if (game.id === 'stairs') { waterOf(game); nine(game); } if (game.id === 'top' || game.id === 'dark') await herself(game); if (game.id === 'dark') { waterOf(game); blades(game); }
  },
};
