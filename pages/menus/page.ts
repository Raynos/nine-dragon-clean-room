// The menus over a still picture: title, three saves, and the pause with a hero who has been about a little.
//   ?sample   the first place holds a hero of level 4 with gear, quests, lessons and scenes. Nothing is really saved
//   ?walk     presses its own way through every page by keyboard, then gamepad, then touch, and says what did not work
import dusk from '../../docs/mockups/both-hands/scenes/05-whole-city-at-dusk-approved.jpg?url';
import street from '../../docs/mockups/both-hands/scenes/01-stuck-in-the-middle-approved.jpg?url';
import { Menu } from '../../src/menu/menu';
import { pause } from '../../src/menu/pages/pause';
import { title } from '../../src/menu/pages/title';
import { playing } from '../../src/menu/slots';
import { watchFilm } from '../../src/menu/watch';
import type { EaseId } from '../../src/combat/ease';
import { browser, type Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { sample } from './sample';
import { walk } from './walk';

const ask = new URLSearchParams(location.search), $ = (id: string): HTMLElement => document.getElementById(id)!;
/** a shelf that is gone with the page, so that trying things out never touches a real save */
function memory(): Shelf { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; }
const shelf = ask.has('sample') || ask.has('walk') ? memory() : await browser();
if (ask.has('sample') || ask.has('walk')) sample(shelf!);

let menu: Menu | null = null, visit: Visit | null = null;
const shut = (): void => { menu?.shut(); menu = null; };
export const now = (): Menu | null => menu;

function toTitle(): void {
  shut();
  visit = null;
  $('place').style.backgroundImage = `url(${dusk})`;
  $('game').hidden = true;
  menu = new Menu(title({ shelf, play }), { look: 'title' });
}
function play(slot: string, ease?: EaseId): void {
  shut();
  visit = new Visit(new City(shelf), shelf, slot);
  if (visit.file.isNew) visit.quests.start('m1');
  if (ease) visit.ease = ease;
  playing(shelf, slot);
  visit.keep();
  $('place').style.backgroundImage = `url(${street})`;
  $('game').hidden = false;
}
/** the scene, over the menu; then the menu again, on the row he pressed */
function watch(id: string): void {
  const m = menu;
  if (!m) return;
  m.asleep = true;
  watchFilm(id, new URL('../film/', location.href), (shown) => { m.asleep = false; if (!shown) m.say('This scene could not be shown.'); });
}
function stop(): void {
  if (menu || !visit) return;
  const v = visit;
  menu = new Menu(pause({ visit: v, resume: shut, leave: () => { v.keep(); toTitle(); }, watch, kept: () => v.keep() }), { look: 'pause' });
}
$('stop').onclick = stop;
addEventListener('keydown', (e) => { if (!menu && !e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) stop(); });
let start = false;
const poll = (): void => { const down = !!navigator.getGamepads?.().some((p) => p?.buttons[9]?.pressed); if (down && !start) stop(); start = down; requestAnimationFrame(poll); };
poll();
toTitle();
if (ask.has('walk')) void walk({ now, stop, toTitle, out: $('walk'), only: ask.get('walk') });
