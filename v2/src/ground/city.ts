// The Sunny City: the Districts built by hand, joined into the one city the first slice is played in. It has nothing
// to do with the generated city (world/, city/): that one is leaving the game, District by District.
import type { Vec } from '../core/hook';
import { cutPlace, type CellData, type PlaceGeo } from '../core/place';
import type { CellSource } from '../core/stream';
import type { CellId } from '../core/space';
import type { Build, P3 } from '../places/build';
import type { Court, PlaceDef, Road } from '../places/types';

export const vec = (p: P3): Vec => ({ x: p[0], y: p[1], z: p[2] });
export function along(path: readonly P3[], t: number): Vec {
  const len = path.slice(1).map((b, i) => Math.hypot(b[0] - path[i][0], b[1] - path[i][1], b[2] - path[i][2]));
  let run = len.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, t)), i = 0;
  while (i < len.length - 1 && run > len[i]) run -= len[i++];
  const k = len[i] ? run / len[i] : 0, a = path[i], b = path[i + 1] ?? a;
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k };
}
const inPoly = (poly: readonly (readonly [number, number])[], x: number, z: number): boolean => {
  let on = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) on = !on; }
  return on;
};

export class HandCity implements CellSource {
  readonly stack: boolean = false;
  readonly builds = new Map<string, Build>();
  readonly geo: PlaceGeo;
  /** Only surveyed streets belong on the route map. Background buildings
   * physically catch a fall, but their roofs are outside the public paths. */
  readonly streets: PlaceGeo;
  readonly cells: Map<CellId, CellData>;
  readonly roads: readonly Road[];
  readonly courts: readonly Court[];
  private readonly spots = new Map<string, P3>();

  constructor(readonly places: readonly PlaceDef[], veils: PlaceGeo['veils'] = [], solids: PlaceGeo['solids'] = []) {
    const geo: PlaceGeo = { solids: [], veils: veils.slice(), anchors: [], updrafts: [], labels: [], spawn: vec(places[0].spawn.at) };
    for (const p of places) {
      const b = p.build();
      b.openTo(places.map((q) => q.id));
      const g = b.geo(geo.spawn);
      this.builds.set(p.id, b);
      // (one at a time: a wall of homes is thousands of parts, too many for one call)
      for (const s of g.solids) geo.solids.push(s);
      geo.veils!.push(...g.veils ?? []);
      geo.anchors.push(...g.anchors); geo.updrafts.push(...g.updrafts);
      for (const [role, at] of Object.entries(p.spots)) { if (this.spots.has(role)) throw new Error(`two places for ${role}`); this.spots.set(role, at); }
    }
    this.streets = geo;
    this.geo = solids.length ? { ...geo, solids: geo.solids.concat(solids) } : geo;
    this.cells = cutPlace(this.geo);
    this.roads = places.flatMap((p) => p.roads);
    this.courts = places.flatMap((p) => p.courts);
  }
  /** a role's place; 'road@0.3', a part of the way along a road; or the middle of a court */
  pointOf(w: string): Vec | null {
    const p = this.spots.get(w);
    if (p) return vec(p);
    const [id, part] = w.split('@'), road = this.roads.find((r) => r.id === id), court = this.courts.find((c) => c.id === id);
    if (road) return along(road.path, Number(part ?? 0.5));
    if (court) return { x: court.poly.reduce((a, v) => a + v[0], 0) / court.poly.length, y: court.y, z: court.poly.reduce((a, v) => a + v[1], 0) / court.poly.length };
    return null;
  }
  nameOf(w: string): string | null {
    const id = w.split('@')[0];
    return this.roads.find((r) => r.id === id)?.name ?? this.courts.find((c) => c.id === id)?.name ?? this.places.find((p) => p.id === w.split(/[:/]/)[0])?.name ?? null;
  }
  /** the court or the road under somebody's feet */
  streetAt(p: Vec): string | null {
    for (const c of this.courts) if (Math.abs(c.y - p.y) < 2.5 && inPoly(c.poly, p.x, p.z)) return c.id;
    let best: string | null = null, bd = Infinity;
    for (const r of this.roads) {
      for (let i = 0; i + 1 < r.path.length; i++) {
        const a = vec(r.path[i]), b = vec(r.path[i + 1]), dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        const d = Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z);
        if (d < Math.min(bd, r.wide / 2 + 2) && Math.abs(a.y + (b.y - a.y) * t - p.y) < 2.5) { bd = d; best = r.id; }
      }
    }
    return best;
  }
  /** changes whenever the shape of a District does, so a saved point is not trusted after it */
  shapeOf(w: string): string { const d = this.places.find((p) => p.id === w.split(/[:/]/)[0]); return d ? JSON.stringify([d.box, d.roads, d.courts, d.spots]) : ''; }
  stage(scene: string): { foot: P3; up: number } | null { return this.places.map((p) => p.stages?.[scene]).find(Boolean) ?? null; }
  perches(role: string): Vec[] { return this.places.flatMap((p) => p.perches?.[role] ?? []).map(vec); }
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
