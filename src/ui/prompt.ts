// What there is to do here, now: "Pick up", "Hold: Turn the damper". One of these serves every page. On keys and on a
// gamepad it names what to press. On glass it is the button itself, over the thumb's discs, on the side of the thumb
// that is not on the stick. A finger on it is the action: down until it lifts, so a hold is a hold.
import type { Action, Input } from '../core/input';
import { press } from '../core/sheet';
import { settings } from './settings';
import { thumbLayout, type ThumbLayout } from './thumbs';
import { safeArea } from './touch';
import './prompt.css';

/** something offered now. `hold`: it is held this long (s), and `far` is how far it is, 0 to 1 */
export interface Prompt { press: Action; text: string; hold?: number; far?: number }

/** Where it lies on glass, in px from the edges: over every disc, and clear of the place where a thumb takes the stick */
export function promptPlace(w: number, h: number, l: ThumbLayout): { side: number; bottom: number; wide: number } {
  const discs = Object.values(l.buttons), side = Math.min(...discs.map((b) => (l.left ? b.x : w - b.x) - b.r));
  return { side, bottom: h - Math.min(...discs.map((b) => b.y - b.r)) + 14, wide: Math.min(w > h ? 260 : 152, (l.left ? l.stickZone.x0 : w - l.stickZone.x1) - side - 8) };
}

type Presses = Pick<Input, 'set' | 'device'>;

/** A finger on `el` is the action until it lifts, or until something else is offered under it. */
export function pressable(el: HTMLElement, input: Presses): { on(a: Action | null): void; readonly held: boolean } {
  let now: Action | null = null, held: Action | null = null, finger = -1;
  const drop = (): void => { if (held) input.set(held, false); held = null; finger = -1; };
  el.addEventListener('pointerdown', (e) => {
    if (!now || held || (e.pointerType === 'mouse' && e.button)) return;
    e.preventDefault(); e.stopPropagation();
    if (e.pointerType === 'touch') input.device = 'touch';
    held = now; finger = e.pointerId;
    input.set(held, true);
  });
  // (on the window: a button that goes away under a finger hears no more of it)
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) addEventListener(end, (e) => { if (e.pointerId === finger) drop(); });
  for (const ev of ['touchstart', 'contextmenu'] as const) el.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  return { on(a) { if (held && a !== held) drop(); now = a; }, get held() { return held !== null; } };
}

/** Call what comes back once a frame with what is offered, or null. */
export function promptOn(input: Presses): (p: Prompt | null | undefined) => void {
  const el = document.createElement('button'), key = document.createElement('kbd'), says = document.createElement('span'), bar = document.createElement('i');
  el.id = 'prompt'; el.type = 'button'; el.hidden = true; el.tabIndex = -1;
  el.append(key, says, bar);
  document.body.append(el);
  const finger = pressable(el, input);
  let placed = '';
  const place = (): void => {
    const to = `${innerWidth} ${innerHeight} ${settings.left}`;
    if (to === placed) return;
    placed = to;
    const at = promptPlace(innerWidth, innerHeight, thumbLayout(innerWidth, innerHeight, safeArea(), settings.left));
    el.style.setProperty('--side', `${at.side}px`); el.style.setProperty('--bottom', `${at.bottom}px`); el.style.setProperty('--wide', `${at.wide}px`);
    el.classList.toggle('left', settings.left);
  };
  // (iOS names the new insets a moment after it turns)
  addEventListener('orientationchange', () => setTimeout(() => { placed = ''; }, 300));
  return (p) => {
    finger.on(p?.press ?? null);
    el.hidden = !p;
    if (!p) { el.style.width = el.style.height = ''; return; }
    const glass = document.body.classList.contains('touch') && input.device !== 'gamepad';
    el.classList.toggle('glass', glass);
    // under a finger it stays where it is and as large as it is, whatever it says now
    if (!finger.held) { el.style.width = el.style.height = ''; if (glass) place(); }
    else if (!el.style.width) { const b = el.getBoundingClientRect(); el.style.width = `${b.width}px`; el.style.height = `${b.height}px`; }
    el.classList.toggle('down', finger.held);
    const cap = glass ? '' : press(p.press, input.device === 'gamepad' ? 'gamepad' : 'desktop', settings.keys).caps.join(' '), text = `${p.hold ? 'Hold: ' : ''}${p.text}`;
    key.hidden = glass;
    if (key.textContent !== cap) key.textContent = cap;
    if (says.textContent !== text) says.textContent = text;
    bar.style.transform = `scaleX(${p.hold ? Math.min(1, p.far ?? 0) : 0})`;
  };
}
