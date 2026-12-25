// What stands over the missions while they stand still: go on, his gear, out of the mission, how hard it is, the settings.
// Escape, P or Start. The first press of Escape only gives the mouse back (the browser keeps it to itself), so that pauses too.
import type { Input } from '../../src/core/input';
import type { Page, Row } from '../../src/menu/data';
import { Menu } from '../../src/menu/menu';
import type { EaseId } from '../../src/combat/ease';
import { easePage, NAMES } from '../../src/menu/pages/ease';
import { settingsPage } from '../../src/menu/pages/settings';
import { PARTS } from '../../src/zone/all-parts';
import { CityFile, HeroFile, type Shelf } from '../../src/zone/saves';
import { SEEN } from './missions';

const nth = (id: string): number => Number(id.slice(1));
/** he is in it now: from here on he may choose it */
export function arrived(shelf: Shelf | null, id: string): void { if (!SEEN.includes(id)) return; shelf?.setItem('mission', id); if (nth(id) > nth(shelf?.getItem('far') ?? 'm0')) shelf?.setItem('far', id); }
/** everything the missions keep: his hero, his city, what he heard and was shown, how far he came. The settings stay */
/** the mission in whose middle he is. Its first picture is of its beginning, and would show him a room he has long left (index.html, title.ts) */
export const AMID = 'amid', /** the place of the city he was in last, and where he stood in it */ STOOD = 'stood';
export function wipe(shelf: Shelf | null): void { new HeroFile(shelf, '1', PARTS).forget(); for (const k of [new CityFile(shelf, '1', []).key, 'mission', 'far', WORLD, AMID, STOOD, 'stay', 'from', 'spot', 'heard', 'shown']) shelf?.removeItem(k); }
/** what the menu has asked for is done when the page opens again: the page that goes away writes its save once more */
export const ANEW = 'anew';
/** the place of the city he is in; nothing: he is in a mission */
export const STAY = 'stay';
/** the mission he came into the city from: he stands at its door */
export const FROM = 'from';

/** which world his save is of. An older one, or none: it is wiped once (page.ts) */
export const WORLD = 'world', NOW = '2';
/** whether his save is from before there was one city (23 December 2026, 10:55 in New York). Whoever came by an address with something behind it saw no title, and his save got no `world`: at his second visit,
 *  by the plain address, everything he had was wiped. So the save's own time counts, and not whether the word stands there */
export const older = (shelf: Shelf): boolean => { if (shelf.getItem(WORLD) === NOW) return false; try { return !((JSON.parse(shelf.getItem('both-hands.hero.1') ?? '{}') as { at?: number }).at! >= ONE_CITY); } catch { return true; } };
const ONE_CITY = Date.UTC(2026, 11, 23, 15, 55);

export interface Does { shelf: Shelf | null; here: string; /** what he wears and carries */ gear?: () => Page; resume: (held?: boolean) => void; /** out of the mission he is in, back to where he stood in the city */ leaves?: () => void; /** he can't get on where he is: on his feet at the nearest safe place. Only in the city */ unstuck?: () => void; /** how hard the fights are. It may change in the middle of one */ ease: () => EaseId; setEase: (id: EaseId) => void }
/** No list of missions or places, and no new game: it is one world. He travels by its map, and takes a mission up where its mark stands */
export const paused = (o: Does): Page => ({
  id: 'pause', title: 'Paused', han: '暫停', back: () => o.resume(false),
  rows: () => [
    { act: 'Go on', main: true, do: () => o.resume() },
    ...(o.unstuck ? [{ act: 'Unstuck', note: 'Stand at the nearest safe place', do: () => { o.resume(); o.unstuck!(); } }] : []),
    ...(o.gear ? [{ go: 'Gear', note: 'What you wear and carry', open: o.gear }] : []),
    ...(o.leaves ? [{ act: 'Leave the mission', note: 'Go on with it later at its mark', do: o.leaves }] : []),
    { go: 'Difficulty', note: NAMES[o.ease()], open: () => easePage(o.ease, o.setEase) },
    { go: 'Settings', open: settingsPage },
  ] satisfies Row[],
});

export class Pause {
  private menu: Menu | null = null; private free = -Infinity; private locked = false; private since = 0; private over = false; private talks = false; private apart = false;
  constructor(private readonly input: Input, private readonly page: () => Page, /** `beside`: for a window over the game, and not for the pause itself */ private readonly quiet: (on: boolean, beside?: boolean) => void) {
    // (a hold that goes again at once was never his: the browser takes it back while Escape is still down)
    document.addEventListener('pointerlockchange', () => { const was = this.locked, now = performance.now(); this.locked = !!document.pointerLockElement; if (this.locked) { this.since = now; return; } if (was && !input.gaveBack && !this.menu && now - this.since > 400) { this.free = now; this.stop(); } });
  }
  get on(): boolean { return !!this.menu; }
  /** once a frame: true while everything has to stand still */
  holds(): boolean { const { input } = this; if (this.apart) { input.update(input.now); return true; } if (!this.menu && input.consumeUi('menu')) this.stop(); if (this.menu) input.update(input.now); return !!this.menu; }
  /** another page than the pause's own, over the game */
  shows(page: () => Page): void { this.stop(page); }
  stop(page: () => Page = this.page): void {
    if (this.menu || this.apart) return; this.input.blocked = true; this.quiet(true); this.input.frees();
    this.menu = new Menu(page(), { look: 'pause', leave: () => this.resume(false) }); this.says(true);
  }
  /** body.paused while the menu stands there: a talk, a table and the buttons of a side story leave its keys and its place alone */
  private says(on: boolean): void { document.body.classList.toggle('paused', on); }
  /** the mouse is his, for buttons, and that is no pause */
  private lets(): void { this.locked = false; this.input.frees(); }
  /** a window of somebody else's over the game (his bag): everything stands still as in the pause, without this menu. That window minds its own keys */
  aside(on: boolean): void {
    if (on === this.apart || (on && (this.menu || this.over))) return; this.apart = on; const { input } = this;
    if (on) { input.letGo(); input.blocked = true; this.quiet(true, true); this.lets(); return; }
    this.quiet(false); input.update(input.now); input.letGo(); input.blocked = false; input.lock();
  }
  /** the end stands there with its buttons: the game takes the mouse no more */
  ends(): void { if (this.over) return; this.over = true; this.input.letGo(); this.input.blocked = true; this.lets(); }
  /** the next place begins: the game may have the mouse again */
  begins(): void { this.over = false; this.talks = false; }
  /** the menu is gone, and he does not go on where he was: he goes somewhere else */
  shuts(): void { if (this.apart) this.apart = false; else if (this.menu) { this.menu.shut(); this.menu = null; this.says(false); } else return; this.quiet(false); }
  /** once a frame: a talk has buttons too (Log, Skip, what he answers). After it the mouse looks again, if it did before */
  talking(on: boolean): void { if (on && !this.talks && document.pointerLockElement) { this.talks = true; this.lets(); } else if (!on && this.talks) { this.talks = false; if (!this.over && !this.menu) this.input.lock(); } }
  /** `held`: the mouse looks again at once. Not after Escape, with which the browser would take it back. (One press of it gives the mouse back,
   *  which opens the pause, and may be heard as a key as well) */
  readonly resume = (held = true): void => {
    if (!this.menu || performance.now() - this.free < 300) return; this.menu.shut(); this.menu = null; this.says(false); this.quiet(false);
    // (the button that chose "Go on" may still be down: known before the game listens again, so he does not jump, cut or look away)
    const { input } = this; input.update(input.now); input.letGo(); if (this.over) return; input.blocked = false; if (held) input.lock();
  };
}
