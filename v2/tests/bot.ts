// A hand on the pad for tests: presses the same buttons core/input.ts reads, on the hero's own clock.
import { Mover, type Controls, type MoveAction } from '../src/actors/mover';
import type { Vec } from '../src/core/hook';
import { Physics, type BoxCol } from '../src/core/physics';
import { Place, type PlaceGeo } from '../src/core/place';
import { M } from '../src/metrics';
import { STICK_R, Thumbs, type ThumbLayout, type ThumbSink } from '../src/ui/thumbs';

export class Pad implements Controls {
  move = { x: 0, y: 0 };
  now = 0;
  private down = new Map<MoveAction, number>();
  private pressed = new Map<MoveAction, number>();

  /** the stick: x right, y forward */
  push(x: number, y: number) { this.move.x = x; this.move.y = y; }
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

/** The same hand, but on glass: every press and push is a finger on the touch layout, and it has two thumbs. */
export class ThumbPad extends Pad implements ThumbSink {
  readonly thumbs: Thumbs;
  private right: MoveAction | null = null;
  private left = false;
  constructor(layout: ThumbLayout) { super(); this.thumbs = new Thumbs(this, layout); }

  override push(x: number, y: number) {
    const { x: x0, y: y0 } = this.thumbs.layout.rest;
    if (!this.left) { this.thumbs.down(1, x0, y0); this.left = true; }
    this.thumbs.move(1, x0 + x * STICK_R * 1.05, y0 - y * STICK_R * 1.05);
  }
  override press(a: MoveAction) {
    if (a === 'sprint') throw new Error('no such button');
    if (this.right && this.right !== a) throw new Error(`one thumb, two buttons: ${this.right} and ${a}`);
    const b = this.thumbs.layout.buttons[a];
    this.right = a;
    this.thumbs.down(2, b.x + 5, b.y - 6);
  }
  override release(a: MoveAction) { if (this.right === a) { this.right = null; this.thumbs.up(2); } }

  setTouchMove(x: number, y: number) { super.push(x, y); }
  readonly turned = { x: 0, y: 0 };
  addTouchLook(dx: number, dy: number) { this.turned.x += dx; this.turned.y += dy; }
  set(a: MoveAction, down: boolean) { if (down) super.press(a); else super.release(a); }
}

export class Bot {
  /** whose hands the next bots get */
  static hands: () => Pad = () => new Pad();
  readonly pad = Bot.hands();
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
    this.pad.push(c * x - s * z, -s * x - c * z);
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
