// A section through Taiping, from the foundations below the Dry Channel
// up to the market. Boiler rooms and the laundry rise through the old
// fenced holes. The open slot beside the laundry still reaches the street.
import type { Build, Span } from '../places/build';
import { height, legs, type Edge } from './atlas';

export interface Core {
  x: Span; z: Span; base: number; top: number;
  through?: number; tint: number; pump?: boolean;
}

const at = (id: string) => legs(id)[0].y[0];
export const CHANNEL_BED = at('f1');
const foundation = at('f4') - 6;
export const CHANNEL_CORES: readonly Core[] = [
  { x: [-59, -54], z: [-4, .5], base: foundation, top: at('a5'), tint: 0x996249 },
  { x: [-39, -34], z: [-4, 3], base: foundation, through: at('a6'), top: at('a12'), tint: 0x317672, pump: true },
  { x: [-23, -17], z: [-2, 2], base: foundation, through: at('a8'), top: at('a3'), tint: 0x41877c },
  { x: [-3, 4], z: [0, 6], base: foundation, through: at('d1'), top: at('b1'), tint: 0x9b4831 },
];

// The hooks and their rails belong to the exposed edges only.
export function facesCore({ from, to }: Edge): boolean {
  // North side of Valve Floor now meets the workshop wall at grade.
  if (from[2] === 8 && to[2] === 8 && from[0] >= -44 && to[0] <= -10 &&
      from[1] === at('V3') && to[1] === from[1]) return true;
  return CHANNEL_CORES.some(({ x, z, through }) =>
    through === from[1] && through === to[1] && [from, to].every(([u, , v]) =>
      u >= x[0] && u <= x[1] && v >= z[0] && v <= z[1]));
}

// Extend the tiled banks to the next occupied floor above the channel.
export const BANKS: readonly Core[] = [
  { x: [-62, -50], z: [-10, -8.85], base: foundation, top: at('a5'), tint: 0xa0613c },
  { x: [-50, -28], z: [-10, -8.85], base: foundation, top: at('a6'), tint: 0x496661 },
  { x: [-28, 8], z: [-10, -8.85], base: foundation, top: at('a8'), tint: 0x6b8781 },
  { x: [-44, -28], z: [6.9, 8], base: foundation, top: at('a6'), tint: 0x9d5344 },
  { x: [-28, -10], z: [6.9, 8], base: foundation, top: at('a8'), tint: 0x9d5344 },
];

// The channel stair has a walkable sluice underneath it. Carry the
// stringers across that passage on four portals, keeping the centre free.
export const PORTALS = [-60.4, -55.5, -50.6, -45.7].map(x => ({
  x, foot: at('f4'), lintel: height(legs('f3')[0], x, 6) - .68,
}));

export function channelWalls(b: Build): void {
  for (const { x, z, base, top } of CHANNEL_CORES) b.box('slab', x, [base, top - .38], z, { ghost: true });
  // Above the painted flood line, set the wall back flush with the old
  // tile. Wide pilasters can run down to the foundations at bay joints.
  for (const { x, z, base, top } of BANKS) {
    const wall: Span = z[0] < 0 ? [z[0], z[0] + .04] : [z[1] - .04, z[1]];
    b.box('slab', x, [base, top - .38], wall, { ghost: true });
    b.box('slab', x, [CHANNEL_BED + 5.3, top - .38], z, { ghost: true });
  }
  for (const { x, foot, lintel } of PORTALS) {
    for (const z of [4.34, 7.66])
      b.box('slab', [x-.34, x+.34], [foot-.4, lintel], [z-.29, z+.29], { ghost: true });
    b.box('slab', [x-.35, x+.35], [lintel-.46, lintel+.13], [4.01, 7.99], { ghost: true });
  }
  // Between the wash house and the hot water main the return stair is
  // solid. Keep the alley underneath open at the foot of the flight.
  const flight = legs('a13')[0];
  for (let x = -27; x < -12; x += .5) {
    b.box('mint', [x, x+.5], [at('a8')-.43, height(flight, x+.5, 7)-.38], [6.1, 7.965]);
  }
}
