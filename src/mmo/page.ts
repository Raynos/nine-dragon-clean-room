// The MMO round the missions, as the page holds it: one board, one screen. The page makes it once and calls draw() at the end of every picture.
import type { Vec } from '../core/hook';
import type { Input } from '../core/input';
import { MAX_LEVEL, toNext } from '../zone/pay';
import type { Visit } from '../zone/visit';
import { Hud, type Now, type Seen } from './hud/hud';
import { Mmo } from './state';

/** what a beat says of itself (pages/one/types.ts, Playing) */
interface Beat { readonly hands?: Now['hands']; /** where he has to go now */ readonly to?: Vec | null; /** where the next enemies come from, until they are there */ readonly comes?: Vec | null; use?(): { at: Vec } | null }
export interface MmoPage { readonly mmo: Mmo; readonly hud: Hud; draw(dt: number, game: Seen, beat: Beat | null, show: boolean): void }

export function mmoPage(o: { input: Input; visit: Visit; mission: string; goal: HTMLElement; menu: () => void }): MmoPage {
  const mmo = new Mmo(), { person } = o.visit.earner, hud = new Hud(mmo, o.input, { who: 'tao', name: 'Ren Tao', quest: o.visit.quests.book.get(o.mission)?.name ?? '', goal: o.goal, menu: o.menu });
  return {
    mmo, hud,
    draw(dt, game, beat, show) {
      // (his save is the truth: whoever pays him pays it there)
      mmo.level = person.level; mmo.xp = person.xp; mmo.next = person.level >= MAX_LEVEL ? 0 : toNext(person.level); mmo.coins = person.coins;
      hud.draw(dt, game, { show, hands: beat?.hands ?? 'all', to: beat?.to ?? beat?.use?.()?.at ?? null, comes: beat?.comes ?? null });
    },
  };
}
