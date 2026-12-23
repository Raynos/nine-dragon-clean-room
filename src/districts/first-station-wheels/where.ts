// The walkway between the three great wheels, in numbers: the fight's ground (yip.ts), and what the nave (nave.ts) is built round. Metres, y 0 its iron floor.
// He comes in from +z, by the back door; the double doors are at -z. In the city it lies half a turn round, behind the wooden wall of the First Station: `city` and `solidIn` say where.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** `hx` half its width; `near` the back door's end, `far` the doors; `at` where she stands, `doors` where she stops the ball; `piers` their middles along it, each 3.6 m
 *  square, on both sides. The wheels stand on its one side, 30 m tall, in the gaps between the piers, and their arms come through a slot of its floor */
export const WALK = {
  hx: 2.75, near: 14, far: -16, at: V(0, 0, 2.5), doors: V(0, 0, -13.4), piers: [10.75, 2.25, -6.25, -14.75], pier: 3.6,
  gaps: [{ z: 6.5, from: 0 }, { z: -2, from: 0.35 }, { z: -10.5, from: 0.7 }].map(({ z, from }) => ({ at: V(0, 0, z), aside: -11.4, up: 3, r: 15, arms: 12, every: 3.4, from })),
} as const;

/** where its zero lies in the city, half a turn round */
export const AT: Vec = { x: -64.05, y: 7.2, z: -75 }, TURN = 180;
/** a place of it in the city's metres, a way he faces, and a box of it */
export const city = ({ x, y, z }: Vec): Vec => ({ x: AT.x - x, y: AT.y + y, z: AT.z - z }), faces = (yaw: number): number => yaw + Math.PI;
/** and back: a place of the city in its own metres */
export const home = ({ x, y, z }: Vec): Vec => ({ x: AT.x - x, y: y - AT.y, z: AT.z - z });
export const boxIn = <T extends Vec>(b: T): T => ({ ...b, ...city(b) });
export const solidIn = (b: Solid): Solid => boxIn(b);
/** the same as a matrix, for what is drawn in its own metres */
export const PLACE = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(AT.x, AT.y, AT.z);
/** the water's top, the roof, the doors' half width and height, and the back door: half its width, and its height */
export const NAVE = { water: -1.9, roof: 34, door: 1.75, doorHigh: 3.4, back: { half: 0.75, high: 2.3 } } as const;
/** the wooden wall is the hall's (first-station/hall.ts): here the iron ends before it, and the planks of this side stand */
export const END = WALK.far + 0.46;
/** the station's own pumps, old and green, in a row on a ledge along the wall: the ledge's middle, its floor, and the first and the last of them (z) */
export const PUMPS = { x: 14.65, half: 1.05, y: 0, from: 8.6, to: -4.6, n: 6 } as const;
/** the grating over the wheels' tops: its middle, its floor, where his handwheel and hers are (z), and where the river comes down */
export const GANTRY = { x: WALK.gaps[0]!.aside, half: 1.5, y: 19.7, near: 13.4, far: -15, mine: -13.6, hers: 12, falls: 12.6 } as const;
/** the end of the drains outside the back door: how far it goes on (z), and where he stands and knocks */
export const DRAIN = { to: WALK.near + 7, half: 1.1, high: 2.5, knock: V(0, 0, WALK.near + 4) } as const;
