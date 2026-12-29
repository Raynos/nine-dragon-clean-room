// The first page of the game: one button. It stands over the first picture while the city loads behind it, and Play sets him down where he stood last.
// There is nothing to choose: no saves, no new game, and the story is a mark in the city like everything else (the owner, 23 December 2026).
import type { Page, Row } from '../../src/menu/data';
import { Menu } from '../../src/menu/menu';
import { credits } from '../../src/menu/pages/credits';
import { settingsPage } from '../../src/menu/pages/settings';
import { ARRIVES, partOf, placeName, TITLES } from './missions';

/** The page opens itself again on the way from one place to the next. Read by index.html before any script is there: no title then, and the last
 *  picture of the place he leaves stands there, going dark, until the next one is drawn */
export const ON = 'nine-dragon on', LAST = 'nine-dragon last';
export function goes(last: string | null): void { try { sessionStorage.setItem(ON, 'yes'); if (last) sessionStorage.setItem(LAST, last); } catch { /* then he sees the title once more, or a mission's own picture */ } }
/** the picture that stands on the canvas now, small enough to be kept. Only right after it was drawn: a moment later it is gone */
export function still(canvas: HTMLCanvasElement): string | null {
  try { const c = document.createElement('canvas'), k = Math.min(1, 1280 / canvas.width); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k); c.getContext('2d')!.drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); } catch { return null; }
}
/** The first picture of the place he goes to, with its name: it comes over the last picture of the one he leaves, and the page fades from it into the game (index.html does the same for the page's own first place) */
export function stands(to: { place?: string; /** where in the big city */ spot?: string | null; /** as it says on the sign there; left out: the place's own */ name?: string; mission?: string }, amid: boolean): HTMLElement {
  document.getElementById('first')?.remove(); const at = document.createElement('div'), part = partOf(to.place ?? '', to.spot), name = to.name ?? (to.place !== undefined ? placeName(part) : TITLES[to.mission!] ?? '');
  at.id = 'first'; at.className = 'comes'; if (to.place !== undefined) at.dataset.place = part; else at.dataset.m = to.mission!.slice(1); if (amid) at.dataset.amid = ''; at.append(Object.assign(document.createElement('h1'), { textContent: name })); document.title = `Nine Dragon: ${name}`; document.body.append(at); return at;
}
/** Where in the city he comes in, by his save: what loads behind the title */
export interface Was { /** he has a save */ been: boolean; /** where he stood last. Shut in the middle of a mission: where he stood before it, and at its door he goes on with it */ place: string; /** what it is called there: in the big city that is the district */ called: string; /** his level */ level?: number }
export function wasAt(o: { /** the shelf's: his last mission, the place he is in, the place he stood in last */ mission: string | null; stay: string | null; stood: string | null; /** and what that was called */ called?: string }): Was {
  return { been: !!o.mission || o.stay !== null || o.stood === ARRIVES, place: ARRIVES, called: (o.stood === ARRIVES && o.called) || placeName(ARRIVES) };
}
/** index.html has decided it: the address asks for nothing, and he does not come from another place */
export const titled = (): boolean => document.body.classList.contains('titled');

export interface TitleDoes extends Was { play: () => void; /** how far the city behind it is, 0 to 1 (loading.ts) */ far?: () => number }
export const title = (o: TitleDoes): Page => ({
  id: 'title', title: 'Nine Dragon', han: '九龍', first: true,
  rows: () => [{ act: 'Play', note: o.been ? (o.level ? `Continue · ${o.called}, level ${o.level}` : o.called) : undefined, main: true, do: o.play },
    { go: 'Settings', open: settingsPage },
    { go: 'Credits', open: credits },
  ] satisfies Row[],
});

/** Shows it. Done when he has pressed Play; the menu is gone then */
export const choose = (o: Omit<TitleDoes, 'play'> & { /** what the menu does, for the ear */ tell?: (what: 'move' | 'pick' | 'back') => void }): Promise<true> => new Promise((done) => {
  /* (nothing is getting ready behind it: a phone) */ if (!o.far) document.querySelector('.t-far')?.remove();
  const at = document.querySelector<HTMLElement>('.t-far'), says = (): void => { const k = o.far?.() ?? 0; if (!at) return; at.style.setProperty('--far', String(k)); at.lastElementChild!.textContent = k < 1 ? `Loading · ${Math.floor(k * 100)}%` : 'The city is ready'; }, clock = setInterval(says, 200); says();
  const menu = new Menu(title({ ...o, play: () => { clearInterval(clock); menu.shut(); document.body.classList.remove('titled'); done(true); } }), { look: 'title', tell: o.tell });
});
/** A phone loads nothing behind the title: the still picture stands there alone, and with Play the loading begins, under its own screen. Whoever only reads it costs his phone next to nothing then, and the memory is still
 *  free when the city needs the most of it. A computer goes on loading while he reads. (`waits` is the step that index.html doesn't hurry) */
export async function loadsAtPlay(phone: boolean, chosen: Promise<unknown> | null, step: (name: string) => void): Promise<void> { if (!phone || !chosen) return; step('waits'); await chosen; step('begins'); }
