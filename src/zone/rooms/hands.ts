// A small thing he does with his hands in a room (Does.hands): the lens goes down to it, the stick moves it, and one button is his hand. No fight, no clock.
//
// WAYS OUT, by key and by finger, at any moment: the button lets go when the game has no other use for it; the stick back (a finger drawn down over the picture)
// for a moment does too; and whoever does nothing for a while stands up by himself.
import * as THREE from 'three/webgpu';
import type { Lens, Playing } from '../../../pages/one/types';
import type { Input } from '../../core/input';
import type { Shape, V3 } from '../../look/parts/shape';
import type { Dice } from '../../look/things/make';
import { shot } from '../../one/standing';

/** what his hands do in this tick. x: -1 left to 1 right; y: 1 away from him; `press`: in this tick the button went down */
export interface Now { x: number; y: number; held: boolean; press: boolean }
export const STILL: Now = { x: 0, y: 0, held: false, press: false };
/** One time of it, from the start to the end: rules only, nothing of the page. */
export interface Round {
  readonly done: boolean;
  /** When a sheet is in the developer, this is the visible surface to print on. */
  readonly print?: {
    readonly paper: THREE.Object3D | null; readonly exposure: number;
    readonly tray?: THREE.Object3D; readonly lift?: number;
    readonly tongs?: THREE.Object3D; readonly glove?: THREE.Object3D;
    tall?: boolean; rest?(): void;
  };
  /** Extra working distance as his hands lift a piece toward his face. */
  readonly pullBack?: number;
  /** in the corner: 'Parcels 1 of 3' */ readonly count: string | null;
  /** what the button does now; null: nothing, so it lets go */ readonly word: string | null; /** ... and it is to be held; 0 to 1: how far that is */ readonly far?: number;
  /** gives the sound of what just happened */ tick(dt: number, n: Now): string | null;
  /** where its pieces stand now, in its own metres */ shows(part: (name: string) => THREE.Object3D, t: number): void;
  /** what a good hand would do now. For tests and walks: nobody ships a thing that cannot be done */ wise(): Now;
  /** what is said when it is done, in place of the card's words: how well it went */ readonly says?: string;
}
export interface Hands {
  /** its pieces, each round its own middle: x to the right and z towards him, y 0 what it stands on */ parts: Readonly<Record<string, (s: Shape) => void>>;
  /** from where to where the lens looks */ from: V3; to: V3; fov: number; /** half of what has to be in the picture there, across (m): on an upright phone the lens opens, and goes back, until it is */ half: number;
  /** how it is done, by keys and by finger. Short: it stands on one line of a phone */ keys: string; glass: string;
  /** the button is to be held */ holds?: true;
  /** the stick back is a part of it, and is no way out */ back?: true;
  begins(r: Dice): Round;
}
/** px a finger slides for all of it; s: how long it says how; the stick back so long, and nothing done so long, ends it; how long the last picture stands */
const SLIDES = 80, SAYS = 4.5, BACK = 0.6, IDLE = 16, LAST = 1.6;

/** a finger on the picture, beside the buttons: how far it has slid from where it came down */
export function finger(on: EventTarget | null): { readonly x: number; readonly y: number; stop(): void } {
  let id = -1, x0 = 0, y0 = 0, x = 0, y = 0; if (!on) return { x: 0, y: 0, stop() {} }; const part = (v: number): number => Math.max(-1, Math.min(1, v / SLIDES));
  const down = (e: Event): void => { const q = e as PointerEvent; if (q.pointerType !== 'touch' || id >= 0 || (q.target as Element | null)?.closest?.('button, .hint-box')) return; id = q.pointerId; x0 = x = q.clientX; y0 = y = q.clientY; };
  const move = (e: Event): void => { const q = e as PointerEvent; if (q.pointerId === id) { x = q.clientX; y = q.clientY; } }, up = (e: Event): void => { if ((e as PointerEvent).pointerId === id) { id = -1; x0 = x; y0 = y; } };
  const all = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const; for (const [n, f] of all) on.addEventListener(n, f);
  return { get x() { return part(x - x0); }, get y() { return part(y0 - y); }, stop() { for (const [n, f] of all) on.removeEventListener(n, f); } };
}

/** where it stands in the city: its foot, and the way its front looks */
export interface Place { at: { x: number; y: number; z: number }; turn: number }
const there = ({ at, turn }: Place, [x, y, z]: V3): { x: number; y: number; z: number } => ({ x: at.x + x * Math.cos(turn) + z * Math.sin(turn), y: at.y + y, z: at.z - x * Math.sin(turn) + z * Math.cos(turn) });

/** how far open the lens gets for that before it goes back instead: the tangent of half its angle, 80 degrees up and down */
const OPEN = Math.tan(40 * Math.PI / 180);
/** for a window of this shape: how many times as far off the lens stands, and how far open it is (degrees) */
export function fits(h: Pick<Hands, 'from' | 'to' | 'fov' | 'half'>, aspect: number): { back: number; fov: number } {
  const far = Math.hypot(...h.from.map((v, i) => v - h.to[i]!)), own = Math.tan(h.fov * Math.PI / 360) * Math.max(1, Math.min(16 / 9 / aspect, 1.9)), need = h.half / (far * aspect), open = Math.max(own, Math.min(OPEN, need));
  return { back: Math.max(1, need / open), fov: Math.atan(open) * 360 / Math.PI };
}

/** What there is to do and how far he is, small, over the button's own line for as long as it goes on: that one says it only at first, with the keys beside it */
export function reminds(): { says(line: string | null, far?: string | null): void; stop(): void } {
  if (typeof document === 'undefined') return { says() {}, stop() {} }; /* (upright on a phone: two short rows, between the number of pictures at the left and the edge) */ const thin = innerWidth < 500, e = document.createElement('p'); let was: string | null = null; e.className = 'hands-how'; e.hidden = true;
  e.style.cssText = 'position:fixed;z-index:4;left:50%;transform:translate(-50%,-100%);margin:0;box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px);padding:3px 10px;border-radius:5px;white-space:pre-line;font:600 ' + (thin ? '12.5px' : '14px') + '/1.35 system-ui,sans-serif;text-align:center;color:#f1e6cf;background:#0c0a08b8;pointer-events:none;top:calc(env(safe-area-inset-top, 0px) + ' + 'min(max(74px, 15vh), max(58px, 15vh)) - 7px)';
  document.body.append(e); return { says(what, far) { const line = what && far ? `${what}${thin ? '\n' : '  ·  '}${far}` : what ?? far ?? null; if (line === was) return; was = line; e.hidden = !line; e.textContent = line ?? ''; }, stop() { e.remove(); } };
}
/** `ends`: he has done it. `shows` is asked by the room itself in every picture (Table.draw), so that it also stands there while nobody plays */
export function plays(h: Hands, q: Round, place: Place, o: { input: Pick<Input, 'move' | 'isHeld' | 'consume' | 'device'>; sound(id: string): void; aspect(): number; ends(q: Round): void; stops(): void }): Playing {
  const slid = finger(typeof window === 'undefined' ? null : window), how = reminds(); let t = 0, back = 0, idle = 0, last = 0, over = false, moved = false, zoom = 0;
  return {
    hands: 'none', get count() { return q.count; },
    get prompt() { if (q.done || q.print?.lift) return null; if (!moved && t < SAYS) return { press: 'walk' as const, text: o.input.device === 'touch' ? h.glass : h.keys }; return q.word ? { press: 'interact' as const, text: q.word, ...(h.holds && { hold: 1, far: q.far ?? 0 }) } : { press: 'interact' as const, text: 'Let go' }; },
    tick(dt) {
      t += dt; { const line = o.input.device === 'touch' ? h.glass : h.keys, far = q.count; /* (and how far he is: the city's page shows no counter) */ if (over || q.done || q.print?.lift) how.says(null); else how.says(!moved && t < SAYS ? null : line, far); } if (over) return 'done'; if (q.done) { last += dt; if (last > LAST) return 'done'; return 'on'; } const { input } = o;
      /* (the press that brought him here is not the first of it) */ const early = t < 0.4, press = input.consume('interact') && !early, n: Now = { x: input.move.x || slid.x, y: input.move.y || slid.y, held: !early && input.isHeld('interact'), press };
      const busy = Math.abs(n.x) > 0.2 || n.held || n.press || (!!h.back && Math.abs(n.y) > 0.2); if (busy) moved = true; idle = busy ? 0 : idle + dt; back = !h.back && n.y < -0.6 && Math.abs(n.x) < 0.5 ? back + dt : 0;
      if (back > BACK || idle > IDLE || (press && !q.word)) { over = true; return 'done'; }
      const s = q.tick(dt, n); if (s) o.sound(s); if (q.done) o.ends(q); return 'on';
    },
    lens(dt): Lens {
      zoom = Math.min(1, zoom + dt / .7);
      const k = (1 - zoom) ** 3, { back, fov } = fits(h, o.aspect());
      const way = (i: number): number => h.to[i]! + (h.from[i]! - h.to[i]!) * (back + (q.pullBack ?? 0));
      const from = there(place, [way(0), way(1) + k * .25, way(2) + k * .5]);
      // On a narrow screen a tall negative can come closer to his eyes
      // once the rocking is over and he holds it up to read it.
      const reading = q.print?.tall ? (q.print.lift ?? 0) * Math.max(0,Math.min(1,2 - o.aspect()*2)) : 0;
      return { ...shot(from, there(place, h.to), fov * (1 - .34*reading)), near: .05, hero: false };
    },
    skip() { over = true; }, stop() { q.print?.rest?.(); slid.stop(); how.stop(); o.input.consume('interact', 9); o.stops(); },
  };
}
