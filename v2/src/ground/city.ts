// The Sunny City: the Districts built by hand, joined into the one city the first slice is played in. It has nothing
// to do with the generated city (world/, city/): that one is leaving the game, District by District.
import type { Vec } from '../core/hook';
import { cutPlace, type CellData, type PlaceGeo } from '../core/place';
import type { CellSource } from '../core/stream';
import type { CellId } from '../core/space';
import type { Build, P3 } from '../places/build';
import type { Court, PlaceDef, Road } from '../places/types';

export const vec = (p: P3): Vec => ({ x: p[0], y: p[1], z: p[2] });

export class HandCity implements CellSource {
  readonly builds = new Map<string, Build>();
  readonly geo: PlaceGeo;
  readonly cells: Map<CellId, CellData>;
  readonly roads: readonly Road[];
  readonly courts: readonly Court[];
  private readonly spots = new Map<string, P3>();

  constructor(readonly places: readonly PlaceDef[]) {
    const geo: PlaceGeo = { solids: [], anchors: [], updrafts: [], labels: [], spawn: vec(places[0].spawn.at) };
    for (const p of places) {
      const b = p.build(), g = b.geo(geo.spawn);
      this.builds.set(p.id, b);
      // (one at a time: a wall of homes is thousands of parts, too many for one call)
      for (const s of g.solids) geo.solids.push(s);
      geo.anchors.push(...g.anchors); geo.updrafts.push(...g.updrafts);
      for (const [role, at] of Object.entries(p.spots)) { if (this.spots.has(role)) throw new Error(`two places for ${role}`); this.spots.set(role, at); }
    }
    this.geo = geo;
    this.cells = cutPlace(geo);
    this.roads = places.flatMap((p) => p.roads);
    this.courts = places.flatMap((p) => p.courts);
  }
  knows(role: string): boolean { return this.spots.has(role); }
  spot(role: string): Vec { const p = this.spots.get(role); if (!p) throw new Error(`no place in the Sunny City for ${role}`); return vec(p); }
  roles(): string[] { return [...this.spots.keys()]; }
  /** the District a point is in: where two boxes meet, the one it is deeper inside */
  at(p: Vec): PlaceDef | null {
    let best: PlaceDef | null = null, deep = -1;
    for (const d of this.places) {
      const { min, max } = d.box, k = Math.min(p.x - min[0], max[0] - p.x, p.y - min[1] + 4, max[1] - p.y, p.z - min[2], max[2] - p.z);
      if (k > deep) { deep = k; best = d; }
    }
    return best;
  }
  /** the corners of everything built, with a little air round it */
  get bounds(): { min: Vec; max: Vec } {
    const min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (const d of this.places) (['x', 'y', 'z'] as const).forEach((a, i) => { min[a] = Math.min(min[a], d.box.min[i]); max[a] = Math.max(max[a], d.box.max[i]); });
    return { min: { x: min.x - 2, y: min.y - 2, z: min.z - 2 }, max: { x: max.x + 2, y: max.y + 2, z: max.z + 2 } };
  }
  // ---- as core/stream.ts asks for it: everything is here already, so nothing is ever waited for
  has(id: CellId): boolean { return this.cells.has(id); }
  load(id: CellId): Promise<CellData> { return Promise.resolve(this.cells.get(id) ?? { boxes: [], anchors: [], updrafts: [] }); }
}
