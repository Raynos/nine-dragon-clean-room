// The first page of the game: into the city, or on with the story. It stands over the first picture while the game loads behind it, so that
// whoever takes his time to choose waits for nothing.
import type { Page, Row } from '../../src/menu/data';
import { Menu } from '../../src/menu/menu';
import { credits } from '../../src/menu/pages/credits';
import { settingsPage } from '../../src/menu/pages/settings';
import type { Shelf } from '../../src/zone/saves';
import { ARRIVES, HOME, outOf, partOf, placeName, PLACES, SEEN, TITLES } from './missions';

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
/** Where he was last, by his save: what the title says first, and what loads behind it */
export interface Was { /** he has a save */ been: boolean; /** he stood in the city, or his mission is done: then in this place of it, and else he would go to this one */ inCity: boolean; place: string; /** what it is called where he stood: in the big city that is the district */ called: string; /** the mission he has begun and not finished */ midway: boolean; /** that one, or the first he has not done. None: he has done them all */ mission: string | null }
export function wasAt(o: { /** the shelf's: his last mission, the place he is in, the place he stood in last */ mission: string | null; stay: string | null; stood: string | null; /** and what that was called */ called?: string; /** begun: it has a beat to go on from */ begun: (id: string) => boolean; done: (id: string) => boolean }, /** where a new player begins */ arrives = ARRIVES): Was {
  const { mission } = o, midway = !!mission && !o.done(mission) && o.begun(mission), over = !!mission && o.done(mission), open = (x: string | null): string | null => (x !== null && x in PLACES ? x : null);
  const place = open(o.stay) ?? (over ? outOf(mission) : open(o.stood)) ?? (mission ? HOME : arrives);
  return { been: !!mission || o.stay !== null, inCity: o.stay !== null || !midway, place, called: (place === o.stood && o.called) || placeName(place), midway, mission: midway ? mission : SEEN.find((id) => !o.done(id)) ?? null };
}
/** index.html has decided it: the address asks for nothing, and he does not come from another place */
export const titled = (): boolean => document.body.classList.contains('titled');

export interface TitleDoes extends Was { shelf: Shelf | null; city: () => void; story: () => void; }
export const title = (o: TitleDoes): Page => ({
  id: 'title', title: 'Nine Dragon', han: '九龍', first: true,
  rows: () => [...here(o),
    { go: 'Settings', open: settingsPage },
    { go: 'Credits', open: credits },
  ] satisfies Row[],
});

/** the first row goes on where he was: in the city, or in the mission he has begun and not finished. Only that one is ever called Continue */
function here(o: TitleDoes): Row[] {
  const name = o.mission ? `${o.mission.slice(1)}. ${TITLES[o.mission] ?? ''}` : '', city: Row = { act: o.been && o.inCity ? 'Continue in the city' : 'Enter the city', note: o.been && o.inCity ? o.called : undefined, main: o.inCity, do: o.city };
  const story: Row | null = o.mission ? { act: !o.been ? 'Begin the story' : o.midway ? `Continue: ${name}` : 'Next mission', note: o.midway ? undefined : name, main: !o.inCity, do: o.story } : null;
  return [city, story].filter((x) => x !== null).sort((a, b) => Number(!!('main' in b && b.main)) - Number(!!('main' in a && a.main)));
}

/** Shows it. Done when he has chosen where to; the menu is gone then */
export const choose = (o: Omit<TitleDoes, 'city' | 'story'>): Promise<'city' | 'story'> => new Promise((done) => {
  const pick = (what: 'city' | 'story') => (): void => { menu.shut(); document.body.classList.remove('titled'); done(what); };
  const menu = new Menu(title({ ...o, city: pick('city'), story: pick('story') }), { look: 'title' });
});
