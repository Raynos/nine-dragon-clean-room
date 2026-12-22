// What the page can stand on. Each ground is a file of its own in grounds/, found by folder: to add one, add a file that
// exports `ground`. Data only: the page (engine.ts) draws it and the tests walk it.
import type { CatchGeo } from '../move/catches';
import type { Vec } from '../core/hook';
import type { PlaceGeo } from '../core/place';
import type { RoomStorey } from '../core/rooms';
import type { Tri } from './land';

/** a place to start from: ?at=<id> */
export interface Station { id: string; name: string; at: Vec; /** which way he looks: (sin, cos) */ facing: number }
/** Ground with one height a point, as triangles 2 m wide: hills. Everything else is boxes in `geo`. */
export interface Land { height(x: number, z: number): number; x0: number; z0: number; x1: number; z1: number; /** triangles of its own in place of the 2 m grid (rock.ts) */ mesh?(put: (t: Tri) => void): void }
export interface Built { geo: PlaceGeo; /** drawn rooms, a storey each; in `geo` plain blocks marked `room` stand in for them */ rooms?: RoomStorey[]; land?: Land; catches?: CatchGeo; stations: Station[] }
export interface Ground { id: string; name: string; /** not a place but a weight to measure loading and drawing with. It says so on the page, and the air check (tools/air.mjs) may pass it by */ load?: true; /** ms and boxes are read off the page's own corner */ make(): Built | Promise<Built> }

const files = import.meta.glob<{ grounds: Ground[] }>('./grounds/*.ts');
export async function allGrounds(): Promise<Ground[]> {
  return (await Promise.all(Object.keys(files).sort().map((k) => files[k]()))).flatMap((f) => f.grounds);
}
