// The ledge with the steel door in the bare rock at the north end of the Hanging Village's second street, in numbers. Its own metres: y 0 its floor, the door stands on z 0 with the
// rock behind it, the ledge goes out to +z; the stair's topmost landing joins it at -x. In the city it lies a quarter of a turn round: `city`, `faces` and `solidIn` say where.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** half the ledge's width and how far out it goes; the door: half its width, its height; the pipe over it, on which one can stand; how high the cast wall goes */
export const LEDGE = { hx: 4.5, out: 6.6, wall: 5, door: { hx: 1.7, high: 3.3 }, pipe: { y: 4.05, z: 0.62, r: 0.45, half: 3.7 } } as const;
/** where its zero lies in the city */
export const AT: Vec = { x: -177.4, y: 353.12, z: -167.45 }, TURN = 90;
/** a place of it in the city's metres, a way he faces there, and back */
export const city = ({ x, y, z }: Vec): Vec => V(AT.x + z, AT.y + y, AT.z - x), faces = (yaw: number): number => yaw + Math.PI / 2, home = ({ x, y, z }: Vec): Vec => V(AT.z - z, y - AT.y, x - AT.x);
/** a box of it that isn't turned, and one that may be (degrees), in the city's metres */
export const solidIn = (b: Solid): Solid => { if (b.rot) throw new Error('a turned solid on the ledge'); return { ...b, ...city(b), hx: b.hz, hz: b.hx }; };
export const boxIn = <T extends Vec & { hx: number; hz: number; yaw?: number }>(b: T): T => (b.yaw ? { ...b, ...city(b), yaw: b.yaw + TURN } : { ...b, ...city(b), hx: b.hz, hz: b.hx });
/** the same as a matrix, for what is drawn in its own metres */
export const PLACE = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(AT.x, AT.y, AT.z);
/** the gap in the landing's rope: from x to x, in the city's metres */
export const GAP = [-177.3, -175.7] as const;
/** The cable, thick as a man, from the foot of the mast on the kite ridge down over the whole valley, in over the door; so far (m) it hangs through in its middle */
export const CABLE = { from: V(181.5, 425.6, -208), to: city(V(0.9, 5.5, 0.3)), sag: 13 } as const;
/** `k` 0 to 1 of its way */
export const onCable = (k: number): Vec => { const { from: a, to: b, sag } = CABLE; return V(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - sag * 4 * k * (1 - k), a.z + (b.z - a.z) * k); };
