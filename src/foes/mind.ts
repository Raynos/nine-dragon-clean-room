// What one kind of foe does that no other kind does. The plain foe (foe.ts) has the body: it walks, it is struck, it falls,
// and it may strike only when the Director lets it, with a warning first. A mind sits on top and decides: where to stand,
// which of its blows to ask for and when, what a cut does to it, when it has had enough. It cannot hurt anybody by itself.
// Each kind is one file in kinds/, found by its folder. A foe with no mind is what it always was.
import type { Vec } from '../core/hook';
import type { Tell, Weak } from '../combat/events';
import type { Attack, Brain, Kind } from './data';
import type { Blow, Foe, FoeState } from './foe';

/** the seven families of the zone chapter */
export type Side = 'gang' | 'company' | 'machine' | 'works' | 'cutoff' | 'hired' | 'zhen';

export interface OwnKind extends Omit<Kind, 'family' | 'rare' | 'tint' | 'brain'> {
  family: Side;
  /** the levels it is met at */
  levels: readonly [number, number];
  brain?: Brain;
  /** counts as strong: a fight of its own */
  strong?: boolean;
  /** how much harder than his kind he hits: for the strong one of a gang. 1 without it */
  dmg?: number;
  /** the share of his full health that a finishing blow takes, when it isn't his end. Without it RULES.finishTakes: then the third one ends him, however much health he has */
  ends?: number;
  /** a rare one in the street leaves this the first time: a thing with a name (UNIQUE_REWARDS in src/game/items.ts). A variant leaves the one that is called like him */
  leaves?: string;
  /** he stands there in other clothes and with another thing in his hand than his kind (looks/index.ts): a second gang, or the strong one of a place. His blows and his rules stay his kind's */
  look?: string;
  /** what an outline 20 m off says: one line, for whoever makes the finished body */
  outline: string;
  mind: (f: Foe, body: Grip) => Mind;
}

/** a blow under way, as foe.ts keeps it */
export type Act = NonNullable<Foe['act']>;

/** what a mind may do with its body: all of it goes by the ordinary walking, falling and warning */
export interface Grip {
  /** along the way there; false when there is none */
  go(to: Vec, speed: number): boolean;
  /** straight that way (a unit, level); false at an edge */
  step(x: number, z: number, speed: number): boolean;
  /** turn towards, at most so fast (rad/s) */
  face(to: Vec, rate: number): void;
  /** Ask the Director for that blow: true when it was asked. Not while it rests, nor out of its reach; `blind`: it need not see him. */
  ask(id: string, o?: { blind?: boolean; far?: boolean }): boolean;
  ready(id: string): boolean;
  /** it may ask for that again after so long (s) */
  rest(id: string, secs: number): void;
  /** thrown that way (m/s), whatever its legs were doing */
  shove(x: number, z: number, up?: number): void;
  enter(st: FoeState): void;
  /** off its line: whatever it was about to do, it does not do it */
  drop(): void;
  /** through the air, gravity or no: this fast. For what flies. Says how much of it there was room for, 0 to 1. */
  fly(x: number, y: number, z: number): number;
  /** put exactly there: hand over hand up a rope, or half way through a jump it chose */
  put(at: Vec): void;
  /** the ordinary step of the body, for somebody who is out of the fight and still walks */
  move(): void;
  /** does the blow find him, standing at `at`? It is hurt if so, slipped or turned aside if he did that */
  sweep(a: Attack, tell: Tell, at: Vec, reach: number): boolean;
}

export interface Mind {
  /** So near (m) nobody overlooks him, whichever way the lens is turned: he need not wait to be looked at before he strikes. For one whose blow keeps
   *  time with something else: put off by the director he would miss his moment, every time */
  readonly looms?: number;
  /** every tick it is up, whatever it is doing */
  tick?(): void;
  /** On its feet and in no blow. True: it has decided; false: do as a plain foe would. */
  fight?(): boolean;
  /** in the warning of a blow, `left` seconds before it lands */
  during?(act: Act, left: number): void;
  /** aims by itself: true */
  aim?(act: Act): boolean;
  /** how fast it turns after him while it aims (default 12) */
  swivel?: number;
  /** the blow itself, each tick from when it lands until `act.over`: true when this was all of it */
  strike?(act: Act): boolean;
  /** what a cut does to it: changes to the blow. `blocked`: it met something hard */
  blow?(b: Blow): (Partial<Blow> & { blocked?: boolean; /** it was the wrong moment, and this is why */ weak?: Weak }) | null;
  /** it took that, and is still there */
  struck?(b: Blow, blocked: boolean): void;
  /** its own blow met a blade */
  parried?(near: boolean): void;
  /** steps out of a light cut; undefined: as a plain foe */
  slips?(): boolean | undefined;
  /** nothing left: true, and it ends some other way than dying */
  last?(b: Blow): boolean;
  /** moves by itself, off the ground: true */
  move?(): boolean;
  /** came down from so high (m), thrown or pulled */
  land?(fall: number): void;
  /** out of the fight and not dead: once a tick */
  out?(): void;
  /** he goes somewhere else when he has nothing to do where he stands (idle.ts). The kinds in kinds/ do; any other mind has to say so */
  readonly restless?: boolean;
  /** out of breath, or his weapon is stuck, for all to see: he may stand there for it */
  readonly winded?: boolean;
  /** on a ledge of his own, or in the air: he goes from place to place by himself, and nobody walks him off */
  readonly stays?: boolean;
  /** never turns back for home */
  dogged?: boolean;
  /** what it shows, for whoever draws it */
  readonly look?: Shown;
}

/** what a body shows beyond where it is and which blow it is in */
export interface Shown {
  /** how it stands */
  stance?: string;
  /** Seconds to a planned landing, then negative while his knees take it. */
  landsIn?: number;
  /** The link he climbs over in deck coordinates, and how far over it he is. */
  chain?: Vec & { over: number };
  /** drawn as this blow while it is in another: the same one, meant differently */
  as?: string;
  /** 0..1, how far into that */
  k?: number;
  /** a thing it holds is spent, open, cut or gone */
  spent?: boolean;
  /** light on the ground, a line in the air */
  spot?: Vec | null;
  line?: Vec | null;
  /** where a thing on a line of his has bitten and stays, by the hand that holds the line: left, right */
  lines?: readonly [Vec | null, Vec | null];
  /** that fist, left and right, is empty: from the throw until what he threw is home again */
  gone?: readonly [boolean, boolean];
  hot?: number;
}

/** he has had enough: nothing more can hurt him, he counts as beaten, and he goes where `out` takes him */
export function quits(f: Foe): void {
  if (f.yielded || !f.alive) return;
  f.yieldFight();
  f.fight.died(f, 'gave_up', true);
  f.rewarded = true;
}

/** the minds of the kinds in kinds/, as they are there, with nothing laid over them */
export const WHOLE = new WeakSet<OwnKind['mind']>();
