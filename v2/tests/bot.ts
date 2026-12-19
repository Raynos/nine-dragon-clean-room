// A hand on the pad for tests: presses the same buttons core/input.ts reads, on the hero's own clock.
import { Mover, type Controls, type MoveAction } from '../src/actors/mover';
import type { Vec } from '../src/core/hook';
import { Physics, type BoxCol } from '../src/core/physics';
import { Place, type PlaceGeo } from '../src/core/place';
import { M } from '../src/metrics';

export class Pad implements Controls {
  move = { x: 0, y: 0 };
  now = 0;
  private down = new Map<MoveAction, number>();
  private pressed = new Map<MoveAction, number>();

  press(a: MoveAction) { if (!this.down.has(a)) { this.down.set(a, this.now); this.pressed.set(a, this.now); } }
  release(a: MoveAction) { this.down.delete(a); }
  tap(a: MoveAction) { this.press(a); this.release(a); }
  isHeld(a: MoveAction) { return this.down.has(a); }
  heldFor(a: MoveAction) { return this.down.has(a) ? this.now - this.down.get(a)! : 0; }
  consume(a: MoveAction, buffer = 0.16) {
    const t = this.pressed.get(a);
    if (t === undefined || this.now - t > buffer) return false;
    this.pressed.delete(a);
    return true;
  }
}

export class Bot {
  readonly pad = new Pad();
  readonly look = { yaw: 0, pitch: 0 };
  readonly hero: Mover;
  /** ticks run */
  n = 0;

  constructor(readonly place: Place, at: Vec, facing = Math.PI) {
    this.hero = new Mover(place, at, facing);
    this.run(0.1);
  }
  /** world stick: x east, z south, whatever the camera does */
  stick(x: number, z: number) {
    const s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw);
    this.pad.move.x = c * x - s * z;
    this.pad.move.y = -s * x - c * z;
  }
  tick() {
    this.hero.tick(this.pad, this.look);
    this.place.phys.step();
    this.pad.now += M.tick;
    this.n++;
  }
  /** run on for `secs`, or until `stop` says so; true when it did */
  run(secs: number, stop?: () => boolean): boolean {
    for (let i = Math.round(secs / M.tick); i > 0; i--) { this.tick(); if (stop?.()) return true; }
    return false;
  }
  remove() { this.place.phys.removeCapsule(this.hero.cap); this.place.phys.step(); }
}

const BARE: PlaceGeo = { solids: [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 50, z: 0 } };
/** a bare test rig: a 60 m floor at y 50 and whatever boxes are given */
export async function rig(boxes: BoxCol[] = [], more: Partial<PlaceGeo> = {}): Promise<Place> {
  const all = [box(0, 49.5, 0, 30, 0.5, 30), ...boxes];
  return new Place(await Physics.create(), { ...BARE, ...more, solids: all.map((b) => ({ ...b, tone: 'wall' })) });
}
export const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
