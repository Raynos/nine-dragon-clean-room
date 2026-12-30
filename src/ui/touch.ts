// The touch controls on the page: one layer that takes every finger, and discs of dark glass in a steel rim with a
// picture on each that show where things are. Where they lie and what a finger means is thumbs.ts.
import type { Input } from '../core/input';
import type { SkillId } from '../combat/skills';
import { deed, NAMED, type DeedId } from './icons';
import { onSettings, settings } from './settings';
import { ALWAYS, STICK_R, SPRINT_R, TechniqueGesture, Thumbs, thumbLayout, type Insets, type ThumbAction } from './thumbs';
import './touch.css';
import './skin.css';
import './techniques.css';

const NO_DISCS: readonly ThumbAction[] = [];
const NAMES: Record<ThumbAction, string> = {
  jump: 'Jump', dodge: 'Dodge', parry: 'Parry', grapple: 'Hook', attack: 'Cut', fire: 'Fire', aim: 'Sights', holster: 'Bow', nextMelee: 'Swap', nextRanged: 'Swap ranged', draw: 'Bow',
};

/** what the buttons are now (combat/kit.ts) */
interface TechniqueButton { id: SkillId; name: string; wait: number; count: string }
const ICON: Record<SkillId, DeedId> = { rise: 'swallow', reversal: 'gale', sweep: 'thunder', ultimate: 'dragon' };
export interface ThumbKit {
  shown: readonly ThumbAction[];
  names?: Partial<Record<ThumbAction, string>>;
  lit?: readonly ThumbAction[];
  skills?: readonly TechniqueButton[];
  /** the bow's disc is his skills' alone: a tap strikes the one that is on it, a hold or a slide picks another, and that one stays on it */
  arts?: boolean;
}

/** the safe area as the style sheet has it (--safe-*: the phone's own insets) */
export function safeArea(): Insets {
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
  let skills: readonly TechniqueButton[] = [], gesture: TechniqueGesture | null = null, arts = false, /** the skill on the disc itself */ main: SkillId = 'rise', pictured: SkillId | null = null;
  const wheel = (Object.keys(ICON) as SkillId[]).map((id) => {
    const el = disc('button technique');
    el.innerHTML = deed(ICON[id]) + '<i></i><b></b>';
    el.style.display = 'none';
    return { el, count: el.querySelector('b')! };
  });
  const label = disc('technique-name');
  label.style.display = 'none';
  // (what is there is the draw's to say: until then, nothing)
  for (const b of buttons) b.el.style.display = 'none';
  // Over the picture and under everything the page puts on it, so that a page's own button always gets its finger.
  // (Text that lies over the layer lets fingers through: pointer-events none, and auto on its buttons.)
  const picture = document.querySelector('body > canvas');
  if (picture) picture.after(layer); else document.body.prepend(layer);

  const thumbs = new Thumbs(input, thumbLayout(innerWidth, innerHeight, safeArea(), settings.left));
  const put = (el: HTMLElement, x: number, y: number, r: number) => {
    el.style.width = el.style.height = `${2 * r}px`;
    el.style.transform = `translate(${x - r}px, ${y - r}px)`;
  };
  let placed = '';
  const place = () => {
    const safe = safeArea(), w = innerWidth, h = innerHeight;
    const next = [w, h, safe.top, safe.right, safe.bottom, safe.left, settings.left].join(',');
    if (next === placed) return;
    if (placed && input.rangedMode) input.letGo();
    placed = next;
    gesture = null;
    thumbs.resize(thumbLayout(w, h, safe, settings.left));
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
    if (e.pointerType === 'mouse' || input.blocked) return;
    e.preventDefault();
    const b = thumbs.layout.buttons.holster;
    if (!gesture && skills.length && Math.hypot(e.clientX - b.x, e.clientY - b.y) <= b.r + 4) {
      gesture = new TechniqueGesture(e.pointerId, thumbs.layout, e.clientX, e.clientY, performance.now());
      return;
    }
    if (gesture?.open(performance.now())) return;
    thumbs.down(e.pointerId, e.clientX, e.clientY);
  });
  layer.addEventListener('pointermove', (e) => {
    if (gesture?.id === e.pointerId) gesture.move(e.clientX, e.clientY);
    else thumbs.move(e.pointerId, e.clientX, e.clientY);
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) addEventListener(end, (e) => {
    if (gesture?.id !== e.pointerId) return thumbs.up(e.pointerId, end !== 'pointerup');
    const hand = gesture;
    gesture = null;
    if (end !== 'pointerup' || input.blocked) return;
    hand.move(e.clientX, e.clientY);
    /* (a slow tap on the skills' disc is a tap; whoever wants none of them slides away from it) */ const taps = !hand.open(performance.now()) || arts && hand.home; if (taps && !arts) return input.tap('holster');
    const pick = taps ? skills.find((s) => s.id === main) ?? skills[0] : skills[hand.selected]; if (pick && !taps) main = pick.id;
    if (pick && pick.wait <= 0) input.tap(pick.id);
  });
  // When a menu or the system takes control, an old finger must lift before it can claim a new action.
  input.onLetGo = () => { gesture = null; thumbs.releaseAll(); };
  // Safari's own ideas for fingers: back from the edge, zoom, the long-press menu, text marks
  for (const ev of ['touchstart', 'touchmove', 'contextmenu'] as const) layer.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });

  return (marked, kit) => {
    const shown = input.finder ? NO_DISCS : kit?.shown ?? ALWAYS;
    if (shown !== thumbs.shown) thumbs.show(shown);
    if (!document.body.classList.contains('touch')) return;
    skills = shown.includes('holster') ? kit?.skills ?? [] : [];
    arts = !!kit?.arts && skills.length > 0; document.body.classList.toggle('arts', arts);
    if (!skills.length || input.blocked) gesture = null;
    const open = gesture?.open(performance.now()), pick = gesture?.selected ?? -1;
    for (let i = 0; i < wheel.length; i++) {
      const { el, count } = wheel[i], skill = skills[i];
      el.style.display = open && skill ? '' : 'none';
      if (!gesture || !open || !skill) continue;
      const d = gesture.discs[i];
      put(el, d.x, d.y, d.r);
      el.setAttribute('aria-label', skill.name);
      el.classList.toggle('on', pick === i && skill.wait <= 0);
      el.style.setProperty('--wait', String(skill.wait));
      count.textContent = skill.count;
    }
    label.style.display = open ? '' : 'none';
    if (open && gesture) {
      const d = gesture.discs[0];
      label.style.transform = `translate(calc(${d.x}px - 50%), ${d.y - 60}px)`;
      label.textContent = skills[pick]?.name ?? 'Slide to use';
    }
    put(ring, thumbs.base.x, thumbs.base.y, STICK_R);
    put(far, thumbs.base.x, thumbs.base.y, SPRINT_R);
    put(knob, thumbs.base.x + thumbs.knob.x, thumbs.base.y + thumbs.knob.y, 24);
    far.classList.toggle('on', thumbs.sprint);
    for (const { a, el } of buttons) {
      const there = shown.includes(a) && (!open || a === 'holster'), name = kit?.names?.[a] ?? NAMES[a];
      el.style.display = there ? '' : 'none';
      if (!there) continue;
      if (a === 'holster' && arts) {
        const s = skills.find((x) => x.id === main) ?? skills[0]!;
        if (pictured !== s.id) { pictured = s.id; el.dataset.name = s.name; el.setAttribute('aria-label', s.name); el.innerHTML = deed(ICON[s.id]) + '<i></i><b></b>'; }
        el.style.setProperty('--wait', String(s.wait)); el.querySelector('b')!.textContent = s.count;
      } else if (el.dataset.name !== name) {
        if (a === 'holster') pictured = null;
        el.dataset.name = name;
        el.setAttribute('aria-label', a === 'draw' ? name === 'Bow' ? 'Draw Arc' : 'Stow Arc' : name);
        el.innerHTML = deed(NAMED[name]);
      }
      el.classList.toggle('on', thumbs.uses(a) || !!kit?.lit?.includes(a) || (a === 'holster' && !!gesture));
      if (a === 'holster') {
        el.classList.toggle('technique', arts); el.classList.toggle('techniques', skills.length > (arts ? 1 : 0));
        el.classList.toggle('charged', skills.some((s) => s.id === 'ultimate' && s.wait === 0));
      }
      if (a === 'grapple') el.classList.toggle('ready', marked);
    }
  };
}
