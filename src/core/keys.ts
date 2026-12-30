// Which key does what. A key is kept by its place on the board (KeyboardEvent.code), so W A S D lies under the same
// fingers on every board; what is written on it is asked of the browser where it can say. The player may change them
// (ui/settings.ts); the arrows always walk too, and Escape always pauses.
export type Deed = 'forward' | 'back' | 'left' | 'right' | 'jump' | 'dodge' | 'parry' | 'attack' | 'aim' | 'grapple' | 'fly' | 'interact' | 'holster' | 'nextMelee' | 'nextRanged' | 'rise' | 'reversal' | 'sweep' | 'ultimate' | 'reload' | 'map' | 'character' | 'bag' | 'log' | 'pause' | 'view' | 'photo';
export type Keys = Record<Deed, string>;

/** in the order they are listed */
export const DEEDS: Record<Deed, readonly [name: string, usual: string]> = {
  forward: ['Walk forward', 'KeyW'], back: ['Walk back', 'KeyS'], left: ['Walk left', 'KeyA'], right: ['Walk right', 'KeyD'],
  view: ['First or third person', 'KeyT'], photo: ['Take a photograph', 'KeyB'],
  jump: ['Jump, hold to glide', 'Space'], dodge: ['Dodge, hold to run', 'ShiftLeft'], grapple: ['Throw the hook', 'KeyQ'], fly: ['Fly, and come down', 'KeyG'], interact: ['Talk and use', 'KeyE'],
  parry: ['Parry', 'KeyX'], attack: ['Strike or shoot', 'KeyC'], aim: ['Sights, or a heavy strike', 'KeyV'], holster: ['Blade or ranged', 'KeyF'],
  nextMelee: ['Cycle blades', 'Digit1'], nextRanged: ['Cycle ranged weapons', 'Digit5'], reload: ['Reload', 'KeyR'],
  rise: ['Rising Cut', 'Digit2'], reversal: ['Hook Reversal', 'Digit3'], sweep: ['Lantern Sweep', 'Digit4'], ultimate: ['Nine Dragons', 'KeyZ'],
  map: ['Map', 'KeyM'], character: ['Character', 'KeyK'], bag: ['Bag', 'KeyI'], log: ['Quest log', 'KeyJ'],
  pause: ['Pause', 'KeyP'],
};
const ALL = Object.keys(DEEDS) as Deed[];
export const USUAL = Object.fromEntries(ALL.map((d) => [d, DEEDS[d][1]])) as Keys;

/** a key with a work of its own everywhere, or one the browser or the machine would take (Control and W shut the page) */
export const taken = (code: string): boolean => !/^(Key[A-Z]|Digit\d|Space|Shift(Left|Right)|CapsLock|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|IntlBackslash|Semicolon|Quote|Comma|Period|Slash|Numpad\w+|Backspace)$/.test(code) || code === 'NumpadEnter';

/** Gives a deed another key. Who had that key gets the one that is free now: no deed is ever without. Says whose it was */
export function rebind(keys: Keys, deed: Deed, code: string): Deed | null {
  const had = ALL.find((d) => d !== deed && keys[d] === code) ?? null;
  if (had) keys[had] = keys[deed];
  keys[deed] = code;
  return had;
}

/** these came later than the others: keys kept before them say nothing of them */
const NEWER: readonly Deed[] = ['fly', 'map', 'character', 'bag', 'log', 'parry', 'nextRanged', 'rise', 'reversal', 'sweep', 'ultimate', 'view', 'photo'];
/** Prefer the old spares. If every one has already been bound, a
 * collision leaves at least one of the distinct default keys free. */
const SPARE = [...[...'GHLNTUXYZBO'].map((k) => `Key${k}`), ...[...'234567890'].map((k) => `Digit${k}`), ...Object.values(USUAL)];
/** What was kept, as far as it can be believed: one key each, and no key twice. A newer deed has its usual key, or a free one when the player has given that away */
export function readKeys(raw: unknown): Keys {
  const kept = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}, out = { ...USUAL }, has = (d: Deed): boolean => typeof kept[d] === 'string' && !taken(kept[d] as string);
  for (const d of ALL) if (has(d)) out[d] = kept[d] as string;
  for (const d of NEWER) if (!has(d) && ALL.some((o) => o !== d && out[o] === out[d])) out[d] = SPARE.find((k) => !Object.values(out).includes(k))!;
  return new Set(Object.values(out)).size === ALL.length ? out : { ...USUAL };
}

const WORDS: Record<string, string> = { Space: 'Space', CapsLock: 'Caps', Backspace: 'Delete', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', IntlBackslash: '§', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/' };
let board: ReadonlyMap<string, string> | null = null;
/** what is written on it */
export function keyName(code: string): string {
  const own = board?.get(code);
  if (own && own.trim()) return own.toUpperCase();
  return WORDS[code] ?? (code.startsWith('Shift') ? 'Shift' : code.startsWith('Numpad') ? `Pad ${code.slice(6)}` : code.replace(/^(Key|Digit)/, ''));
}
/** asks the browser what is written on the keys of this board; Safari and Firefox do not say, and then W is W */
export async function askBoard(): Promise<void> {
  try { board = (await (navigator as unknown as { keyboard?: { getLayoutMap(): Promise<ReadonlyMap<string, string>> } }).keyboard?.getLayoutMap()) ?? null; } catch { /* then as it is on most */ }
}
