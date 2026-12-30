// What a fight tells the rest of the game: sound, captions, screen shake, quests and the tests listen here.
import type { BossCue } from './boss';
import type { Vec } from '../core/hook';
import type { Floor } from '../core/physics';
import type { Pose } from '../core/rides';
import type { WayId } from '../core/sheet';
import type { Foe } from '../foes/foe';
import type { Attack } from '../foes/data';
import type { Deck } from '../move/deck';
import type { Reaction } from './hurt';
import type { Move, RangedId, WeaponId } from './data';

/**
 * A telegraph: the promise of one blow. No foe can harm the hero without one (Fighter.hurt asks for it),
 * and it holds one of the attackers' places until the blow and everything it threw are over.
 */
export interface Tell {
  readonly id: number;
  readonly foe: Foe;
  readonly attack: Attack;
  /** when it was first shown, when the blow lands (fight seconds) */
  readonly t0: number;
  readonly strikeAt: number;
  /** where it is drawn: from here, this way; the marked spot of a leap or a lantern; the end of a line */
  at: Vec;
  yaw: number;
  spot: Vec | null;
  to: Vec | null;
  /** the aim is fixed now */
  locked: boolean;
  struck: boolean;
  cancelled: boolean;
  /** the blow itself is done */
  done: boolean;
  /** bullets still in the air */
  flying: number;
  /** An authored floor hazard is still dangerous after the weapon recovers. */
  lingering?: boolean;
}
/** does it still hold an attacker's place? */
export const tellLive = (t: Tell): boolean => !t.done || t.flying > 0 || t.lingering === true;

export type Cause = 'hero' | 'fall' | 'talisman' | 'lost' | 'gave_up';
/** Where a wide swing ran out of room. The normal faces back into the street. */
export interface WallStrike {
  at: Vec; normal: Vec; floor: Floor; heavy: boolean;
  /** What rings when the blade catches an exposed metal edge. */
  fixture?: 'post' | 'rail';
  /** An articulated face knows which areas can keep a cut. The point
   * and normal for the cut are local. The chips fly away in world space. */
  score?: false | { pose:Pose; at:Vec; normal:Vec };
}
/** Why a cut hardly did anything. An optional action lights the player's
 * binding on the second denial, while ordinary advice waits for three. */
export interface Weak { word: string; line: string; way?: WayId }
/** what the box on the screen says while a beat of the story wants it, and the button that goes with it (src/play/weak-cuts.ts) */
export interface Tip { id: string; say: string; way: WayId }
export interface Hit {
  /** it met him at the wrong moment */ weak?: Weak;
  foe: Foe; weapon: WeaponId | 'drop' | 'hook'; move: Move['id']; amount: number;
  crit: boolean; behind: boolean; blocked: boolean; killed: boolean;
  heavy: boolean;
  /** the way it went (unit, level), where it landed, and ticks of hit-stop */
  dx: number; dz: number;
  at: Vec; stop: number;
}

export type FightEvent =
  // the foes' side
  | { type: 'tell'; tell: Tell }
  | { type: 'tell_off'; tell: Tell }
  | { type: 'strike'; tell: Tell }
  /** two foes who fight each other: one took it on the arm */
  | { type: 'spar'; at: Vec }
  | { type: 'evade'; tell: Tell; slip: boolean }
  /** `how` he took it; the way it went (unit, level; both 0 when it had none) */
  | { type: 'hurt'; tell: Tell; amount: number; hp: number; how: Reaction; dx: number; dz: number }
  /** the place itself did it: a live row, steam, a hot plate (kit/hazards.ts) */
  | { type: 'scathed'; what: string; amount: number; hp: number; how: Reaction; dx: number; dz: number }
  /** `tell`: whose blow it was; null when it was the place */
  | { type: 'hero_down'; tell: Tell | null }
  | { type: 'wake'; den: string }
  | { type: 'train_wave'; id: string; wave: 1 | 2; done: boolean; roof: boolean }
  | { type: 'give_up'; foe: Foe }
  | { type: 'called'; foe: Foe; friend: Foe }
  /** a light has found him: if it stays on him he is marked */
  | { type: 'lit'; foe: Foe }
  | { type: 'marked'; foe: Foe }
  | { type: 'line_cut' }
  | { type: 'sever'; foe: Foe; at: Vec }
  | { type: 'smoke'; at: Vec; r: number }
  | { type: 'beat' }
  | { type: 'rise'; foe: Foe }
  | { type: 'slipped'; foe: Foe }
  // the hero's side
  | { type: 'swing'; weapon: WeaponId; move: Move['id']; heavy: boolean }
  | { type: 'hit'; hit: Hit }
  | { type: 'clang'; wall?: WallStrike }
  | { type: 'stagger'; foe: Foe; guard: boolean }
  | { type: 'thrown'; foe: Foe }
  /** the blade is up to turn a blow aside; and it did. `near`: by hand, not a bullet */
  | { type: 'guard' }
  | { type: 'parry'; tell: Tell; at: Vec; near: boolean; precise: boolean }
  /** its bar is full: it stands there, open; and the blow that ends that */
  | { type: 'broken'; foe: Foe }
  | { type: 'finish'; foe: Foe; killed: boolean }
  | { type: 'kill'; foe: Foe; cause: Cause; credited: boolean; xp: number }
  | { type: 'draw'; weapon: WeaponId }
  | { type: 'fire'; weapon: RangedId; charged: boolean; from: Vec; to: Vec }
  | { type: 'charged'; weapon: RangedId }
  | { type: 'reload'; weapon: RangedId; done: boolean }
  | { type: 'blast'; weapon: 'firework'; at: Vec; radius: number; charged: boolean }
  | { type: 'arc'; from: Vec; to: Vec }
  | { type: 'yank'; foe: Foe }
  | { type: 'reel'; foe: Foe }
  /** somebody with a name (combat/boss.ts) */
  | { type: 'boss'; what: BossCue; at: Vec; foe: Foe }
  | { type: 'boss_yield'; foe: Foe }
  | { type: 'raid_strike'; tell: Tell; at: Vec }
  | { type: 'mask_step'; at: Vec; lane: number; foe: Foe }
  | { type: 'mask_crack'; at: Vec; foe: Foe }
  /** A pair of boots on the car roof. Downward speed in m/s at contact. */
  | { type: 'deck_impact'; at: Vec; foe: Foe; speed: number; wet: number }
  /** An individual sole taking weight on the steel. Speed along the panel in m/s. */
  | { type: 'deck_step'; at: Vec; foe: Foe; speed: number; wet: number; side: 'L' | 'R' }
  /** Normal speed against a pipe or an end chain. A caught line also
   *  transfers load into the pipe, with its own catch sound. */
  | { type: 'rail_hit'; at: Vec; deck: Deck; foe?: Foe; speed: number; dx: number; dz: number; chain: boolean; caught: boolean; wet: number }
  | { type: 'drop_strike'; at: Vec; height: number; hits: number };
