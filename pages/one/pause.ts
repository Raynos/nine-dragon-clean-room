// What stands over the missions while they stand still: go on, his gear, out of the mission, how hard it is, the settings.
// Escape, P or Start. The first press of Escape only gives the mouse back (the browser keeps it to itself), so that pauses too.
import type { Input } from '../../src/core/input';
import type { Page, Row } from '../../src/menu/data';
import { Menu } from '../../src/menu/menu';
import type { EaseId } from '../../src/combat/ease';
import { easePage, NAMES } from '../../src/menu/pages/ease';
import { settingsPage } from '../../src/menu/pages/settings';
import { wireRows } from '../../src/zone/wire/pause';
import { PARTS } from '../../src/zone/all-parts';
import { CARDS } from '../../src/zone/city/district';
import spotPart from '../../src/zone/parts/spot';
import { bag, CityFile, HeroFile, strings, type Kept, type Shelf } from '../../src/zone/saves';
import { ARRIVES, SEEN } from './missions';

const nth = (id: string): number => Number(id.slice(1));
/** he is in it now: from here on he may choose it */
export function arrived(shelf: Shelf | null, id: string): void { if (!SEEN.includes(id)) return; shelf?.setItem('mission', id); if (nth(id) > nth(shelf?.getItem('far') ?? 'm0')) shelf?.setItem('far', id); }
/** everything the missions keep: his hero, his city, what he heard and was shown, how far he came. The settings stay */
/** the mission in whose middle he is. Its first picture is of its beginning, and would show him a room he has long left (index.html, title.ts) */
export const AMID = 'amid', /** the place of the city he was in last, and where he stood in it */ STOOD = 'stood';
export function wipe(shelf: Shelf | null): void { new HeroFile(shelf, '1', PARTS).forget(); for (const k of [...WORLD_KEYS, BEFORE_WORLD]) shelf?.removeItem(k); }
/** what the menu has asked for is done when the page opens again: the page that goes away writes its save once more */
export const ANEW = 'anew';
/** the place of the city he is in; nothing: he is in a mission */
export const STAY = 'stay';
/** the mission he came into the city from: he stands at its door */
export const FROM = 'from';

/** Which world this save is of. Older rooms now have named exits in the city. */
export const WORLD = 'world', NOW = '2';
/** whether his save is from before there was one city (23 December 2026, 10:55 in New York). Whoever came by an address with something behind it saw no title, and his save got no `world`: at his second visit,
 *  by the plain address, everything he had was wiped. So the save's own time counts, and not whether the word stands there */
export const older = (shelf: Shelf): boolean => { if (shelf.getItem(WORLD) === NOW) return false; try { return !((JSON.parse(shelf.getItem('both-hands.hero.1') ?? '{}') as { at?: number }).at! >= ONE_CITY); } catch { return true; } };
const ONE_CITY = Date.UTC(2026, 11, 23, 15, 55);

/** One pre-city archive. Only an explicit new game discards it. */
export const BEFORE_WORLD = 'before-city';
const HERO = 'both-hands.hero.1', MINE = 'both-hands.mine.1', CITY = 'both-hands.city.1';
const WORLD_KEYS = [HERO, MINE, HERO + '.was', MINE + '.was', CITY, 'mission', 'far', AMID, STOOD, STAY, FROM, 'spot', 'heard', 'shown', WORLD];
type Archive = Record<string, string>;
type WorldState = Kept | 'damaged';
const parsed = (value?: string | null) => { try { return bag(JSON.parse(value ?? '{}')); } catch { return {}; } };
const snapshot = (shelf: Shelf): Archive => {
  const out: Archive = {};
  for (const key of WORLD_KEYS) {
    const value = shelf.getItem(key);
    if (value !== null) out[key] = value;
  }
  return out;
};
const view = (raw: Archive): Shelf => ({ getItem: key => raw[key] ?? null, setItem() {}, removeItem() {} });
const inspect = (raw: Archive) => {
  // Inspect without setting aside any data before the archive has been verified.
  const old = view(raw), file = new HeroFile(old, '1', [spotPart]);
  const future = Number(raw[WORLD]) > Number(NOW) || file.shut || new CityFile(old, '1', []).shut;
  return { file, future };
};
function original(value: string): Archive | null {
  const raw = parsed(value);
  if (!Object.entries(raw).every(([k, v]) => WORLD_KEYS.includes(k) && typeof v === 'string')) return null;
  const saved = raw as Archive, { file, future } = inspect(saved);
  return future || file.isNew ? null : saved;
}

/** The old room's coordinates are local. A named mark is resolved against the hero's actual version of the street. */
const oldRooms = import.meta.glob<readonly string[]>('../../src/districts/*/chart.json', { eager: true, import: 'places' });
function exitFrom(room: string): string {
  if (room === 'stair-street') return 'red-door/stair';
  const district = Object.entries(oldRooms).find(([, places]) => places?.includes(room))?.[0].split('/').at(-2) ?? room;
  const card = CARDS.find(c => c.id === district);
  const mark = ['rise', 'start', 'stop'].find(name => card?.spots[name]);
  return mark ? district + '/' + mark : 'dragon-gate/first';
}

/** On plain and shared links alike, protect the pair before touching any location metadata. The world marker is always last. */
export function prepareWorld(shelf: Shelf | null): WorldState {
  if (!shelf) return 'kept';
  try {
    const current = snapshot(shelf), { file, future } = inspect(current);
    if (future) return 'newer';
    const backup = shelf.getItem(BEFORE_WORLD);
    if (file.isNew && (backup !== null || current[HERO] || current[HERO + '.was'])) return 'damaged';
    if (current[WORLD] === NOW) return 'kept';
    if (!file.isNew && older(shelf)) {
      if (backup === null) {
        const copy = JSON.stringify(current);
        shelf.setItem(BEFORE_WORLD, copy);
        if (shelf.getItem(BEFORE_WORLD) !== copy) return 'full';
      }
      const source = backup === null ? current : original(backup);
      if (!source) return 'damaged';
      const spot = file.hero.get(spotPart);
      if (spot.on === ARRIVES && spot.shape) {
        shelf.setItem(STOOD, JSON.stringify({ place: ARRIVES, at: spot.at, facing: spot.facing ?? 0 }));
        shelf.removeItem('spot');
      } else {
        const room = readStood(view(source))?.place ?? source[STAY] ?? '';
        shelf.setItem('spot', exitFrom(room)); shelf.removeItem(STOOD);
      }
      shelf.setItem(STAY, ARRIVES);
    }
    shelf.setItem(WORLD, NOW);
    return 'kept';
  } catch { return 'full'; }
}

/** Offered explicitly on a damaged save. Never restore over a playable or newer pair. */
export function canRestore(shelf: Shelf | null): boolean {
  if (!shelf) return false;
  try {
    const { file, future } = inspect(snapshot(shelf));
    return !future && file.isNew && !!original(shelf.getItem(BEFORE_WORLD) ?? '');
  } catch { return false; }
}
export function restoreWorld(shelf: Shelf | null): boolean {
  if (!shelf || !canRestore(shelf)) return false;
  try {
    const copy = original(shelf.getItem(BEFORE_WORLD) ?? '');
    if (!copy) return false;
    // Write the hero last. If interrupted earlier the original still exists and this can be retried.
    for (const key of [...WORLD_KEYS.filter(k => k !== HERO), HERO]) {
      if (copy[key] === undefined) shelf.removeItem(key); else shelf.setItem(key, copy[key]);
    }
    return true;
  } catch { return false; }
}

/** The title and opening frame both read this. Never ask for a floor under malformed coordinates. */
export function readStood(shelf: Shelf | null) {
  const saved = parsed(shelf?.getItem(STOOD)), p = bag(saved.at);
  const coord = (n: unknown): n is number => typeof n === 'number' && Math.abs(n) < 1e5;
  if (typeof saved.place !== 'string' || !coord(p.x) || !coord(p.y) || !coord(p.z)) return null;
  return { place: saved.place, at: { x: p.x, y: p.y, z: p.z }, facing: coord(saved.facing) ? saved.facing : 0, name: typeof saved.name === 'string' ? saved.name : undefined };
}
export function readHeard(shelf: Shelf | null): Record<string, string[]> {
  return Object.fromEntries(Object.entries(parsed(shelf?.getItem('heard'))).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, strings(v)]));
}

export type Panel = (close: (then?: () => void) => void) => () => void;
export interface Does { camera?: { note: string; open: () => void }; endPractice?: () => void; arc?: boolean; shelf: Shelf | null; here: string; /** what he wears and carries */ gear?: () => Page; resume: (held?: boolean) => void; /** out of the mission he is in, back to where he stood in the city */ leaves?: () => void; /** he can't get on where he is: on his feet at the nearest safe place. Only in the city */ unstuck?: () => void; /** how hard the fights are. It may change in the middle of one */ ease: () => EaseId; setEase: (id: EaseId) => void }
/** No list of missions or places, and no new game: it is one world. He travels by its map, and takes a mission up where its mark stands */
export const paused = (o: Does): Page => ({
  id: 'pause', title: 'Paused', han: '暫停', back: () => o.resume(false),
  rows: () => [
    { act: 'Go on', main: true, do: () => o.resume() },
    ...(o.endPractice ? [{ act: 'Back to smith', note: 'End train practice', do: () => { o.resume(); o.endPractice!(); } }] : []),
    ...(!o.endPractice && o.camera ? [{ act: 'Camera', note: o.camera.note, do: o.camera.open }] : []),
    ...(!o.endPractice && o.unstuck ? [{ act: 'Unstuck', note: 'Stand at the nearest safe place', do: () => { o.resume(); o.unstuck!(); } }] : []),
    ...(!o.endPractice && o.gear ? [{ go: 'Gear', note: 'What you wear and carry', open: o.gear }] : []),
    ...(!o.endPractice && o.unstuck ? wireRows() : []),
    ...(!o.endPractice && o.leaves ? [{ act: 'Leave the mission', note: 'Go on with it later at its mark', do: o.leaves }] : []),
    ...(!o.endPractice ? [{ go: 'Difficulty', note: NAMES[o.ease()], open: () => easePage(o.ease, o.setEase) }] : []),
    { go: 'Settings', open: () => settingsPage(o.arc) },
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
  private cover: (() => void) | null = null;
  /** A contact sheet needs a grid and a large print. Leave the paused
   * world, focus and scroll position in place underneath it. */
  async panel(load: Promise<Panel>): Promise<void> {
    const menu = this.menu;
    let show: Panel;
    try { show = await load; }
    catch {
      if (menu && menu === this.menu) menu.say('Could not open the camera. Please try again.');
      return;
    }
    if (!menu || this.menu !== menu || menu.page.id !== 'pause' || this.cover) return;
    menu.asleep = true;
    menu.root.inert = true;
    menu.root.style.visibility = 'hidden';
    this.cover = show(then => {
      if (menu !== this.menu) return;
      this.uncover();
      if (then) {
        this.resume();
        if (!this.menu) then();
      }
    });
  }
  private uncover(): void {
    if (!this.cover) return;
    this.cover();
    this.cover = null;
    if (!this.menu) return;
    this.menu.root.inert = false;
    this.menu.root.style.visibility = '';
    this.menu.asleep = false;
  }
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
  shuts(): void { this.uncover(); if (this.apart) this.apart = false; else if (this.menu) { this.menu.shut(); this.menu = null; this.says(false); } else return; this.quiet(false); }
  /** once a frame: a talk has buttons too (Log, Skip, what he answers). After it the mouse looks again, if it did before */
  talking(on: boolean): void { if (on && !this.talks && document.pointerLockElement) { this.talks = true; this.lets(); } else if (!on && this.talks) { this.talks = false; if (!this.over && !this.menu) this.input.lock(); } }
  /** `held`: the mouse looks again at once. Not after Escape, with which the browser would take it back. (One press of it gives the mouse back,
   *  which opens the pause, and may be heard as a key as well) */
  readonly resume = (held = true): void => {
    if (!this.menu || performance.now() - this.free < 300) return; this.uncover(); this.menu.shut(); this.menu = null; this.says(false); this.quiet(false);
    // (the button that chose "Go on" may still be down: known before the game listens again, so he does not jump, cut or look away)
    const { input } = this; input.update(input.now); input.letGo(); if (this.over) return; input.blocked = false; if (held) input.lock();
  };
}
