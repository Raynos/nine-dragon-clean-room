// The one control sheet: all he can do, and the key, the gamepad button and the thumb place that does it. The gamepad is
// read from this table (input.ts), the prompts take their words from it (play/hints.ts), and tests/sheet.test.ts presses
// every row. What a press means where he stands (jump off a wall, jump out of water) is the same row.
import type { ThumbAction } from '../ui/thumbs';
import type { Action } from './input';
import { keyName, type Deed, type Keys } from './keys';

export type Device = 'touch' | 'desktop' | 'gamepad';
/** tap: pressed. hold: kept down. slide: held, then slid to one of four */
export type Gesture = 'tap' | 'hold' | 'slide';
/** a disc under the thumb; the stick, or past its rim; a drag anywhere else; the disc that comes with something to use;
 *  a corner of the screen; a page of the menu */
export type ThumbPlace = ThumbAction | 'stick' | 'rim' | 'drag' | 'double' | 'ask' | 'corner-map' | 'corner-menu' | 'menu-bag' | 'menu-character' | 'menu-log' | 'menu-camera' | 'fly';
export interface Way {
  name: string;
  /** only with this in his hand; absent: always */
  hand?: 'blade' | 'bow';
  keys: readonly Deed[]; keyHow?: Gesture; mouse?: string;
  /** the button's number, or a stick; `held`: with the left stick pressed in */
  pad: number | 'left' | 'right'; held?: true; padHow?: Gesture;
  thumb: ThumbPlace; thumbHow?: Gesture; /** which of the four of a slide */ to?: number;
}
export type WayId = Action | 'walk' | 'look' | 'glide';

/** a trackpad has none, nor has every mouse: whoever is told what to press is told the key */
const SIDE = 'Side button';
export const SHEET: Readonly<Record<WayId, Way>> = {
  walk: { name: 'Walk', keys: ['forward', 'left', 'back', 'right'], pad: 'left', thumb: 'stick' },
  look: { name: 'Look', keys: [], mouse: 'Mouse', pad: 'right', thumb: 'drag' },
  view: { name: 'First or third person', keys: ['view'], pad: 11, thumb: 'double' },
  photo: { name: 'Take a photograph', keys: ['photo'], pad: 7, held: true, thumb: 'menu-camera' },
  sprint: { name: 'Run', keys: ['dodge'], keyHow: 'hold', pad: 1, padHow: 'hold', thumb: 'rim' },
  jump: { name: 'Jump', keys: ['jump'], pad: 0, thumb: 'jump' },
  glide: { name: 'Umbrella', keys: ['jump'], keyHow: 'hold', pad: 0, padHow: 'hold', thumb: 'jump', thumbHow: 'hold' },
  dodge: { name: 'Dodge', keys: ['dodge'], pad: 1, thumb: 'dodge' },
  grapple: { name: 'Hook', keys: ['grapple'], pad: 4, thumb: 'grapple' },
  fly: { name: 'Fly', keys: ['fly'], pad: 4, held: true, thumb: 'fly' },
  interact: { name: 'Use', keys: ['interact'], pad: 13, thumb: 'ask' },
  attack: { name: 'Cut', hand: 'blade', keys: ['attack'], mouse: 'Left click', pad: 2, thumb: 'attack' },
  heavy: { name: 'Heavy blow', hand: 'blade', keys: ['aim'], mouse: 'Right click', pad: 3, thumb: 'attack', thumbHow: 'hold' },
  parry: { name: 'Parry', hand: 'blade', keys: ['parry'], mouse: SIDE, pad: 6, thumb: 'parry' },
  fire: { name: 'Shoot', hand: 'bow', keys: ['attack'], mouse: 'Left click', pad: 7, thumb: 'fire' },
  aim: { name: 'Sights', hand: 'bow', keys: ['aim'], mouse: 'Right click', pad: 6, thumb: 'aim' },
  reload: { name: 'Reload', hand: 'bow', keys: ['reload'], pad: 2, thumb: 'aim', thumbHow: 'hold' },
  holster: { name: 'Blade or bow', keys: ['holster'], pad: 5, thumb: 'holster' },
  nextMelee: { name: 'Next blade', hand: 'blade', keys: ['nextMelee'], mouse: 'Wheel up', pad: 14, thumb: 'nextMelee' },
  nextRanged: { name: 'Next bow', hand: 'bow', keys: ['nextRanged'], mouse: 'Wheel down', pad: 15, thumb: 'nextRanged' },
  rise: { name: 'Rising Cut', keys: ['rise'], pad: 0, held: true, thumb: 'holster', thumbHow: 'slide', to: 0 },
  reversal: { name: 'Hook Reversal', keys: ['reversal'], pad: 1, held: true, thumb: 'holster', thumbHow: 'slide', to: 1 },
  sweep: { name: 'Lantern Sweep', keys: ['sweep'], pad: 2, held: true, thumb: 'holster', thumbHow: 'slide', to: 2 },
  ultimate: { name: 'Nine Dragons', keys: ['ultimate'], pad: 3, held: true, thumb: 'holster', thumbHow: 'slide', to: 3 },
  map: { name: 'Map', keys: ['map'], pad: 8, thumb: 'corner-map' },
  menu: { name: 'Menu', keys: ['pause'], pad: 9, thumb: 'corner-menu' },
  bag: { name: 'Bag', keys: ['bag'], pad: 12, thumb: 'menu-bag' },
  character: { name: 'Character', keys: ['character'], pad: 12, held: true, thumb: 'menu-character' },
  log: { name: 'Quest log', keys: ['log'], pad: 8, held: true, thumb: 'menu-log' },
};
const ALL = Object.entries(SHEET) as [WayId, Way][];
/** a thumb kept this long on a disc that has a hold of its own (s) */
export const THUMB_HOLD = 0.4;

/** what a gamepad's button is, with the bow or a blade in his hand, and with the left stick pressed in or not. Null: nothing */
export function padAction(button: number, bow: boolean, held: boolean): Action | null {
  const other = bow ? 'blade' : 'bow';
  for (const [id, w] of ALL) if (w.pad === button && !w.padHow && !!w.held === held && w.hand !== other) return id as Action;
  return null;
}

/** Two rows on one press, in plain words. An empty list: none */
export function clashes(sheet: Readonly<Record<string, Way>> = SHEET): string[] {
  const out: string[] = [], seen = new Map<string, string>();
  for (const [id, w] of Object.entries(sheet)) {
    const on = [...w.keys.map((k) => `key ${k} ${w.keyHow ?? 'tap'}`), ...(w.mouse ? [`mouse ${w.mouse}`] : []), `pad ${w.held ? 'stick in and ' : ''}${w.pad} ${w.padHow ?? 'tap'}`, `thumb ${w.thumb} ${w.thumbHow ?? 'tap'} ${w.to ?? ''}`];
    for (const hand of w.hand ? [w.hand] : ['blade', 'bow']) for (const o of on) {
      const at = `${o.trim()}, ${hand}`, was = seen.get(at);
      if (was) out.push(`${was} and ${id} are both on: ${at}`); else seen.set(at, id);
    }
  }
  return out;
}

const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Left stick', 'Right stick', 'Up', 'Down', 'Left', 'Right'];
const PLACES: Partial<Record<ThumbPlace, string>> = { stick: 'Left thumb', rim: 'Push the stick right out', drag: 'Drag', double: 'Double tap the view', ask: 'Use', 'corner-map': 'Map', 'corner-menu': 'Menu', 'menu-camera': 'Menu · Camera', fly: 'Fly' };
/** What to press, in words: `hold`, and what is written on it. On glass the name of the disc */
export function press(id: WayId, on: Device, keys: Keys): { hold: boolean; caps: string[] } {
  const w = SHEET[id];
  if (on === 'gamepad') return { hold: w.padHow === 'hold', caps: [...(w.held ? ['Left stick in'] : []), typeof w.pad === 'number' ? PAD_NAMES[w.pad] : w.pad === 'left' ? 'Left stick' : 'Right stick'] };
  if (on === 'touch') return { hold: w.thumbHow === 'hold', caps: [PLACES[w.thumb] ?? (SHEET[w.thumb as WayId]?.name ?? 'Menu')] };
  return { hold: w.keyHow === 'hold', caps: w.mouse && !(w.mouse === SIDE && w.keys.length) ? [w.mouse] : w.keys.map((k) => keyName(keys[k])) };
}
/** the disc to light for it, if it is one */
export const discOf = (id: WayId): ThumbAction | null => (SHEET[id].thumb in SHEET ? SHEET[id].thumb as ThumbAction : null);
