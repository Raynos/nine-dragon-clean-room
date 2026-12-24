// The MMO round the missions, as the page holds it: one board, one screen. The page makes it once and calls draw() at the end of every picture.
import type { Vec } from '../core/hook';
import type { Input } from '../core/input';
import type { Visit } from '../zone/visit';
import { Hud, type Now, type Seen } from './hud/hud';
import type { Ground } from './hud/chart';
import answers from '../zone/parts/answers';
import { Mmo } from './state';

/** the land under a mission's maps, where its own floor stands still and the world goes by: one file each, called after the mission */
const grounds = import.meta.glob<{ default: () => Ground | Promise<Ground> }>('./grounds/*.ts');

/** The one thing to do now, on a line of its own over the goal, for as long as a beat gives it: 'Pull the lever'. `at`: where, if `to` says nothing else */
export interface Todo { text: string; at?: Vec | null; /** how much of it is left or done, 0 to 1: a bar under the text. Left out: no bar */ share?: number }
/** what a beat says of itself (pages/one/types.ts, Playing) */
interface Beat { readonly hands?: Now['hands']; readonly film?: boolean; /** where he has to go now */ readonly to?: Vec | null; /** where the next enemies come from, until they are there */ readonly comes?: Vec | null; readonly todo?: Todo | null; /** nothing else counts now: the goals beside it, like the story's long one, stay away */ readonly only?: true; use?(): { at: Vec } | null }
export interface MmoPage { readonly mmo: Mmo; readonly hud: Hud; draw(dt: number, game: Seen, beat: Beat | null, show: boolean): void; /** takes this screen out of the page for good; call it before the next `mmoPage` */ stop(): void }

export function mmoPage(o: { input: Input; visit: Visit; mission: string; goal: HTMLElement; menu: () => void; still?: (on: boolean) => void }): MmoPage {
  const under = grounds[`./grounds/${o.mission}.ts`], mmo = new Mmo(), hud = new Hud(mmo, o.input, { who: 'tao', name: 'Ren Tao', quest: o.visit.quests.book.get(o.mission)?.name ?? '', goal: o.goal, answers: o.visit.file.hero.get(answers), menu: o.menu, still: o.still, ground: under ? async () => (await under()).default() : undefined });
  return {
    mmo, hud, stop: () => hud.stop(),
    draw(dt, game, beat, show) {
      // (in the open city what he can press here is no goal: it has a sign of its own)
      hud.draw(dt, game, { show, film: !!beat?.film, hands: beat?.hands ?? 'all', todo: beat?.todo?.text ?? null, share: beat?.todo?.share ?? null, to: beat?.to ?? beat?.todo?.at ?? (o.mission ? beat?.use?.()?.at : null) ?? null, comes: beat?.comes ?? null, only: beat?.only });
    },
  };
}
