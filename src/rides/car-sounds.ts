// Sounds in the carriage's frame. The voice gets a world point at the
// instant of contact. No queued timers that can follow Ren out of a cut.
import type { Vec } from '../core/hook';
import { clamp, Rng } from '../core/rng';
import { CABLE_CAR, HATCH } from '../move/cars';
import type { SfxId } from '../audio/types';

export function cabinDoor(before: number, open: number, hit: (id: SfxId) => void): void {
  if (before === open) return;
  if (before === 0 || before === 1) hit('cabin-slide');
  if (open === 0) hit('cabin-seal');
  if (open === 1) hit('cabin-buffer');
}

// At the hanger one of the rubber treads has a flat spot. Radius from
// cable-look.ts. Count distance in both directions and ignore jumps on load.
const TURN = 2 * Math.PI * .4;

export class CabinSounds {
  private readonly rng = new Rng('line three, loose gutter');
  private next = .28;
  private last?: number;
  private roll = 0;
  constructor(private readonly sound: (id: SfxId, at: Vec) => void) {}

  draw(dt: number, car: Vec, eye: Vec, rain: number, open = false): void {
    const travel = Math.abs(car.z - (this.last ?? car.z));
    this.last = car.z;
    if (!(dt > 0)) return;
    const x = eye.x - car.x, z = eye.z - car.z;
    const { roof, hx, hz } = CABLE_CAR;
    if (Math.abs(z) > hz + 4 || Math.abs(x) > hx + 3 || Math.abs(eye.y - car.y - 1.5) > 5) return;
    if (travel > 0 && travel < .25 + dt * 5) {
      this.roll += travel;
      if (this.roll >= TURN) {
        this.roll %= TURN;
        this.sound('cabin-truck', { x: car.x - .24, y: car.y + roof, z: car.z + hz - .2 });
      }
    }
    if (rain < .04) return;
    // The gaps in each burst are irregular. Faster rain shortens the wait,
    // never spawns a whole backlog on resuming a suspended tab.
    this.next -= Math.min(dt, .16) * Math.min(rain, 1.6);
    if (this.next > 0) return;
    this.next = this.rng.range(.16, .56);
    const u = clamp(x, -.91, .91) + this.rng.range(-1.52, 1.52);
    const v = clamp(z, -hz + 3.2, hz - 3.2) + this.rng.range(-3, 3);
    if (open && Math.abs(u - HATCH.x) <= HATCH.half && Math.abs(v - HATCH.z) <= HATCH.half) return;
    this.sound('cabin-rain', { x: car.x + u, y: car.y + roof - .014, z: car.z + v });
  }
}
