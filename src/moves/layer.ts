// What the fight asks of the moves the bosses taught him. Apart from the moves themselves, so that the fight knows only this.
import type { Look } from '../actors/mover';
import type { Vec } from '../core/hook';
import type { Tell } from '../combat/events';
import type { FightControls } from '../combat/fighter';

export interface MoveLayer {
  /** first of all, each tick he is not held: takes the presses that are for a lesson, and hands on what is left */
  hands(c: FightControls, look: Look): FightControls;
  /** once he has moved */
  after(look: Look): void;
  /** a blow has reached him: true when a lesson deals with it, and it does nothing more */
  meets(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean;
  /** he is kept on his spot (kit/stand.ts): no dodge and no jump, but blows are met as by this layer; null: only by the plain parry. The sign over a head reads it (mmo/hud/target.ts) */
  readonly fences?: MoveLayer | null;
  /** may he do this at all yet? */
  may(what: 'drop'): boolean;
}
