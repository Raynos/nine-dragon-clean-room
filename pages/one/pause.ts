// What stands over the missions while they stand still: go on, another mission he has reached, how hard it is, the settings, the whole game anew.
// Escape, P or Start. The first press of Escape only gives the mouse back (the browser keeps it to itself), so that pauses too.
import type { Input } from '../../src/core/input';
import type { Page, Row } from '../../src/menu/data';
import { Menu } from '../../src/menu/menu';
import type { EaseId } from '../../src/combat/ease';
import { easePage, NAMES } from '../../src/menu/pages/ease';
import { settingsPage } from '../../src/menu/pages/settings';
import { forget } from '../../src/menu/slots';
import { CityFile, type Shelf } from '../../src/zone/saves';
import { HOME, placeName, PLACES, SEEN, TITLES } from './missions';

const nth = (id: string): number => Number(id.slice(1));
/** the missions he has been in, in order: those the game leads into, up to the furthest */
export const reached = (shelf: Shelf | null, here: string): string[] => { const far = Math.max(1, nth(here), nth(shelf?.getItem('far') ?? 'm1')); return SEEN.filter((id) => nth(id) <= far); };
/** he is in it now: from here on he may choose it */
export function arrived(shelf: Shelf | null, id: string): void { if (!SEEN.includes(id)) return; shelf?.setItem('mission', id); if (nth(id) > nth(shelf?.getItem('far') ?? 'm0')) shelf?.setItem('far', id); }
/** everything the missions keep: his hero, his city, what he heard and was shown, how far he came. The settings stay */
/** the mission in whose middle he is. Its first picture is of its beginning, and would show him a room he has long left (index.html, title.ts) */
export const AMID = 'amid', /** the place of the city he was in last, and where he stood in it */ STOOD = 'stood';
export function wipe(shelf: Shelf | null): void { forget(shelf, '1'); for (const k of [new CityFile(shelf, '1', []).key, 'mission', 'far', AMID, STOOD, 'stay', 'from', 'spot', 'heard', 'shown']) shelf?.removeItem(k); }
/** what the menu has asked for is done when the page opens again: the page that goes away writes its save once more */
export const ANEW = 'anew';
/** the place of the city he is in; nothing: he is in a mission */
export const STAY = 'stay';
/** the mission he came into the city from: he stands at its door */
export const FROM = 'from';

export interface Does { shelf: Shelf | null; here: string; /** what he wears and carries */ gear?: () => Page; resume: (held?: boolean) => void; /** to that mission; `fresh`: from its first beat */ go: (id: string, fresh: boolean) => void; whole: () => void; /** into the city; `place`: where he is in it now */ enters?: (place: string) => void; place?: string | null; /** and that place's id */ at?: string | null; /** how hard the fights are. It may change in the middle of one */ ease: () => EaseId; setEase: (id: EaseId) => void; /** he has played it to its end */ done: (id: string) => boolean }
export const paused = (o: Does): Page => ({
  id: 'pause', title: 'Paused', han: '暫停', back: () => o.resume(false),
  rows: () => [
    { act: 'Go on', main: true, do: () => o.resume() },
    ...(o.gear ? [{ go: 'Gear', note: 'What you wear and carry', open: o.gear }] : []),
    ...(o.enters && !o.place ? [{ act: 'Enter the city', note: 'Leave the mission for now', do: () => o.enters!(HOME) }] : []),
    ...(o.enters && Object.keys(PLACES).length > 1 ? [{ go: 'Places', note: o.place ?? undefined, open: () => places(o) }] : []),
    { go: 'Missions', note: o.place ?? TITLES[o.here], open: () => missions(o) },
    { go: 'Difficulty', note: NAMES[o.ease()], open: () => easePage(o.ease, o.setEase) },
    { go: 'Settings', open: settingsPage },
  ] satisfies Row[],
});
const places = (o: Does): Page => ({
  id: 'places', title: 'Places', rows: () => Object.keys(PLACES).map((id): Row => ({ act: placeName(id), note: id === o.at ? 'You are here' : undefined, do: () => (id === o.at ? o.resume() : o.enters!(id)) })),
});
const missions = (o: Does): Page => {
  const can = reached(o.shelf, o.here);
  return {
    id: 'missions', title: 'Missions', rows: () => [
      ...SEEN.map((id): Row => ({ act: `${nth(id)}. ${TITLES[id]}`, off: !can.includes(id), note: !can.includes(id) ? 'Not reached yet' : id === o.here ? 'From its start' : o.done(id) ? 'Once more' : 'Go on there', do: () => o.go(id, id === o.here || o.done(id)) })),
      { act: 'Begin the whole game anew', note: 'Hold', hold: 1, do: o.whole },
      { text: 'Everything played so far is forgotten.', quiet: true },
    ],
  };
};

export class Pause {
  private menu: Menu | null = null; private free = -Infinity; private locked = false; private since = 0; private over = false; private talks = false; private apart = false;
  constructor(private readonly input: Input, private readonly page: () => Page, private readonly quiet: (on: boolean) => void) {
    // (a hold that goes again at once was never his: the browser takes it back while Escape is still down)
    document.addEventListener('pointerlockchange', () => { const was = this.locked, now = performance.now(); this.locked = !!document.pointerLockElement; if (this.locked) { this.since = now; return; } if (was && !this.menu && now - this.since > 400) { this.free = now; this.stop(); } });
  }
  get on(): boolean { return !!this.menu; }
  /** once a frame: true while everything has to stand still */
  holds(): boolean { const { input } = this; if (this.apart) { input.update(input.now); return true; } if (!this.menu && input.consumeUi('menu')) this.stop(); if (this.menu) input.update(input.now); return !!this.menu; }
  /** another page than the pause's own, over the game */
  shows(page: () => Page): void { this.stop(page); }
  stop(page: () => Page = this.page): void {
    if (this.menu || this.apart) return; this.input.blocked = true; this.quiet(true); if (document.pointerLockElement) document.exitPointerLock();
    this.menu = new Menu(page(), { look: 'pause', leave: () => this.resume(false) });
  }
  /** the mouse is his, for buttons, and that is no pause */
  private lets(): void { this.locked = false; if (document.pointerLockElement) document.exitPointerLock(); }
  /** a window of somebody else's over the game (his bag): everything stands still as in the pause, without this menu. That window minds its own keys */
  aside(on: boolean): void {
    if (on === this.apart || (on && (this.menu || this.over))) return; this.apart = on; const { input } = this;
    if (on) { input.letGo(); input.blocked = true; this.quiet(true); this.lets(); return; }
    this.quiet(false); input.update(input.now); input.letGo(); input.blocked = false; input.lock();
  }
  /** the end stands there with its buttons: the game takes the mouse no more */
  ends(): void { if (this.over) return; this.over = true; this.input.letGo(); this.input.blocked = true; this.lets(); }
  /** the next place begins: the game may have the mouse again */
  begins(): void { this.over = false; this.talks = false; }
  /** the menu is gone, and he does not go on where he was: he goes somewhere else */
  shuts(): void { if (this.apart) this.apart = false; else if (this.menu) { this.menu.shut(); this.menu = null; } else return; this.quiet(false); }
  /** once a frame: a talk has buttons too (Log, Skip, what he answers). After it the mouse looks again, if it did before */
  talking(on: boolean): void { if (on && !this.talks && document.pointerLockElement) { this.talks = true; this.lets(); } else if (!on && this.talks) { this.talks = false; if (!this.over && !this.menu) this.input.lock(); } }
  /** `held`: the mouse looks again at once. Not after Escape, with which the browser would take it back. (One press of it gives the mouse back,
   *  which opens the pause, and may be heard as a key as well) */
  readonly resume = (held = true): void => {
    if (!this.menu || performance.now() - this.free < 300) return; this.menu.shut(); this.menu = null; this.quiet(false);
    // (the button that chose "Go on" may still be down: known before the game listens again, so he does not jump, cut or look away)
    const { input } = this; input.update(input.now); input.letGo(); if (this.over) return; input.blocked = false; if (held) input.lock();
  };
}
