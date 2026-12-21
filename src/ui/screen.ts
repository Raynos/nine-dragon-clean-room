// One frame for every full screen of the game: the map, the character, the bag, the skills, the log, the settings. A screen says its
// name, its icon and its key, and fills an empty sheet each time it is shown; the frame has the tabs, the way out, the
// keys, and stops the game behind it. Its looks, and the colours and fonts for anything in the same skin, are screen.css.
import { keyName, type Deed } from '../core/keys';
import { arrows } from './menu';
import { settings } from './settings';
import './screen.css';

export type ScreenId = 'map' | 'character' | 'bag' | 'skills' | 'log' | 'settings' | 'radio' | 'board' | 'xiangqi';
/** in this order on the frame, whoever comes first */
const ORDER: readonly ScreenId[] = ['map', 'character', 'bag', 'skills', 'log', 'settings'];

export interface Screen {
  readonly id: ScreenId;
  /** one short word: it stands under the icon */
  readonly name: string;
  readonly zh: string;
  /** what is inside an <svg viewBox="0 0 24 24">, drawn in lines (screen.css has the stroke) */
  readonly icon: string;
  /** the deed whose key opens it, and closes it again */
  readonly key?: Deed;
  /** each time it is shown, with an empty sheet that scrolls by itself */
  open(body: HTMLElement, page?: string): void;
  /** it is left, for another tab or for the game */
  close?(): void;
  /** a key while it is shown: true when the screen has used it. Up and down go through its buttons otherwise */
  press?(e: KeyboardEvent): boolean;
}

/** what the frame asks of the game */
export interface Behind {
  /** not in a scene, a talk, or over the end card */
  may(): boolean;
  /** stop, and let go of all keys and the mouse; or go on */
  hold(on: boolean): void;
}

const screens = new Map<ScreenId, Screen>();
let behind: Behind = { may: () => true, hold: () => {} };
/** when it was opened */
let since = 0;
let root: HTMLDialogElement | null = null, now: Screen | null = null, last: ScreenId | null = null, from: HTMLElement | null = null;

export function addScreen(s: Screen): void { screens.set(s.id, s); if (root) tabs(); }
export function screensOver(game: Behind): void { behind = game; }
/** which one is shown */
export const screenOn = (): ScreenId | null => now?.id ?? null;

const listed = (): Screen[] => ORDER.flatMap((id) => screens.get(id) ?? []);
function tabs(): void {
  root!.querySelector('nav')!.innerHTML = listed().map((s) => `<button role="tab" data-tab="${s.id}" aria-selected="${s === now}"><svg viewBox="0 0 24 24" aria-hidden="true">${s.icon}</svg><span>${s.name}</span>${s.key && !document.body.classList.contains('touch') ? `<kbd>${keyName(settings.keys[s.key])}</kbd>` : ''}</button>`).join('');
}
function show(s: Screen, page?: string): void {
  now?.close?.();
  now = s;
  // Activities at a physical socket cannot be reopened from the pause menu.
  if (ORDER.includes(s.id)) last = s.id;
  root!.classList.toggle('local', !ORDER.includes(s.id));
  const body = document.createElement('div');
  body.className = `body ${s.id}`;
  body.setAttribute('role', 'tabpanel');
  root!.querySelector('.body')!.replaceWith(body);
  root!.setAttribute('aria-label', s.name);
  root!.querySelector('h2')!.innerHTML = `${s.name} <b lang="zh-Hant">${s.zh}</b>`;
  tabs();
  s.open(body, page);
}

/** Opens the frame at this screen, or at the one it was last on; while it is open, goes to that tab. False when it may not */
export function openScreen(id?: ScreenId, page?: string): boolean {
  const s = screens.get(id ?? last ?? ORDER[0]) ?? listed()[0];
  if (!s) return false;
  if (root) { if (s !== now || page) show(s, page); return true; }
  if (!behind.may()) return false;
  from = document.activeElement as HTMLElement | null;
  root = document.createElement('dialog');
  root.id = 'screen';
  root.innerHTML = '<header><h2></h2><button class="shut" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header><nav role="tablist"></nav><div class="body"></div>';
  root.addEventListener('click', (e) => {
    const on = (e.target as Element).closest<HTMLElement>('nav [data-tab], .shut');
    if (on) { if (on.dataset.tab) openScreen(on.dataset.tab as ScreenId); else closeScreen(); }
  });
  // (Escape is heard as a key, once, in `heard`; a browser that shuts the dialog by itself is followed)
  root.addEventListener('cancel', (e) => e.preventDefault());
  // (told a moment late: by then another may be open)
  const it = root;
  it.addEventListener('close', () => { if (root === it) closeScreen(); });
  document.body.append(root);
  since = performance.now();
  behind.hold(true);
  root.showModal();
  show(s, page);
  if (document.body.classList.contains('touch')) (document.activeElement as HTMLElement | null)?.blur(); else root.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true });
  return true;
}
export function closeScreen(): void {
  if (!root) return;
  const it = root;
  now?.close?.();
  root = null; now = null;
  if (it.open) it.close();
  it.remove();
  from?.focus({ preventScroll: true });
  behind.hold(false);
}

function heard(e: KeyboardEvent): void {
  // (the settings sheet lies over the frame, and hears its own)
  if (document.getElementById('settings') || !document.body.classList.contains('playing')) return;
  const s = e.metaKey || e.ctrlKey || e.altKey ? undefined : listed().find((x) => x.key && settings.keys[x.key] === e.code);
  if (!root) { if (s && !e.repeat && openScreen(s.id)) { e.preventDefault(); e.stopPropagation(); } return; }
  // (the game behind hears none of it)
  e.stopPropagation();
  if (e.target instanceof HTMLSelectElement && e.code !== 'Escape') return;
  if (now?.press?.(e)) { e.preventDefault(); return; }
  const out = e.code === 'Escape' || e.code === settings.keys.pause || (!!s && s === now);
  if (!out && !s) { arrows(root, e); return; }
  e.preventDefault();
  // (Escape lets go of the mouse first, and that opens it: the same press is not to shut it again)
  if (e.repeat || (e.code === 'Escape' && performance.now() - since < 300)) return;
  if (out) closeScreen(); else openScreen(s!.id);
}
if (typeof addEventListener === 'function') addEventListener('keydown', heard, true);
