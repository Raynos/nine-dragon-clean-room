// The touch controls on the page: one layer that takes every finger, and discs of dark glass in a steel rim with a
// picture on each that show where things are. Where they lie and what a finger means is thumbs.ts.
import type { Input } from '../core/input';
import { deed, type DeedId } from './icons';
import { onSettings, settings } from './settings';
import { ALWAYS, STICK_R, SPRINT_R, Thumbs, thumbLayout, type Insets, type ThumbAction } from './thumbs';
import './skin.css';

const NAMES: Record<ThumbAction, string> = {
  jump: 'Jump', dodge: 'Dodge', grapple: 'Hook', attack: 'Cut', fire: 'Fire', aim: 'Sights', holster: 'Bow', nextMelee: 'Swap',
};
const PICTURE: Record<string, DeedId> = { Jump: 'jump', Dodge: 'dodge', Hook: 'grapple', Cut: 'cut', Fire: 'fire', Sights: 'aim', Bow: 'bow', Blade: 'blade', Swap: 'swap' };

/** what the buttons are now (combat/kit.ts) */
export interface ThumbKit { shown: readonly ThumbAction[]; names?: Partial<Record<ThumbAction, string>>; lit?: readonly ThumbAction[] }

/** the safe area as the style sheet has it (--safe-*: the phone's own insets) */
function safeArea(): Insets {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;padding:var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left)';
  document.body.append(probe);
  const s = getComputedStyle(probe), px = (v: string) => parseFloat(v) || 0;
  const out = { top: px(s.paddingTop), right: px(s.paddingRight), bottom: px(s.paddingBottom), left: px(s.paddingLeft) };
  probe.remove();
  return out;
}

/**
 * Builds the layer. `show`: from the start (a touch screen); else the first finger brings it up.
 * Returns the draw: call it once a frame with whether an anchor is marked, and in a fight which buttons are
 * there (else the three), what they are called now, and which of them are lit.
 */
export function touchControls(input: Input, show: boolean): (marked: boolean, kit?: ThumbKit) => void {
  const layer = document.createElement('div');
  layer.id = 'touch';
  const disc = (cls: string, text = '') => {
    const el = document.createElement('div');
    el.className = cls; el.textContent = text;
    layer.append(el);
    return el;
  };
  const ring = disc('ring'), far = disc('ring far'), knob = disc('knob');
  const buttons = (Object.keys(NAMES) as ThumbAction[]).map((a) => ({ a, el: disc(`button ${a}`) }));
  // (what is there is the draw's to say: until then, nothing)
  for (const b of buttons) b.el.style.display = 'none';
  document.body.append(layer);

  const layout = () => thumbLayout(innerWidth, innerHeight, safeArea(), settings.left);
  const thumbs = new Thumbs(input, layout());
  const put = (el: HTMLElement, x: number, y: number, r: number) => {
    el.style.width = el.style.height = `${2 * r}px`;
    el.style.transform = `translate(${x - r}px, ${y - r}px)`;
  };
  const place = () => {
    thumbs.resize(layout());
    for (const { a, el } of buttons) { const b = thumbs.layout.buttons[a]; put(el, b.x, b.y, b.r); }
  };
  let hand = settings.left;
  place();
  onSettings((s) => { document.body.classList.toggle('left', s.left); if (s.left !== hand) { hand = s.left; place(); } });
  addEventListener('resize', place);
  // (iOS names the new insets a moment after it turns)
  addEventListener('orientationchange', () => setTimeout(place, 300));

  const on = () => document.body.classList.add('touch');
  if (show) on();
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { input.device = 'touch'; on(); } }, true);

  // A finger belongs to the element it landed on until it lifts, so the layer hears all of it. No explicit
  // capture: touch has its own, and iOS throws when asked for a finger that has just gone.
  layer.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    thumbs.down(e.pointerId, e.clientX, e.clientY);
  });
  layer.addEventListener('pointermove', (e) => thumbs.move(e.pointerId, e.clientX, e.clientY));
  for (const end of ['pointerup', 'pointercancel'] as const) addEventListener(end, (e) => thumbs.up(e.pointerId));
  // a finger the page never sees lift (a call, the app switcher) must not stay down
  addEventListener('blur', () => thumbs.releaseAll());
  document.addEventListener('visibilitychange', () => thumbs.releaseAll());
  // Safari's own ideas for fingers: back from the edge, zoom, the long-press menu, text marks
  for (const ev of ['touchstart', 'touchmove', 'contextmenu'] as const) layer.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });

  return (marked, kit) => {
    const shown = kit?.shown ?? ALWAYS;
    if (shown !== thumbs.shown) thumbs.show(shown);
    if (!document.body.classList.contains('touch')) return;
    put(ring, thumbs.base.x, thumbs.base.y, STICK_R);
    put(far, thumbs.base.x, thumbs.base.y, SPRINT_R);
    put(knob, thumbs.base.x + thumbs.knob.x, thumbs.base.y + thumbs.knob.y, 24);
    far.classList.toggle('on', thumbs.sprint);
    for (const { a, el } of buttons) {
      const there = shown.includes(a), name = kit?.names?.[a] ?? NAMES[a];
      el.style.display = there ? '' : 'none';
      if (!there) continue;
      if (el.dataset.name !== name) { el.dataset.name = name; el.setAttribute('aria-label', name); el.innerHTML = deed(PICTURE[name]); }
      el.classList.toggle('on', thumbs.uses(a) || !!kit?.lit?.includes(a));
      if (a === 'grapple') el.classList.toggle('ready', marked);
    }
  };
}
