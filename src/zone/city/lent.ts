// The four lamps of the rooms (indoors.ts), lent to something large that a story puts up outside, a house front or a yard: what it hangs up itself is in no
// district's list, and a list that changes makes both grids of the light anew. So of all its lamps the four nearest to the eye burn, and the next ones as one goes on.
import type { CityLight } from '../../look/light/light';
import { TEXELS } from '../../look/light/round';
import { SPARE } from './indoors';

/** a lamp outside: where in the city, its colour, its power by evening */
export interface Lends { at: readonly [number, number, number]; colour: readonly [number, number, number]; power: number;
  /** A lamp in a moving room brings its own shade and eases its own power. */
  shade?: Float32Array;
}
/** how much less of it in full day */
const DAY = 0.8;
/** nothing stands in their way: they hang before a wall that the city's list of solids doesn't know */
const FREE = new Float32Array(TEXELS).fill(8);

export class Lent {
  lamps: readonly Lends[] | null = null; private was = false;
  /** once a picture, after the rooms. `first`: the place of the first of the four in the list; `room`: he is in one, and they burn there */
  draw(eye: { x: number; y: number; z: number }, light: Pick<CityLight, 'near' | 'carry' | 'fill'>, first: number, room: boolean): void {
    if (first < 0 || room || (!this.lamps && !this.was)) return;
    const far = ({ at: [x, y, z] }: Lends): number => Math.hypot(x - eye.x, y - eye.y, z - eye.z), lamps = this.lamps ?? [], k = 1 - DAY * (light.fill.value as number);
    // Where all fit, keep each in its slot. Crossing the centre of a
    // carriage must not exchange and upload four maps of the same walls.
    const near = lamps.length > SPARE.length ? [...lamps].sort((a, b) => far(a) - far(b)) : lamps;
    SPARE.forEach((s, i) => {
      const l = near[i], lamp = first + i; if (!l) { light.near.shade(lamp, null); light.carry(lamp, ...s.at); return; }
      light.near.shade(lamp, l.shade ?? FREE, !!l.shade); light.carry(lamp, ...l.at); light.near.tint(lamp, l.colour[0] * l.power * k, l.colour[1] * l.power * k, l.colour[2] * l.power * k);
    });
    this.was = !!this.lamps;
  }
}
