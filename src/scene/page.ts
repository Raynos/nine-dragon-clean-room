// The scene's layer on the page: subtitles, the hold-to-skip button and the blink of black. It sits over the touch layer
// (ui/touch.ts), reads where the thumbs are and stays out of their way.
import { type Fingers, pressPicture } from '../play/button';
import type { Insets } from '../ui/thumbs';
import { onSettings, settings } from '../ui/settings';
import { SPRINT_R, thumbLayout } from '../ui/thumbs';
import type { Said, ScenePlayer } from './player';
import { subtitleBox, subtitles, type SubBox, type SubSize } from './subtitles';

/** held to skip, as the button (Escape lets go of the mouse, so it is not that) */
const SKIP_KEY = 'Enter';
const RING = 2 * Math.PI * 20;

const CSS = `
#scene { position: fixed; inset: 0; pointer-events: none; font-family: system-ui, sans-serif; color: #f6f2e8; }
#scene .dip { position: absolute; inset: 0; background: #000; opacity: 0; }
#scene .sub { position: absolute; left: 0; top: 0; box-sizing: border-box; padding: 6px 12px; text-align: center; line-height: 1.3; visibility: hidden; text-wrap: balance;
  background: rgba(10, 12, 15, 0.62); border-radius: 6px; text-shadow: 0 1px 2px #000; }
#scene .sub b { display: block; font-weight: 600; color: #ffcf8a; }
#scene .sub.street { font-style: italic; background: rgba(10, 12, 15, 0.45); }
#scene .skip { position: absolute; display: none; right: calc(var(--safe-right) + 12px); top: calc(var(--safe-top) + 12px); align-items: center; gap: 8px; height: 48px; padding: 0 14px 0 4px;
  font: 600 14px system-ui; color: #f6f2e8; background: rgba(10, 12, 15, 0.62); border: 0; border-radius: 24px; pointer-events: auto; touch-action: none; -webkit-tap-highlight-color: transparent; }
#scene .skip svg { width: 44px; height: 44px; transform: rotate(-90deg); fill: none; stroke-width: 3; }
#scene .name { position: absolute; left: calc(var(--safe-left) + 6vmin); right: calc(var(--safe-right) + 6vmin); bottom: 16%; opacity: 0; visibility: hidden; text-shadow: 0 2px 14px rgba(0,0,0,.7); }
#scene .name i { display: block; font: 700 clamp(30px, 9vmin, 84px)/1 "Hiragino Mincho ProN", "Songti TC", "Noto Serif CJK TC", serif; letter-spacing: .12em; color: #ffcf8a; }
#scene .name b { display: block; font: 700 clamp(26px, 6.4vmin, 60px)/1.1 system-ui, sans-serif; letter-spacing: .02em; }
#scene .name small { display: block; margin-top: 6px; font-size: clamp(14px, 2.4vmin, 20px); }
#scene .name.middle { bottom: auto; top: 50%; transform: translateY(-50%); text-align: center; }
#scene .name.middle i { font-size: clamp(72px, 25vmin, 240px); text-indent: .12em; }
#scene .name.middle b { margin-top: .5em; font-size: clamp(26px, 7.5vmin, 76px); letter-spacing: .22em; text-indent: .22em; }
#scene .asks { position: absolute; display: none; left: 0; right: 0; bottom: calc(var(--safe-bottom) + 13%); flex-direction: column; align-items: center; gap: 4px; }
/* (it lights up over a picture nobody is looking at the foot of) */
#scene .asks .ask-disc { pointer-events: auto; transform: scale(.7); transform-origin: bottom; box-shadow: 0 0 0 3px #ffcf8a, 0 0 38px 4px rgba(255, 207, 138, .6); }
/* (over the caption, which may still stand there: two lines of it on an upright phone) */
@media (orientation: portrait) { #scene .asks { bottom: calc(var(--safe-bottom) + 18%); } }
#scene .asks i { width: 96px; height: 4px; border-radius: 2px; background: rgba(10, 12, 15, .6); overflow: hidden; }
#scene .asks i::after { content: ''; display: block; height: 100%; background: #f6f2e8; transform-origin: left; transform: scaleX(var(--left, 1)); }
.scene-framed:not(.scene-live) #touch { opacity: 0; }
`;

export interface ScenePage { draw(dt: number): void; readonly box: SubBox }

/** what this layer needs of the scenes; NO_SCENES for a page that has none, only a street that talks */
export type Scenes = Pick<ScenePlayer, 'said' | 'hold' | 'main' | 'framed' | 'dark' | 'subsTop' | 'title' | 'asks' | 'skips' | 'given'>;
export const NO_SCENES: Scenes = { said: () => [], hold: () => 0, main: null, framed: false, dark: 0, subsTop: 0, title: null, asks: null, skips: false, given: false };

/** `also`: what is said outside the scenes (Town.said) */
export function scenePage(scenes: Scenes, also: () => readonly Said[] = () => [], fingers: Fingers = { name: (b) => b, down: () => {}, up: () => {} }): ScenePage {
  const style = document.createElement('style'), layer = document.createElement('div');
  style.textContent = CSS;
  layer.id = 'scene';
  layer.innerHTML = `<div class="dip"></div><div class="name"><i lang="zh-Hant"></i><b></b><small></small></div><div class="asks"><i></i></div><div class="sub" aria-live="polite"><b></b><span></span></div>
    <button class="skip" type="button"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" stroke="rgba(246,242,232,.3)"/><circle class="done" cx="24" cy="24" r="20" stroke="#ffcf8a" stroke-dasharray="${RING}" stroke-dashoffset="${RING}"/></svg><span></span></button>`;
  document.head.append(style);
  document.body.append(layer);
  const get = <T extends Element>(q: string) => layer.querySelector(q) as T;
  const dip = get<HTMLElement>('.dip'), sub = get<HTMLElement>('.sub'), who = get<HTMLElement>('.sub b'), text = get<HTMLElement>('.sub span'), skip = get<HTMLButtonElement>('.skip'), done = get<SVGCircleElement>('.done'), say = get<HTMLElement>('.skip span');

  const name = get<HTMLElement>('.name'), [han, big, note] = [get<HTMLElement>('.name i'), get<HTMLElement>('.name b'), get<HTMLElement>('.name small')], asks = get<HTMLElement>('.asks'), press = pressPicture(fingers);
  let lit = false, shown = 0;
  asks.prepend(press.el);
  asks.addEventListener('pointerdown', (e) => e.stopPropagation());

  let size: SubSize = 'normal', mute = false, box!: SubBox, finger: number | null = null, key = false, was = '', black = -1, ring = -1;
  let framed = false;
  const place = () => {
    framed = scenes.framed;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;padding:var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left)';
    document.body.append(probe);
    const p = getComputedStyle(probe), px = (v: string) => parseFloat(v) || 0;
    const safe: Insets = { top: px(p.paddingTop), right: px(p.paddingRight), bottom: px(p.paddingBottom), left: px(p.paddingLeft) };
    probe.remove();
    box = subtitleBox(innerWidth, innerHeight, safe, thumbLayout(innerWidth, innerHeight, safe, settings.left), SPRINT_R, size);
    // The thumb controls leave the screen during a framed shot. Use the
    // space below the actors instead of printing dialogue over their faces.
    if (framed && innerHeight > innerWidth) box.bottom = innerHeight - Math.max(innerHeight * .077, safe.bottom + 18);
    scenes.subsTop = 1 - (2 * (box.bottom - box.h)) / innerHeight;
    Object.assign(sub.style, { fontSize: `${box.px}px`, maxWidth: `${box.w}px`, left: `${box.x + box.w / 2}px`, top: `${box.bottom}px`, transform: 'translate(-50%, -100%)', width: 'max-content' });
    who.style.fontSize = `${box.namePx}px`;
    was = '';
  };
  onSettings((s) => { size = s.captions === 'large' ? 'large' : 'normal'; mute = s.captions === 'off'; place(); });
  addEventListener('resize', place);
  addEventListener('orientationchange', () => setTimeout(place, 300));

  skip.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); finger = e.pointerId; });
  for (const end of ['pointerup', 'pointercancel'] as const) addEventListener(end, (e) => { if (e.pointerId === finger) finger = null; });
  for (const ev of ['touchstart', 'contextmenu'] as const) skip.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  addEventListener('keydown', (e) => { if (e.code === SKIP_KEY && scenes.main) { key = true; e.preventDefault(); } });
  addEventListener('keyup', (e) => { if (e.code === SKIP_KEY) key = false; });
  const letGo = () => { finger = null; key = false; };
  addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', letGo);

  return {
    get box() { return box; },
    draw(dt) {
      if (framed !== scenes.framed) place();
      const held = scenes.hold(finger !== null || key, dt), main = scenes.main;
      document.body.classList.toggle('scene-framed', scenes.framed);
      skip.style.display = main && scenes.skips ? 'flex' : 'none';
      if (!main) finger = null;
      const by = document.body.dataset.skipWith, label = !by && document.body.classList.contains('touch') ? 'Hold to skip' : `Hold ${by ?? 'Enter'} to skip`; // (menu/watch.ts says when it is a gamepad)
      if (say.textContent !== label) say.textContent = label;
      if (held !== ring) done.style.strokeDashoffset = String(RING * (1 - (ring = held)));
      document.body.classList.toggle('scene-live', scenes.given);
      const card = scenes.title, wants = scenes.asks;
      if ((card?.k ?? 0) !== shown) {
        name.style.visibility = card ? 'visible' : 'hidden'; name.style.opacity = String((shown = card?.k ?? 0));
        if (card && big.textContent !== card.name) { han.textContent = card.han ?? ''; big.textContent = card.name; note.textContent = card.note ?? ''; name.classList.toggle('middle', !!card.middle); }
      }
      if (wants || lit) {
        // (how long it stays lit, under it: the disc itself shows how far he is)
        if (lit !== !!wants) asks.style.display = (lit = !!wants) ? 'flex' : 'none';
        asks.style.setProperty('--left', String(wants ? 1 - wants.k : 0));
        press.draw(wants?.a ?? null, wants?.heard.splice(0) ?? [], document.body.classList.contains('touch'));
      }
      if (scenes.dark !== black) dip.style.opacity = String((black = scenes.dark));
      const now = mute ? undefined : subtitles([...scenes.said(), ...also()], box.across)[0], id = now ? `${now.id}|${now.text}` : '';
      if (id === was) return;
      was = id;
      sub.style.visibility = now ? 'visible' : 'hidden';
      if (!now) return;
      who.textContent = now.name; text.textContent = now.text;
      sub.classList.toggle('street', now.street);
    },
  };
}
