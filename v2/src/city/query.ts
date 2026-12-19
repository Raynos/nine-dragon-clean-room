/**
 * Questions about the plan, fast enough to ask every frame: what is here, which
 * street is nearest, what Level is this ground, which Districts are next door.
 */
import {
  clamp01, inPoly, inPrism, lerp3, polyDist, segDist, triDist, wellAt,
} from './geom';
import { SHOP } from './open';
import type {
  CityPlan, District, DistrictId, Link, Overlook, Place, Prism, Sky, Stratum, Street, Vec3, Well, WellId,
} from './types';

/** What fills a point. 'building' is inside a District, 'mass' is filler. */
export type Fill =
  | 'outside' | 'landmark' | 'street' | 'place' | 'link' | 'well' | 'view-cut' | 'overlook' | 'building' | 'mass' | 'sky';

export interface Spot {
  readonly stratum: Stratum | null;
  readonly district: DistrictId | null;
  readonly well: WellId | null;
  readonly fill: Fill;
  readonly solid: boolean;
  /** Id of the Street, Place, Link or Landmark that fills the point. */
  readonly on: string | null;
}

export interface NearStreet {
  readonly street: Street | Place;
  readonly point: Vec3;
  readonly dist: number;
}

interface Segment {
  a: Vec3; b: Vec3; half: number; clear: number;
  /** Half the width above the shop fronts. */
  wide: number;
  street?: Street; link?: Link;
}

const CELL = 25;
const N = 20;
const cellOf = (v: number): number => Math.max(0, Math.min(N - 1, Math.floor(v / CELL)));

export class CityQuery {
  private readonly segs: Segment[][] = Array.from({ length: N * N * N }, () => []);
  private readonly places: Place[][] = Array.from({ length: N * N }, () => []);
  private readonly prisms: { prism: Prism; district: District }[][] = Array.from({ length: N * N }, () => []);
  private readonly allPrisms: { prism: Prism; district: District }[] = [];
  private readonly solids: { prism: Prism; id: string }[][] = Array.from({ length: N * N }, () => []);
  private readonly holes: Overlook[][] = Array.from({ length: N * N }, () => []);
  private readonly wells: { well: Well; box: [number, number, number, number] }[];
  private readonly skies: { sky: Sky; box: [number, number, number, number] }[];
  private readonly next = new Map<DistrictId, readonly DistrictId[]>();
  private readonly byId: Map<DistrictId, District>;

  constructor(readonly plan: CityPlan) {
    this.byId = new Map(plan.districts.map((d) => [d.id, d]));
    for (const district of plan.districts) {
      for (const prism of district.volumes) {
        this.allPrisms.push({ prism, district });
        this.eachColumn(prism.poly, 0, (c) => this.prisms[c].push({ prism, district }));
      }
      for (const prism of district.landmark.body) {
        this.eachColumn(prism.poly, 0, (c) => this.solids[c].push({ prism, id: district.landmark.id }));
      }
      for (const place of district.places) this.eachColumn(place.poly, 0, (c) => this.places[c].push(place));
      for (const street of district.streets) {
        this.addPath(street.path, { half: street.width / 2, wide: street.gap / 2, clear: street.open, street });
      }
    }
    for (const link of plan.links) {
      if (link.kind === 'stairs' || link.kind === 'ramp' || link.kind === 'bridge' || link.kind === 'ladder') {
        this.addPath(link.path, { half: link.width / 2, wide: link.width / 2, clear: link.kind === 'ladder' ? 2.5 : 4, link });
      }
    }
    for (const o of plan.overlooks) this.eachColumn([[o.a[0], o.a[2]], [o.b[0], o.b[2]]], o.half, (c) => this.holes[c].push(o));
    const boxOf = (s: { sections: Well['sections'] }): [number, number, number, number] => {
      const pts = s.sections.flatMap((k) => k.poly), xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
      return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    };
    this.wells = plan.wells.map((well) => ({ well, box: boxOf(well) }));
    this.skies = plan.skies.map((sky) => ({ sky, box: boxOf(sky) }));
    for (const d of plan.districts) {
      const near = new Set<DistrictId>();
      for (const l of plan.links) {
        if (l.kind === 'train' || l.a.district === l.b.district) continue;
        if (l.a.district === d.id) near.add(l.b.district);
        if (l.b.district === d.id) near.add(l.a.district);
      }
      this.next.set(d.id, [...near]);
    }
  }

  district(id: DistrictId): District {
    return this.byId.get(id)!;
  }

  /** Districts one Link away; the monorail and the 9:40 do not count. */
  neighbours(id: DistrictId): readonly DistrictId[] {
    return this.next.get(id)!;
  }

  stratumAt(y: number): Stratum | null {
    if (y < 0 || y > 500) return null;
    for (const s of this.plan.strata) if (y < s.y1) return s;
    return this.plan.strata[this.plan.strata.length - 1];
  }

  districtAt(x: number, y: number, z: number): District | null {
    for (const { prism, district } of this.prisms[column(x, z)]) if (inPrism(prism, x, y, z)) return district;
    return null;
  }

  wellAt(x: number, y: number, z: number): Well | null {
    for (const { well, box } of this.wells) {
      if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) continue;
      const poly = wellAt(well, y);
      if (poly && inPoly(poly, x, z)) return well;
    }
    return null;
  }

  /** Open to the sky: one of the openings over the streets, or in the outer face. */
  skyAt(x: number, y: number, z: number): string | null {
    for (const { sky, box } of this.skies) {
      if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) continue;
      const poly = wellAt(sky, y);
      if (poly && inPoly(poly, x, z)) return sky.id;
    }
    for (const f of this.plan.faces) if (x > f.from[0] && x < f.to[0] && y > f.from[1] && y < f.to[1] && z > f.from[2] && z < f.to[2]) return f.id;
    return null;
  }

  /** Roof height of the filler Mass here. */
  skylineAt(x: number, z: number): number {
    const i = Math.max(0, Math.min(9, Math.floor((x + 250) / 50)));
    const j = Math.max(0, Math.min(9, Math.floor((z + 250) / 50)));
    return this.plan.skyline[j][i];
  }

  at(x: number, y: number, z: number): Spot {
    const spot = (fill: Fill, on: string | null, district: District | null, well: Well | null): Spot => ({
      stratum: this.stratumAt(y), district: district?.id ?? null, well: well?.id ?? null, fill, on,
      solid: fill === 'landmark' || fill === 'building' || fill === 'mass',
    });
    if (Math.abs(x) > 250 || Math.abs(z) > 250 || y < 0 || y > 500) return spot('outside', null, null, null);
    const district = this.districtAt(x, y, z);
    const well = this.wellAt(x, y, z);
    const col = column(x, z);
    for (const s of this.solids[col]) if (inPrism(s.prism, x, y, z)) return spot('landmark', s.id, district, well);
    for (const p of this.places[col]) {
      if (y >= p.y && y <= p.y + p.clear && inPoly(p.poly, x, z)) return spot('place', p.id, district, well);
    }
    let onLink: string | null = null;
    for (const s of this.segs[cell(x, y, z)]) {
      const h = heightOver(s, x, y, z);
      if (h === null || h < 0 || h > s.clear) continue;
      if (s.street) return spot('street', s.street.id, district, well);
      onLink = s.link!.id;
    }
    if (onLink) return spot('link', onLink, district, well);
    if (well) return spot('well', null, district, well);
    for (const c of this.plan.viewCuts) {
      if (triDist([x, y, z], c.a, c.b, c.target) <= c.half) return spot('view-cut', null, district, well);
    }
    if (this.skyAt(x, y, z)) return spot('sky', null, district, well);
    for (const o of this.holes[col]) if (segDist([x, y, z], o.a, o.b) <= o.half) return spot('overlook', o.to, district, well);
    if (district) return spot('building', null, district, well);
    return spot(y > this.skylineAt(x, z) ? 'sky' : 'mass', null, null, null);
  }

  /** The street or bridge deck at this point, at most `thick` metres deep. */
  deckAt(x: number, y: number, z: number, thick = 0.8): string | null {
    for (const p of this.places[column(x, z)]) {
      if (y < p.y && y >= p.y - thick && inPoly(p.poly, x, z) && p.well === undefined) return p.id;
    }
    for (const s of this.segs[cell(x, y, z)]) {
      if (s.link?.kind === 'ladder') continue;
      const h = heightOver(s, x, y, z);
      if (h !== null && h < 0 && h >= -thick) return (s.street ?? s.link!).id;
    }
    return null;
  }

  /** The nearest street or public place, measured to its centreline or edge. */
  nearestStreet(x: number, y: number, z: number, max = 150): NearStreet | null {
    let best: NearStreet | null = null;
    let d = max;
    for (const district of this.plan.districts) {
      for (const p of district.places) {
        const dy = Math.abs(y - p.y);
        if (dy >= d) continue;
        const dist = Math.hypot(polyDist(p.poly, x, z), dy);
        if (dist < d) { d = dist; best = { street: p, point: [x, p.y, z], dist }; }
      }
    }
    const ci = cellOf(x + 250), cj = cellOf(y), ck = cellOf(z + 250);
    for (let r = 0; r < N && (r - 1) * CELL < d; r++) {
      for (let i = Math.max(0, ci - r); i <= Math.min(N - 1, ci + r); i++) {
        for (let j = Math.max(0, cj - r); j <= Math.min(N - 1, cj + r); j++) {
          for (let k = Math.max(0, ck - r); k <= Math.min(N - 1, ck + r); k++) {
            if (Math.max(Math.abs(i - ci), Math.abs(j - cj), Math.abs(k - ck)) !== r) continue;
            for (const s of this.segs[(i * N + j) * N + k]) {
              if (!s.street) continue;
              const t = project(s, x, y, z);
              const px = s.a[0] + (s.b[0] - s.a[0]) * t;
              const py = s.a[1] + (s.b[1] - s.a[1]) * t;
              const pz = s.a[2] + (s.b[2] - s.a[2]) * t;
              const dist = Math.hypot(x - px, y - py, z - pz);
              if (dist < d) { d = dist; best = { street: s.street, point: [px, py, pz], dist }; }
            }
          }
        }
      }
    }
    return best;
  }

  /** The Level of the ground here, 1 to 20. Filler takes the nearest District's. */
  levelAt(x: number, y: number, z: number): number {
    let d = this.districtAt(x, y, z);
    if (!d) {
      let best = Infinity;
      for (const { prism, district } of this.allPrisms) {
        const dy = Math.max(0, prism.y0 - y, y - prism.y1);
        if (dy >= best) continue;
        const dist = Math.hypot(dy, polyDist(prism.poly, x, z));
        if (dist < best) { best = dist; d = district; }
      }
    }
    const { levelFrom: a, levelTo: b, levels } = d!;
    const t = project({ a, b }, x, y, z);
    return Math.min(levels[1], levels[0] + Math.floor(t * (levels[1] - levels[0] + 1)));
  }

  private addPath(path: readonly Vec3[], seg: Omit<Segment, 'a' | 'b'>): void {
    for (let i = 0; i + 1 < path.length; i++) {
      const s: Segment = { ...seg, a: path[i], b: path[i + 1] };
      const lo = (k: 0 | 2): number => cellOf(Math.min(s.a[k], s.b[k]) - s.wide + 250);
      const hi = (k: 0 | 2): number => cellOf(Math.max(s.a[k], s.b[k]) + s.wide + 250);
      const y0 = cellOf(Math.min(s.a[1], s.b[1]) - 1), y1 = cellOf(Math.max(s.a[1], s.b[1]) + s.clear);
      for (let x = lo(0); x <= hi(0); x++) {
        for (let y = y0; y <= y1; y++) for (let z = lo(2); z <= hi(2); z++) this.segs[(x * N + y) * N + z].push(s);
      }
    }
  }

  private eachColumn(poly: Prism['poly'], pad: number, add: (cell: number) => void): void {
    const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
    for (let x = cellOf(Math.min(...xs) - pad + 250); x <= cellOf(Math.max(...xs) + pad + 250); x++) {
      for (let z = cellOf(Math.min(...zs) - pad + 250); z <= cellOf(Math.max(...zs) + pad + 250); z++) add(x * N + z);
    }
  }
}

const column = (x: number, z: number): number => cellOf(x + 250) * N + cellOf(z + 250);
const cell = (x: number, y: number, z: number): number => (cellOf(x + 250) * N + cellOf(y)) * N + cellOf(z + 250);

function project(s: { a: Vec3; b: Vec3 }, x: number, y: number, z: number): number {
  const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], dz = s.b[2] - s.a[2];
  const l2 = dx * dx + dy * dy + dz * dz;
  return l2 ? clamp01(((x - s.a[0]) * dx + (y - s.a[1]) * dy + (z - s.a[2]) * dz) / l2) : 0;
}

/** Height of a point over a segment's deck, or null if it is beside it. */
function heightOver(s: Segment, x: number, y: number, z: number): number | null {
  const dx = s.b[0] - s.a[0], dz = s.b[2] - s.a[2];
  const l2 = dx * dx + dz * dz;
  const t = l2 ? clamp01(((x - s.a[0]) * dx + (z - s.a[2]) * dz) / l2) : 0;
  const p = lerp3(s.a, s.b, t);
  const off = Math.hypot(x - p[0], z - p[2]);
  if (off > (y - p[1] >= SHOP ? s.wide : s.half)) return null;
  if (s.link?.kind === 'ladder') {
    // A ladder shaft is open over its whole climb.
    const top = Math.max(s.a[1], s.b[1]), low = Math.min(s.a[1], s.b[1]);
    return y >= low && y <= top + s.clear ? 0 : null;
  }
  return y - p[1];
}

/** First thing between two points, or null if the line is clear. */
export function blocker(q: CityQuery, from: Vec3, to: Vec3, step = 0.5): { at: Vec3; by: string } | null {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const n = Math.ceil(len / step);
  for (let i = 1; i < n; i++) {
    const p = lerp3(from, to, i / n);
    const spot = q.at(p[0], p[1], p[2]);
    if (spot.solid) return { at: p, by: spot.on ?? `${spot.fill}${spot.district ? ` of ${spot.district}` : ''}` };
    const deck = q.deckAt(p[0], p[1], p[2]);
    if (deck) return { at: p, by: deck };
  }
  return null;
}
