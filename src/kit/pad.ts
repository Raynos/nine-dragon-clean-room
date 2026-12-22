// The buttons a room of the kit reads, and a pad nobody holds that presses them: for bots, tests and films.
import type { Controls, Look } from '../actors/mover';
import type { Action } from '../core/input';

export interface Buttons extends Controls {
  isHeld(a: Action): boolean;
  heldFor(a: Action): number;
  consume(a: Action, buffer?: number): boolean;
}

export class KitPad implements Buttons {
  move = { x: 0, y: 0 };
  now = 0;
  private readonly down = new Map<Action, number>();
  private readonly pressed = new Map<Action, number>();
  press(a: Action): void { if (!this.down.has(a)) { this.down.set(a, this.now); this.pressed.set(a, this.now); } }
  release(a: Action): void { this.down.delete(a); }
  /** a fresh press, whether it was down or not */
  tap(a: Action): void { this.release(a); this.press(a); this.down.delete(a); }
  isHeld(a: Action): boolean { return this.down.has(a); }
  heldFor(a: Action): number { const t = this.down.get(a); return t === undefined ? 0 : this.now - t; }
  consume(a: Action, buffer = 0.16): boolean {
    const t = this.pressed.get(a);
    if (t === undefined || this.now - t > buffer) return false;
    this.pressed.delete(a);
    return true;
  }
  /** the stick in the world (x east, z south), for a camera that looks this way */
  world(x: number, z: number, look: Look): void {
    const s = Math.sin(look.yaw), c = Math.cos(look.yaw);
    this.move.x = c * x - s * z; this.move.y = -s * x - c * z;
  }
  /** towards a point on the floor; says how far it still is */
  to(from: { x: number; z: number }, x: number, z: number, look: Look, hard = 1): number {
    const dx = x - from.x, dz = z - from.z, d = Math.hypot(dx, dz) || 1;
    this.world((dx / d) * hard, (dz / d) * hard, look);
    return d;
  }
}
