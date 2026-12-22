// A scene watched again, over the menu it was chosen in: the scenes' own page (pages/film/) in a frame, until the scene is over,
// skipped or left. The menu lies still behind it, on the row he pressed. Held Enter, a held A or a held finger skips, as in the
// game; Escape, B or "Back" leaves at once.
import { okName, PadReader, type PadLike } from './pad';

// (a scene has a film when it has a file there: no list here names one)
const FILMS = new Set(Object.keys(import.meta.glob('../film/scenes/*.ts')).map((p) => p.split('/').at(-1)!.slice(0, -3)));
export const hasFilm = (id: string): boolean => FILMS.has(id);

const CSS = `
.watch { position: fixed; inset: 0; z-index: 70; background: #000; }
.watch iframe { display: block; width: 100%; height: 100%; border: 0; }
.watch button { position: absolute; left: calc(env(safe-area-inset-left, 0px) + 12px); top: calc(env(safe-area-inset-top, 0px) + 12px); min-width: 72px; min-height: 48px; padding: 0 16px; font: 600 16px system-ui, sans-serif; color: #f3eee3; background: #0b0f14d9; border: 1px solid #ffffff40; border-radius: 3px; touch-action: manipulation; }
.watch p { position: absolute; left: 0; right: 0; top: 45%; margin: 0; text-align: center; font: 18px system-ui, sans-serif; color: #b9b6ac; }`;
/** what the scenes' page says of itself */
interface Film { scenes: { main: unknown } }
/** it must have begun by then (s) */
const SOON = 45;

/** `page`: where the scenes' page is. `over`: he is back; false when it could not be shown */
export function watchFilm(id: string, page: URL, over: (shown: boolean) => void, home: HTMLElement = document.body): { shut(): void } {
  const root = document.createElement('div'), style = document.createElement('style'), frame = document.createElement('iframe'), back = document.createElement('button'), wait = document.createElement('p');
  root.className = 'watch'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Scene');
  style.textContent = CSS; wait.textContent = 'One moment'; back.type = 'button'; back.textContent = 'Back';
  const url = new URL(page); url.searchParams.set('scene', id); url.searchParams.set('bare', '1');
  if (matchMedia('(pointer: coarse)').matches) url.searchParams.set('touch', '1');
  frame.allow = 'autoplay; gamepad; fullscreen'; frame.src = url.href;
  root.append(style, frame, wait, back); home.append(root);

  const pad = new PadReader(), since = performance.now();
  let begun = false, skipping = false, open = true, heard: Window | null = null;
  const end = (shown: boolean): void => { if (!open) return; open = false; removeEventListener('keydown', key, true); removeEventListener('keyup', key, true); root.remove(); requestAnimationFrame(() => requestAnimationFrame(() => over(shown))); }; // (two pictures later: the press that left the scene is not to leave the menu's page as well)
  /** what the scene's own button says he has to hold: Enter, unless he has a gamepad in his hands */
  const named = (button: string | null): void => { const body = frame.contentDocument?.body; if (body) { if (button) body.dataset.skipWith = button; else delete body.dataset.skipWith; } };
  // (whoever has the keyboard, this page or the one in the frame: the scene hears Enter, and Escape leaves)
  const key = (e: KeyboardEvent): void => {
    if (e.isTrusted) named(null);
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown' && !e.repeat) end(true); return; }
    if (e.currentTarget === window) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Enter' && !e.repeat) skip(e.type === 'keydown'); }
  };
  const skip = (down: boolean): void => { const w = frame.contentWindow as (Window & typeof globalThis) | null; if (w && down !== skipping) { skipping = down; w.dispatchEvent(new w.KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'Enter', bubbles: true, cancelable: true })); } };
  back.onclick = () => end(true);
  addEventListener('keydown', key, true); addEventListener('keyup', key, true);

  const pads = (): readonly (PadLike | null)[] => (navigator.getGamepads?.() as readonly (PadLike | null)[]) ?? [], inHand = (): string | null => { const p = pads().find((x) => x?.buttons.some((b) => b.pressed)); return p ? okName(p.id) : null; };
  // (the press that chose the scene may be over before the next picture)
  let padded = false, held = inHand();
  const look = (): void => {
    if (!open) return;
    const w = frame.contentWindow as (Window & { film?: Film }) | null, now = performance.now();
    if (w?.film && heard !== w) { heard = w; w.addEventListener('keydown', key, true); w.addEventListener('keyup', key, true); w.focus(); }
    const words = pad.read(pads(), now / 1000);
    held = inHand() ?? held;
    if (held && w?.film) { named(held); held = null; }
    if (words.includes('back')) return end(true);
    const main = !!w?.film?.scenes.main;
    if (main && !begun) { begun = true; wait.remove(); }
    if (begun) { if (!main) return end(true); if (words.includes('ok')) skip(true); else if (skipping && !pad.ok && padded) skip(false); padded = pad.ok; }
    else if (w?.document.body?.dataset.ready?.startsWith('error') || now - since > SOON * 1000) return end(false);
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  return { shut: () => end(true) };
}
