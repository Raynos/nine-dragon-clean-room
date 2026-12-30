// What the player may set, from the title and from the pause: kept at once, used at once. What each one does is said
// where it is used (`onSettings`); this holds the numbers, checks what was kept, and draws the sheet.
import { askBoard, DEEDS, keyName, readKeys, rebind, taken, USUAL, type Deed, type Keys } from '../core/keys';
import { arrows } from './menu';
import './screen.css';
import './settings.css';

const KEY = 'nine-dragon.v2.settings';

export interface Settings {
  /** 0 to 1, each */
  master: number; speech: number; sfx: number; ambience: number; music: number;
  /** times the camera's own speed */
  turn: number; invert: boolean;
  shake: number; vibration: number;
  /** what is said is written too. What waits for an answer always is */
  captions: 'off' | 'on' | 'large';
  /** the stick under the right thumb, the buttons under the left */
  left: boolean;
  /** the small map beside the pause (mini.ts) */
  mini: boolean;
  /** show health and breath even when both are full and he is safe */
  meters: boolean;
  /** pictures a second, at the top of the screen (fps.ts) */
  fps: boolean;
  keys: Keys;
  /** 'auto': by the device. Read once, at the next start (main.ts) */
  picture: 'auto' | 'phone' | 'desktop';
}
export const DEFAULTS: Settings = { master: 1, speech: 1, sfx: 1, ambience: 1, music: 1, turn: 1, invert: false, shake: 1, vibration: 1, captions: 'on', left: false, mini: true, meters: false, fps: false, keys: USUAL, picture: 'auto' };
const usual = (): Settings => ({ ...DEFAULTS, keys: { ...USUAL } });

type Slide = 'master' | 'speech' | 'sfx' | 'ambience' | 'music' | 'turn' | 'shake' | 'vibration';
const SOUND: readonly [Slide, string, number, number][] = [['master', 'Everything', 0, 1], ['speech', 'Voices', 0, 1], ['music', 'Music', 0, 1], ['sfx', 'Fights and steps', 0, 1], ['ambience', 'Streets and rain', 0, 1]];
const CAMERA: readonly [Slide, string, number, number][] = [['turn', 'Speed', 0.4, 2], ['shake', 'Shake', 0, 1], ['vibration', 'Vibration', 0, 1]];
type Choice = 'captions' | 'left' | 'picture';
const CHOICES: Record<Choice, readonly (readonly [string, string])[]> = {
  captions: [['off', 'Off'], ['on', 'On'], ['large', 'Large']],
  left: [['false', 'On the right'], ['true', 'On the left']],
  picture: [['auto', 'By device'], ['phone', 'Lighter'], ['desktop', 'Fuller']],
};

/** nothing kept is believed until it is checked */
export function readSettings(raw: string | null): Settings {
  const out = usual();
  let kept: Record<string, unknown> = {};
  try { const x = JSON.parse(raw ?? '{}'); if (x && typeof x === 'object') kept = x; } catch { /* as if there were none */ }
  for (const [k, , lo, hi] of [...SOUND, ...CAMERA]) { const v = kept[k]; if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(hi, Math.max(lo, v)); }
  for (const k of ['invert', 'left', 'mini', 'meters', 'fps'] as const) if (typeof kept[k] === 'boolean') out[k] = kept[k];
  if (kept.captions === 'off' || kept.captions === 'large') out.captions = kept.captions;
  if (kept.picture === 'phone' || kept.picture === 'desktop') out.picture = kept.picture;
  out.keys = readKeys(kept.keys);
  return out;
}

const shelf = (): Storage | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const load = (): Settings => { try { return readSettings(shelf()?.getItem(KEY) ?? null); } catch { return usual(); } };
export const settings: Settings = load();
const users: ((s: Settings) => void)[] = [];
/** told now, and at every change */
export function onSettings(use: (s: Settings) => void): void { users.push(use); use(settings); }
function changed(): void {
  try { shelf()?.setItem(KEY, JSON.stringify(settings)); } catch { /* then only for this visit */ }
  for (const u of users) u(settings);
}
/** sets some of them, from any menu, or all of them back to how they came */
export function change(what: Partial<Settings> | 'usual'): void { Object.assign(settings, what === 'usual' ? usual() : what); changed(); }

/** what can be set, laid out in `root` (settings.css has its looks): in the sheet before play, in the frame (screen.ts) in play */
export interface SettingsSheet { /** a key while it is there: true when it was for a deed that waited */ press(e: KeyboardEvent): boolean }
export function settingsIn(root: HTMLElement): SettingsSheet {
  root.classList.add('settings');
  const touch = document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches, keyed = !touch || matchMedia('(any-pointer: fine)').matches;
  /** the deed that waits for a key, and what is said about the last one */
  let waits: Deed | null = null, news = '';
  const slides = (list: typeof SOUND): string => list.map(([k, label, lo, hi]) => `<label><span>${label}</span><input type="range" data-k="${k}" min="${lo}" max="${hi}" step="0.05" value="${settings[k]}"></label>`).join('');
  const pick = (k: Choice, label: string): string => `<div class="pick" role="group" aria-label="${label}">${CHOICES[k].map(([v, t]) => `<button data-pick="${k}" data-v="${v}" aria-pressed="${String(settings[k]) === v}">${t}</button>`).join('')}</div>`;
  const keys = (): string => `<section class="keys"><h3>Keys</h3><div>${(Object.keys(DEEDS) as Deed[]).map((d) => `<label><span>${DEEDS[d][0]}</span><button data-deed="${d}" class="${waits === d ? 'waits' : ''}">${waits === d ? 'Press a key' : keyName(settings.keys[d])}</button></label>`).join('')}</div><p role="status">${news || 'The mouse looks, strikes and aims. Arrows walk too. Escape pauses.'}</p></section>`;
  const draw = (focus?: string): void => {
    root.innerHTML = `<div class="all">
      <section><h3>Sound</h3>${slides(SOUND)}</section>
      <section><h3>Camera</h3>${slides(CAMERA)}<label><span>Up looks down</span><input type="checkbox" data-k="invert" ${settings.invert ? 'checked' : ''}></label></section>
      <section><h3>Map</h3><label><span>Small map while you play</span><input type="checkbox" data-k="mini" ${settings.mini ? 'checked' : ''}></label></section>
      <section><h3>Captions</h3>${pick('captions', 'Captions')}<p>Questions you answer are always written.</p></section>
      ${touch ? `<section><h3>Buttons</h3>${pick('left', 'Buttons')}<p>The stick is under the other thumb.</p></section>` : ''}
      <section><h3>Picture</h3>${pick('picture', 'Picture')}<p>It changes the next time you start.</p></section>
      ${keyed ? keys() : ''}
      <button data-do="usual">Reset all settings</button></div>`;
    if (focus) root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  draw();
  void askBoard().then(() => { if (keyed && root.isConnected && !waits) for (const b of root.querySelectorAll<HTMLElement>('[data-deed]')) b.textContent = keyName(settings.keys[b.dataset.deed as Deed]); });
  root.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement, k = el.dataset.k as Slide | 'invert' | 'mini';
    if (k === 'invert' || k === 'mini') settings[k] = el.checked; else settings[k] = Number(el.value);
    changed();
  });
  root.addEventListener('click', (e) => {
    const { do: what, pick: which, v, deed } = (e.target as HTMLElement).dataset;
    if (which) { Object.assign(settings, { [which]: which === 'left' ? v === 'true' : v }); changed(); draw(`[data-pick=${which}][data-v=${v}]`); }
    if (deed || waits) { waits = waits === deed ? null : (deed as Deed) ?? null; news = ''; draw(deed && `[data-deed=${deed}]`); }
    if (what === 'usual') { Object.assign(settings, usual()); changed(); draw('[data-do=usual]'); }
  });
  return {
    press(e) {
      if (!waits) return false;
      if (e.repeat) return true;
      const d = waits;
      waits = null;
      if (e.code === 'Escape') news = '';
      else if (taken(e.code)) news = `${DEEDS[d][0]} stays on ${keyName(settings.keys[d])}. That key is in use.`;
      else { const was = rebind(settings.keys, d, e.code); news = was ? `${DEEDS[was][0]} is on ${keyName(settings.keys[was])} now.` : ''; changed(); }
      draw(`[data-deed=${d}]`);
      return true;
    },
  };
}

/** by themselves, over the title */
export function openSettings(): void {
  if (document.getElementById('settings')) return;
  const from = document.activeElement as HTMLElement | null, root = document.createElement('dialog');
  root.id = 'settings';
  root.setAttribute('aria-label', 'Settings');
  root.innerHTML = '<h2>Settings <b lang="zh-Hant">設定</b></h2><div></div><footer><button data-do="done" class="main">Done</button></footer>';
  const sheet = settingsIn(root.querySelector('div')!), done = root.querySelector<HTMLElement>('.main')!;
  const shut = (): void => { root.close(); root.remove(); removeEventListener('keydown', heard, true); from?.focus({ preventScroll: true }); };
  const heard = (e: KeyboardEvent): void => {
    // (what is behind hears none of it)
    e.stopPropagation();
    if (sheet.press(e)) e.preventDefault();
    else if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) shut(); } else arrows(root, e);
  };
  root.addEventListener('cancel', (e) => e.preventDefault());
  done.addEventListener('click', shut);
  addEventListener('keydown', heard, true);
  document.body.append(root);
  root.showModal();
  if (document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches) (document.activeElement as HTMLElement | null)?.blur(); else done.focus({ preventScroll: true });
}
