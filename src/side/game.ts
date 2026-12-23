// The games inside the side stories: one file for each kind in games/, found by folder. A story's own numbers and the names of
// what is said are data (story/games.json), so no kind knows which story it is in. No DOM and no renderer here: a kind says
// what stands where, what may be pressed and when it is over, and whoever has a world draws it.
//
// Places are metres on the game's own ground: x to the right, z towards him, and he looks along -z when it begins.
import type { Vec } from '../core/hook';
import { M } from '../metrics';
import type { Solid } from '../core/place';
import type { Rng } from '../core/rng';
import { Asking, type Ask, type Hands, type Heard } from '../play/ask';

/** somebody who is not in a fight */
export interface Man { id: string; at: Vec; facing: number; dress: string; stance?: string; /** how he holds his arms (src/one/bearing.ts); left out: as he would by himself */ bears?: 'calls'; /** m/s the way he faces */ ahead?: number; /** 0 to 1, how far he lies down */ lie?: number; /** a lamp in his hand: how far he sees by it (m), and how sure he is that he sees somebody, 0 to 1 */ lamp?: { far: number; wide: number; sure: number } }
export interface Thing { at: Vec; size: readonly [number, number, number]; hue: number; glow?: boolean; turn?: number }
export interface Line { from: Vec; to: Vec; hue: number; thick?: number }
export interface Show { men: Man[]; things: Thing[]; lines: Line[]; /** how much light there is: 1 a day, 0 none */ light: number; /** where to go, if he has to go anywhere */ mark: Vec | null }

/** a thing on a table to be picked up, by a picture of it (pages draw it; the picture is a name) */
export interface Spot { id: string; draw: string; x: number; y: number; w: number; h: number }
/** What lies in front of him, close up: a table, a shelf. While it is there he uses a finger, not his feet */
export interface Table { back: string; spots: readonly Spot[]; taken: readonly string[]; /** goes up by one each time it was wrong */ wrong: number }

export interface Foeman { id: number; at: Vec; facing: number; open: boolean; /** his health, 0 to 1 */ health: number }

export interface World {
  dt: number;
  him: Vec;
  /** m/s over the ground */
  speed: number;
  hands: Hands;
  /** something has happened that a line belongs to (story/lines) */
  cue(name: string): void;
  /** `at`: where it is heard from; none: at his ear */
  sound(name: string, at?: Vec, loud?: number): void;
  /** sets him down there */
  put(at: Vec): void;
  /** he is hurt by this share of his health, and never falls by it */
  hurt(share: number): void;
  /** foes for a real fight, and how many of them still stand */
  send(foes: readonly { kind: string; at: Vec }[]): void;
  left(): number;
  /** they, as long as they stand. `open`: he has lost his feet or his guard */
  foes(): readonly Foeman[];
  /** what the story kept of an earlier step (Quest.marks), or null */
  chose(mark: string): string | null;
  /** he loses his feet for so long (s) */
  reel(id: number, secs: number): void;
  /** he has got his breath back: his health is that (0 to 1), it does not go under `least` until he is told otherwise, and he is this quick */
  brace(id: number, health: number, least: number, quick: number): void;
  /** he goes over an edge, and does not come back */
  drop(id: number): void;
  /** everything in the fight goes at this share of its pace, until the next tick */
  drag(share: number): void;
  /** blows of his that have landed since the last tick */
  landed(): number;
}
/** what somebody would do now who has understood it: for the bots that try it, and nobody else */
export interface Wise { to?: Vec; press?: boolean; button?: string; pick?: string; fight?: boolean }

export abstract class Game {
  over = false;
  /** it settled a choice of the story */
  answer: string | null = null;
  /** he sits, hangs or lies here, and only his hands are free */
  pinned: Vec | null = null;
  /** no faster than this (m/s): he creeps, or holds somebody by the arm */
  pace = Infinity;
  /** he carries somebody: no umbrella, no hook and no blade */
  full = false;
  /** what may be pressed now */
  asking: Asking | null = null;
  /** real foes come into it: they need a ground they can find their way on */
  readonly fights: boolean = false;
  /** something that the story keeps, beside a choice (Quest.marks): which, and what came of it */
  mark: { id: string; option: string } | null = null;
  /** time runs this much slower */
  slow = 1;
  table: Table | null = null;
  /** the picture stands still: from there, looking there. None: over his shoulder, as always */
  view: { from: Vec; to: Vec } | null = null;
  /** how often it went wrong and began again somewhere */
  tries = 0;
  readonly solids: Solid[] = [];
  start: Vec = at(0, 0);
  abstract tick(w: World): void;
  abstract show(): Show;
  abstract wise(him: Vec): Wise;
  /** he has put a finger on that thing on the table */
  pick(_id: string): void { /* most have no table */ }

  /** lights a button, or leaves the one that is lit */
  protected light(ask: Ask): Asking { if (!this.asking || this.asking.ask !== ask) { this.asking?.stop(); this.asking = new Asking(ask).start(); } return this.asking; }
  protected dark(): void { this.asking?.stop(); this.asking = null; }
  protected heard(w: World): Heard { return this.asking?.tick(w.hands) ?? null; }
}
/** `make` gets the story's own data. `faults`: what is wrong with that data, in plain words */
export interface GameKind<D = Record<string, unknown>> { kind: string; make(d: D, rng: Rng): Game; faults?(d: D): string[] }

export const at = (x: number, z: number, y = 0): Vec => ({ x, y, z });
export const off = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
export const face = (from: Vec, to: Vec): number => Math.atan2(to.x - from.x, to.z - from.z);
export const show = (s: Partial<Show> = {}): Show => ({ men: [], things: [], lines: [], light: 1, mark: null, ...s });
export const wall = (x: number, z: number, hx: number, hz: number, high = 3, low = 0): Solid => ({ tone: 'wall', x, y: low + high / 2, z, hx, hy: high / 2, hz });
/** a box to look at, where a wall is that one also runs into */
export const seen = (s: Solid, hue: number): Thing => ({ at: { x: s.x, y: s.y, z: s.z }, size: [s.hx * 2, s.hy * 2, s.hz * 2], hue });
/** `at` moved towards `to` by so many metres, and no further */
export function towards(from: Vec, to: Vec, by: number): Vec { const d = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z), k = d < 1e-6 ? 1 : Math.min(1, by / d); return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, z: from.z + (to.z - from.z) * k }; }
/** does that box stand between the two, on the ground? */
export function hides(b: { x: number; z: number; hx: number; hz: number }, a: Vec, c: Vec): boolean {
  let lo = 0, hi = 1;
  for (const [p, d, m, h] of [[a.x, c.x - a.x, b.x, b.hx], [a.z, c.z - a.z, b.z, b.hz]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p - m) > h) return false; continue; }
    const u = (m - h - p) / d, v = (m + h - p) / d;
    lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v));
  }
  return lo < hi;
}
/** what somebody does in a fight: he goes up to the nearest, and then he fights */
export function fighting(men: readonly Foeman[], him: Vec, or: Vec | null): Wise { return men.length ? { fight: true } : or && off(him, or) > 1.5 ? { to: or } : {}; }
/** a quiet walk (m/s) */
export const WALK = M.walkSpeed;
/** the button most of them use, saying nothing but its own name */
export const USE: Ask = { button: 'interact' };
