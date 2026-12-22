// The insides of buildings, a storey of one building at a time. From far off its drawn rooms are the plain blocks they always
// were. Near him the blocks are put out of the way and the rooms come in: floors, walls, stairs and furniture. Nothing is waited
// for and no door is shut on him.
//
// Cost: a storey of 120 solids takes about 0.5 ms to put in; one a tick, unless he could be in it within a moment. Its walking
// routes are in the tiles already (src/ways): they were felt with every room in its place.
import { BODY_C } from '../metrics';
import type { Vec } from './hook';
import type { BoxCol, Physics } from './physics';

export interface RoomStorey { /** '<building>/<storey>' */ id: string; of: string; boxes: readonly BoxCol[]; min: Vec; max: Vec }
/** the renderer's half: a storey has come in, and its plain block is out of the way; or the other way round */
export interface RoomMeshes { add(s: RoomStorey): void; remove(s: RoomStorey): void }

/** it comes in this near and goes again at twice that (m); nearer than AT_ONCE it is not put off to a later tick. A metre up or down
 *  counts as UP: a floor lies between, so three storeys over him are as good as 30 m away */
export const NEAR = 30, FAR = 60, AT_ONCE = 8, UP = 2.5;

export class RoomStream {
  private readonly in_ = new Map<string, ReturnType<Physics['addStatic']>>();
  private readonly gone = new Set<string>();
  /** by the 32 m square of its middle, so that a city of a thousand rooms is not gone through every tick */
  private readonly near = new Map<string, RoomStorey[]>();
  constructor(private readonly phys: Physics, all: readonly RoomStorey[], private readonly meshes: RoomMeshes | null = null) {
    for (const r of all) for (let x = Math.floor((r.min.x - NEAR) / SQUARE); x <= Math.floor((r.max.x + NEAR) / SQUARE); x++) for (let z = Math.floor((r.min.z - NEAR) / SQUARE); z <= Math.floor((r.max.z + NEAR) / SQUARE); z++) { const k = `${x},${z}`, l = this.near.get(k); if (l) l.push(r); else this.near.set(k, [r]); }
    for (const r of all) this.by.set(r.id, r);
  }
  private readonly by = new Map<string, RoomStorey>();
  get loaded(): string[] { return [...this.in_.keys()]; }
  /** a building's storeys that are in */
  of(building: string): RoomStorey[] { return this.loaded.map((id) => this.by.get(id)!).filter((r) => r.of === building); }

  /** once a tick, before he moves. True: something he could touch in this very tick was not there yet, so let the world step once first */
  tick(p: Vec): boolean {
    for (const id of this.in_.keys()) if (away(this.by.get(id)!, p) > FAR) { this.out(this.by.get(id)!); break; }
    let put = 0, touch = false; const want: [number, RoomStorey][] = [];
    for (const r of this.near.get(`${Math.floor(p.x / SQUARE)},${Math.floor(p.z / SQUARE)}`) ?? []) { if (this.in_.has(r.id) || this.gone.has(r.of)) continue; const d = away(r, p); if (d <= NEAR) want.push([d, r]); }
    want.sort((a, b) => a[0] - b[0]);
    for (const [d, r] of want) { if (put && d > AT_ONCE) break; this.put(r); put++; if (d < 2.5) touch = true; }
    return touch;
  }
  private put(r: RoomStorey): void { this.in_.set(r.id, this.phys.addStatic(r.boxes)); this.phys.openRoom(r.id, true); this.meshes?.add(r); }
  private out(r: RoomStorey): void { this.phys.world.removeRigidBody(this.in_.get(r.id)!); this.in_.delete(r.id); this.phys.openRoom(r.id, false); this.meshes?.remove(r); }
  /** the building has fallen: its rooms with it, for good */
  removeBuilding(of: string): void { this.gone.add(of); for (const id of this.loaded) { const r = this.by.get(id)!; if (r.of === of) this.out(r); } }
  restoreBuilding(of: string): void { this.gone.delete(of); }
}
const SQUARE = 32;
const away = (r: RoomStorey, p: Vec): number => Math.hypot(Math.max(0, r.min.x - p.x, p.x - r.max.x), UP * Math.max(0, r.min.y - p.y - 2 * BODY_C, p.y - r.max.y), Math.max(0, r.min.z - p.z, p.z - r.max.z));
