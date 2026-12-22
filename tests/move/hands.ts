// A hand on the pad for the climber: tests/bot.ts's pad, on his own clock, with the world slowed when he is.
import type { Vec } from '../../src/core/hook';
import { Physics, type BoxCol } from '../../src/core/physics';
import { Place, type PlaceGeo } from '../../src/core/place';
import { M } from '../../src/metrics';
import type { CatchGeo } from '../../src/move/catches';
import { Climber, type MoveEvent } from '../../src/move/climber';
import { Pad } from '../bot';

export class Hands {
  readonly pad = new Pad();
  readonly look = { yaw: 0, pitch: 0 };
  readonly hero: Climber;
  readonly seen: MoveEvent[] = [];
  /** seconds on the player's clock: in his last moment they are longer than his */
  real = 0;
  constructor(readonly place: Place, at: Vec, catches?: CatchGeo | Climber['catches'], facing = Math.PI) {
    this.hero = new Climber(place, at, facing, catches);
    this.hero.onMove = (e) => this.seen.push(e);
    this.run(0.1);
  }
  /** world stick: x east, z south, whatever the camera does */
  stick(x: number, z: number): void {
    const s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw);
    this.pad.push(c * x - s * z, -s * x - c * z);
  }
  tick(): void {
    this.real += M.tick / this.hero.pace;
    this.hero.tick(this.pad, this.look);
    this.place.phys.step();
    this.pad.now += M.tick;
  }
  run(secs: number, stop?: () => boolean): boolean {
    for (let i = Math.round(secs / M.tick); i > 0; i--) { this.tick(); if (stop?.()) return true; }
    return false;
  }
  saw(type: MoveEvent['type']): boolean { return this.seen.some((e) => e.type === type); }
  remove(): void { this.place.phys.removeCapsule(this.hero.cap); this.place.phys.step(); }
}

const BARE: PlaceGeo = { solids: [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } };
export const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
/** boxes and nothing else */
export async function yard(boxes: BoxCol[], more: Partial<PlaceGeo> = {}): Promise<Place> {
  return new Place(await Physics.create(), { ...BARE, ...more, solids: boxes.map((b) => ({ ...b, tone: 'wall' as const })) });
}
/** a floor with its top at `y` */
export const floor = (y: number, half = 40, x = 0, z = 0): BoxCol => box(x, y - 0.5, z, half, 0.5, half);
