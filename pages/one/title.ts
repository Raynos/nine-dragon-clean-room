// The first page of the game: into the city, or on with the story. It stands over the first picture while the game loads behind it, so that
// whoever takes his time to choose waits for nothing.
import type { Page, Row } from '../../src/menu/data';
import { Menu } from '../../src/menu/menu';
import { credits } from '../../src/menu/pages/credits';
import { settingsPage } from '../../src/menu/pages/settings';
import type { Shelf } from '../../src/zone/saves';
import { TITLES } from './missions';

/** The page opens itself again on the way from one place to the next. Read by index.html before any script is there: no title then, and the last
 *  picture of the place he leaves stands there, going dark, until the next one is drawn */
export const ON = 'nine-dragon on', LAST = 'nine-dragon last';
export function goes(last: string | null): void { try { sessionStorage.setItem(ON, 'yes'); if (last) sessionStorage.setItem(LAST, last); } catch { /* then he sees the title once more, or a mission's own picture */ } }
/** the picture that stands on the canvas now, small enough to be kept. Only right after it was drawn: a moment later it is gone */
export function still(canvas: HTMLCanvasElement): string | null {
  try { const c = document.createElement('canvas'), k = Math.min(1, 1280 / canvas.width); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k); c.getContext('2d')!.drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); } catch { return null; }
}
/** index.html has decided it: the address asks for nothing, and he does not come from another place */
export const titled = (): boolean => document.body.classList.contains('titled');

export interface TitleDoes { shelf: Shelf | null; /** the mission he is in, or was in before he walked into the city */ mission: string; /** he has a save */ been: boolean; city: () => void; story: () => void; }
export const title = (o: TitleDoes): Page => ({
  id: 'title', title: 'Nine Dragon', han: '九龍', first: true,
  rows: () => [
    { act: 'Enter the city', main: true, do: o.city },
    { act: o.been ? 'Continue' : 'Begin the story', note: `${o.mission.slice(1)}. ${TITLES[o.mission] ?? ''}`, do: o.story },
    { go: 'Settings', open: settingsPage },
    { go: 'Credits', open: credits },
  ] satisfies Row[],
});

/** Shows it. Done when he has chosen where to; the menu is gone then */
export const choose = (o: Omit<TitleDoes, 'city' | 'story'>): Promise<'city' | 'story'> => new Promise((done) => {
  const pick = (what: 'city' | 'story') => (): void => { menu.shut(); document.body.classList.remove('titled'); done(what); };
  const menu = new Menu(title({ ...o, city: pick('city'), story: pick('story') }), { look: 'title' });
});
