// What stands over the game while it stands still.
import personPart from '../../zone/parts/person';
import seenPart from '../../zone/parts/seen';
import type { Kept } from '../../zone/saves';
import type { Visit } from '../../zone/visit';
import { howLong } from '../slots';
import type { Page, Row } from '../data';
import { easePage, NAMES } from './ease';
import { gearPage } from './gear';
import { lessons } from './lessons';
import { logPage } from './log';
import { scenesPage } from './scenes';
import { settingsPage } from './settings';

export interface PauseDoes {
  visit: Visit;
  resume: () => void;
  /** keeps everything and goes to the title */
  leave: () => void;
  watch: (scene: string) => void;
  /** the last answer of whoever writes the saves (zone/keeper.ts) */
  kept: () => Kept;
}
const UNKEPT: Partial<Record<Kept, string>> = { full: 'Nothing is being saved. This browser has no room for it, or does not allow it.', newer: 'Nothing is being saved. A newer game wrote this save.' };

export const pause = (o: PauseDoes): Page => {
  const { visit } = o, me = visit.file.hero.get(personPart), seen = visit.file.mine.get(seenPart);
  return {
    id: 'pause', title: 'Paused', han: '暫停', back: o.resume,
    rows: () => {
      const now = visit.quests.tracked(), bad = UNKEPT[o.kept()];
      return [
        ...(bad ? [{ text: bad, bad: true }] : []),
        { act: 'Go on', main: true, do: o.resume },
        { go: 'Quests', note: now?.quest.name, open: () => logPage(visit.quests) },
        { go: 'Gear', open: () => gearPage(visit.gear, me.level) },
        { go: 'Lessons', open: () => lessons(visit.quests) },
        { go: 'Scenes seen', open: () => scenesPage(seen.scenes, o.watch) },
        { go: 'Difficulty', note: NAMES[visit.ease], open: () => easePage(() => visit.ease, (id) => { visit.ease = id; }) },
        { go: 'Settings', open: settingsPage },
        { act: bad ? 'Leave' : 'Save and leave', do: o.leave },
        { text: `Level ${me.level} · ${me.coins} coins · ${howLong(me.played)}`, quiet: true },
      ] satisfies Row[];
    },
  };
};
