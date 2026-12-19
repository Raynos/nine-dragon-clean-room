// What the player may set, from the title and from the pause: kept at once, used at once. What each one does is said
// where it is used (`onSettings`); this holds the numbers, checks what was kept, and draws the sheet.
const KEY = 'nine-dragon.v2.settings';

export interface Settings {
  /** 0 to 1, each */
  master: number; speech: number; sfx: number; ambience: number; music: number;
  /** times the camera's own speed */
  turn: number; invert: boolean;
  shake: number;
  /** times the size of what people say */
  words: number;
  /** 'auto': by the device. Read once, at the next start (main.ts) */
  picture: 'auto' | 'phone' | 'desktop';
}
export const DEFAULTS: Settings = { master: 1, speech: 1, sfx: 1, ambience: 1, music: 1, turn: 1, invert: false, shake: 1, words: 1, picture: 'auto' };

type Slide = 'master' | 'speech' | 'sfx' | 'ambience' | 'music' | 'turn' | 'shake' | 'words';
const SLIDES: readonly [string, readonly [Slide, string, number, number][]][] = [
  ['Sound', [['master', 'Everything', 0, 1], ['speech', 'Voices', 0, 1], ['sfx', 'Fights and steps', 0, 1], ['ambience', 'Streets and rain', 0, 1], ['music', 'Music', 0, 1]]],
  ['Camera', [['turn', 'Speed', 0.4, 2], ['shake', 'Shake', 0, 1]]],
  ['Words', [['words', 'Size of what people say', 0.9, 1.5]]],
];

/** nothing kept is believed until it is checked */
export function readSettings(raw: string | null): Settings {
  const out = { ...DEFAULTS };
  let kept: Record<string, unknown> = {};
  try { const x = JSON.parse(raw ?? '{}'); if (x && typeof x === 'object') kept = x; } catch { /* as if there were none */ }
  for (const [, list] of SLIDES) for (const [k, , lo, hi] of list) { const v = kept[k]; if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(hi, Math.max(lo, v)); }
  if (typeof kept.invert === 'boolean') out.invert = kept.invert;
  if (kept.picture === 'phone' || kept.picture === 'desktop') out.picture = kept.picture;
  return out;
}

const shelf = (): Storage | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const load = (): Settings => { try { return readSettings(shelf()?.getItem(KEY) ?? null); } catch { return { ...DEFAULTS }; } };
export const settings: Settings = load();
const users: ((s: Settings) => void)[] = [];
/** told now, and at every change */
export function onSettings(use: (s: Settings) => void): void { users.push(use); use(settings); }
function changed(): void {
  try { shelf()?.setItem(KEY, JSON.stringify(settings)); } catch { /* then only for this visit */ }
  for (const u of users) u(settings);
}

/** the sheet, over whatever is there (index.html has its looks) */
export function openSettings(): void {
  if (document.getElementById('settings')) return;
  const from = document.activeElement as HTMLElement | null, root = document.createElement('div');
  root.id = 'settings';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Settings');
  const draw = (): void => {
    root.innerHTML = `<div><h2>Settings</h2>${SLIDES.map(([name, list]) => `<h3>${name}</h3>${list.map(([k, label, lo, hi]) =>
      `<label><span>${label}</span><input type="range" data-k="${k}" min="${lo}" max="${hi}" step="0.05" value="${settings[k]}"></label>`).join('')}${name === 'Camera'
      ? `<label><span>Up looks down</span><input type="checkbox" data-k="invert" ${settings.invert ? 'checked' : ''}></label>` : ''}`).join('')}
      <h3>Picture</h3><div class="three">${([['auto', 'By device'], ['phone', 'Lighter'], ['desktop', 'Fuller']] as const).map(([v, t]) => `<button data-picture="${v}" class="${settings.picture === v ? 'on' : ''}">${t}</button>`).join('')}</div><p>The picture changes the next time you start.</p>
      <button data-do="done" class="main">Done</button><button data-do="usual">Put everything back</button></div>`;
  };
  draw();
  const shut = (): void => { root.remove(); removeEventListener('keydown', keys, true); from?.focus(); };
  const keys = (e: KeyboardEvent): void => { if (e.code === 'Escape') { e.stopPropagation(); shut(); } };
  root.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement, k = el.dataset.k as Slide | 'invert';
    if (k === 'invert') settings.invert = el.checked; else settings[k] = Number(el.value);
    changed();
  });
  root.addEventListener('click', (e) => {
    const { do: what, picture } = (e.target as HTMLElement).dataset;
    if (picture) { settings.picture = picture as Settings['picture']; changed(); draw(); }
    if (what === 'usual') { Object.assign(settings, DEFAULTS); changed(); draw(); }
    if (what === 'done') shut();
  });
  addEventListener('keydown', keys, true);
  document.body.append(root);
  if (!matchMedia('(pointer: coarse)').matches && !document.body.classList.contains('touch')) root.querySelector<HTMLElement>('.main')!.focus({ preventScroll: true });
}
