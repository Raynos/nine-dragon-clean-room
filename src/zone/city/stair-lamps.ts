// The lamps over the landings of the main tower's stairs (their form and place: src/look/near/landing-lamp.ts), read from the city's file. Those flights stood in no light at all:
// whoever climbed them was a dark shape before a thousand lit windows. The tool that bakes the city's light asks here too (tools/city-light.ts), so light and body cannot part.
//
//   stairLamps(pieces, covers)   but for the dressed districts (`covers` of their cards), which have lamps of their own
//   lightAt(lamp)                its light, for the bake and for whoever stands under it (Dress.beside)
import { landingLamps, type LandingLamp } from '../../look/near/landing-lamp';
import type { Lamp } from '../../look/parts/shape';
import type { CityPiece } from '../../page/pieces';
import type { Box } from './district';

/** how strongly one burns, set by the pictures: the steps under it get a clear pool (pools.ts), and he stands out of the dark between two of them */ const POWER = 11; /** and so much of it goes into the baked field, for what is farther off: more, and the whole stair is evenly yellow */ export const BAKED = .07;
export function stairLamps(pieces: readonly Pick<CityPiece, 'id' | 'shape' | 'c' | 'size' | 'yaw'>[], covers: readonly Box[] = []): LandingLamp[] {
  const plates = pieces.flatMap(({ id, shape, c, size, yaw }) => (shape === 'box' ? [{ no: Number(id), x: c[0], y: c[1], z: c[2], l: size[0], h: size[1], w: size[2], yaw: yaw * Math.PI / 180 }] : []));
  return landingLamps(plates).filter(({ foot: [x, y, z] }) => !covers.some(({ min, max }) => x > min.x && x < max.x && y > min.y - .5 && y < max.y && z > min.z && z < max.z));
}
export const lightAt = ({ at, colour, reach }: LandingLamp): Lamp => ({ at, colour, power: POWER, reach, kind: 'lamp' });
