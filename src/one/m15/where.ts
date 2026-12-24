// Where the fifteenth mission lies in the city, and what of it is solid only for a while. The square is Dragon Gate's own; the path of planks hangs on the bare cliff over the
// Hanging Village; the anchor stands on that cliff's lip; the old palace is a hall of its own behind a red door on the ledge, in free air where nothing else is; and he runs out of
// it on to a ledge of the same cliff. Everything speaks its own metres (AtDoor, src/one/m3/where.ts). All but the last look along the city's axes.
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Physics } from '../../core/physics';
import type { Solid } from '../../core/place';
import { GridNav } from '../../foes/nav';
import { Doorway } from '../m3/where';

export const CITY = new Doorway(), /** (he comes in by the gate, from the north: its z runs against the city's) */ SQUARE_AT = new Doorway({ x: 1, y: 250, z: 94 }, Math.PI), PATH_AT = new Doorway({ x: -174.5, y: 375, z: -135 }), ANCHOR_AT = new Doorway({ x: -181, y: 400.05 - 26 * 0.34, z: -73 });
export const PALACE_AT = new Doorway({ x: -150, y: 372, z: -108 }), LEDGE_AT = new Doorway({ x: -165, y: 385.6, z: -69 }), /** its -z looks out over the valley, to the east */ RAIL_AT = new Doorway({ x: -169.9, y: 325.03, z: -68.2 }, -Math.PI / 2), /** the red door in the cliff behind that ledge */ DOOR_AT = new Doorway({ x: -181, y: 325.03, z: -66 }, Math.PI / 2);
/** where a stretch of it is begun or gone on with: the square, the village's topmost gallery, the boards under its houses, the red door on the ledge */
export const BACK_AT = { square: SQUARE_AT.to(0, 0.05, 7), path: { x: -175.6, y: 362.55, z: -154.2 }, under: { x: -174.95, y: 333.5, z: -125.4 }, supper: DOOR_AT.to(0, 0.05, 1.6) } as const satisfies Record<string, Vec>;

let supper = false;
/** he sits in the palace now: whatever else stands in its place (PALACE_AT) is neither drawn nor solid meanwhile */ export const atSupper = (): boolean => supper;
export const sitsDown = (is: boolean): void => { supper = is; };

/** Solids with a name that go and come back: planks, bars */
export interface Loose { gone(name: string): boolean; takes(name: string): void; puts(name: string, solids: readonly Solid[]): void }
/** in a place built from its solids (the tests), where each of them bears its name */
const named = (phys: Physics): Loose => ({ gone: (n) => phys.isGone(n), takes: (n) => { if (!phys.isGone(n)) phys.removeBuilding(n); }, puts: (n, all) => { if (!phys.isGone(n)) return; phys.restoreBuilding(n); const id = phys.loadedCells()[0]; if (id !== undefined) phys.addBuilding(id, n, all); } });
/** in the city, where a cell may go while he is near: each is a body of its own */
export class Laid implements Loose {
  private readonly on = new Map<string, ReturnType<Physics['addStatic']>>();
  constructor(private readonly phys: Physics, private readonly door: Doorway) {}
  gone(name: string): boolean { return !this.on.has(name); }
  takes(name: string): void { const b = this.on.get(name); if (b) { this.phys.removeBody(b); this.on.delete(name); } }
  puts(name: string, solids: readonly Solid[]): void { if (!this.on.has(name)) this.on.set(name, this.phys.addStatic(solids.map((s) => ({ ...s, ...this.door.to(s.x, s.y, s.z) })))); }
  clears(): void { for (const n of [...this.on.keys()]) this.takes(n); }
}
/** what a beat has to know of its place besides its own metres: where the fight's people are from there, and what they walk on */
export interface Stands { readonly door: Doorway; readonly loose: Loose; /** the city's own game: whoever fights hangs in its scene */ readonly city: Game; readonly nav: GridNav | undefined }
const known = new WeakMap<object, Stands>();
export const stands = (game: Game): Stands => known.get(game) ?? { door: CITY, loose: named(game.fight.phys), city: game, nav: undefined };
export const standsIn = (game: Game, s: Stands): void => { known.set(game, s); };
/** the ways on a floor of its own: the city's know nothing of it, and whoever has no floor under him counts as lost there */
export function ways(phys: Physics, door: Doorway, min: Vec, max: Vec): GridNav { phys.refreshQueries(); return new GridNav(phys, { min: door.to(min.x, min.y, min.z), max: door.to(max.x, max.y, max.z) }); }
