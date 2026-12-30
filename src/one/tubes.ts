// Eight trays, four pairs reflected down the aisle. The car translates
// without turning, so the distances to its own walls never need updating.
import type { Vec } from '../core/hook';
import { smooth } from '../core/rng';
import { ceiling } from '../faces/ceiling';
import { CABIN, TUBES } from '../look/kit/car';
import { roundOf } from '../look/light/round';
import { lends } from '../zone/city/now';

const y = TUBES.y, power = 1.85, colour = [1, .83, .62] as const;
const pairs = [-1, 1].flatMap(e => TUBES.at.map(row => {
  const z = row * e;
  // The pressed metal tray above each downward-facing tube blocks the
  // upward lobe. Leave room for the shadow filter inside the 30 cm roof.
  const shade = roundOf((dx, dy, dz) => Math.min(
    6, CABIN.x / Math.abs(dx),
    (dy > 0 ? .075 : y) / Math.abs(dy),
    (dz > 0 ? CABIN.z - z : CABIN.z + z) / Math.abs(dz),
  ));
  return { z, shade };
}));

export class Tubes {
  private lit = false;
  private readonly lamps = pairs.map(p => ({ ...p, at: [0, 0, 0] as [number, number, number], colour, power: 0 }));

  /** His feet in the cabin, the cabin in the city. The four lamps are
   * free again before he draws his sword on top of the car. */
  follow(feet: Vec, car: Vec): void {
    const amount = (1 - smooth(9, 15, Math.hypot(feet.x, feet.y, feet.z))) * (1 - smooth(1.65, 2.72, Math.abs(feet.y)));
    if (!amount) { this.stop(); return; }
    for (const l of this.lamps) {
      l.at[0] = car.x; l.at[1] = car.y + y; l.at[2] = car.z + l.z;
      l.power = amount * power;
    }
    ceiling.follow(car, CABIN, TUBES, colour, amount);
    lends(this.lamps); this.lit = true;
  }
  stop(): void { if (this.lit) { this.lit = false; ceiling.stop(); lends(null); } }
}
