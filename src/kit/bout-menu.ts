// The menus over a real fight (rows T6 and P18), for whoever opens a room with ?menu (bout-page.ts): easy, normal or hard is
// chosen before it begins, and the pause changes it in the middle of a blow. The fight stands still behind either.
import { EASE } from '../combat/ease';
import type { Fight } from '../combat/fight';
import type { Input } from '../core/input';
import { apart } from '../life/shelf';
import { Menu } from '../menu/menu';
import type { Page } from '../menu/data';
import { easeRows } from '../menu/pages/ease';
import { pause } from '../menu/pages/pause';
import { holdEase } from '../zone/ease';
import personPart from '../zone/parts/person';
import type { Shelf } from '../zone/saves';
import { City, Visit } from '../zone/visit';

export interface BoutMenu { /** once a frame: true while a menu is up, and the fight has to stand still */ holds(): boolean }
/** gone with the page: for a room that brings a level of its own */
function memory(): Shelf { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; }

export async function boutMenu(fight: Fight, input: Input): Promise<BoutMenu> {
  const own = fight.ease !== EASE.normal, shelf = own ? memory() : await apart('bout'), visit = new Visit(new City(shelf), shelf);
  if (own) visit.ease = fight.ease.id;
  visit.file.hero.get(personPart).level = fight.fighter.level;
  holdEase(fight, visit);

  let menu: Menu | null = null, unlocked = -Infinity;
  const shut = (): void => {
    // (one press of Escape lets go of the mouse, which opens the pause, and may be heard as a key as well)
    if (!menu || performance.now() - unlocked < 300) return;
    menu.shut(); menu = null; visit.keep();
    // (the button that chose "Go on" may still be down. It is known before the fight listens again, and nothing pressed or
    // turned in the menu is left over: he does not jump, cut or look away)
    input.update(input.now); input.letGo(); input.blocked = false; input.lock();
  };
  const open = (page: Page): void => {
    if (menu) return;
    input.blocked = true;
    if (document.pointerLockElement) document.exitPointerLock();
    menu = new Menu(page, { look: 'pause', leave: shut });
  };
  const stop = (): void => open(pause({ visit, resume: shut, leave: () => { visit.keep(); location.reload(); }, watch: () => {}, kept: () => visit.keep() }));

  // a thumb has no key for it here
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = 'Pause'; button.onclick = stop;
  document.querySelector('nav')?.append(button);
  let locked = false;
  document.addEventListener('pointerlockchange', () => { const was = locked; locked = !!document.pointerLockElement; if (was && !locked && !menu) { unlocked = performance.now(); stop(); } });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && !e.repeat) stop(); });

  open({ id: 'begin', title: 'Before the fight', first: true, rows: () => [{ act: 'Begin', main: true, do: shut }, ...easeRows(() => visit.ease, (id) => { visit.ease = id; })] });
  return { holds() { if (!menu && input.consumeUi('menu')) stop(); if (menu) input.update(input.now); return !!menu; } };
}
