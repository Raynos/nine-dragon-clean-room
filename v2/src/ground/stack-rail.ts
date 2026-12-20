import { CARS, HALF, PITCH } from '../course/car-plan';
import { CARRIAGE } from '../course/cars';
import type { RideSpec } from '../core/rides';
import type { Track } from '../core/track';
import type { Build, P3 } from '../places/build';
import { SLICE } from '../../../docs/v2/stack-plan.slice.mjs';
import { DISTRICTS, FLOORS, RAIL, SQUARE_Y, height, legs, type District } from './atlas';
import { vec } from './city';

// The near edge of the platform determines which side of the car opens.
// Cars run back in reverse, so their local left never swaps on a return trip.
const stops = { square: 's13', station: 'T4', market: 'k1', steps: 'e1' };
export const PLATFORMS = RAIL.stops.map(([district, x, z]) => {
  const floor = legs(stops[district as keyof typeof stops])[0];
  const y = floor.y[0], [x0, x1, z0, z1] = floor.floor;
  const dx = Math.max(x0, Math.min(x1, x)) - x, dz = Math.max(z0, Math.min(z1, z)) - z;
  const sideX = Math.sign(dx), sideZ = Math.sign(dz), edge = Math.hypot(dx, dz);
  const at: P3 = [x, y, z];
  const towards = (distance: number): P3 => [x + distance * sideX, y, z + distance * sideZ];
  const leg = RAIL.line.findIndex(([a, b, c], i) => {
    const end = RAIL.line[i + 1];
    if (!end) return false;
    const [j, k, l] = end;
    return Math.hypot(x - a, y - b, z - c) + Math.hypot(x - j, y - k, z - l) < Math.hypot(j - a, k - b, l - c) + 0.01;
  });
  if (leg < 0 || !!dx === !!dz || edge < HALF.x || edge > HALF.x + 1) throw new Error('Misplaced platform at ' + district);
  const [a, , c] = RAIL.line[leg], [j, , l] = RAIL.line[leg + 1];
  const door = (l - c) * sideX - (j - a) * sideZ > 0 ? 0 : 1;
  const canopy = { length: district === 'station' ? 34 : 27.52, width: sideX ? x1 - x0 : z1 - z0,
    height: 4.66, thickness: .26, overhang: .06 };
  return { district, at, wait: towards(edge + 1.6), edge, towards, sideX, sideZ, door, floor, canopy,
    name: DISTRICTS[district].name, zh: DISTRICTS[district].zh };
});

export function buildPlatform(b: Build, district: District): void {
  const p = PLATFORMS.find((s) => s.district === district);
  if (!p) return;
  const { at: [x, y, z], sideX: u, sideZ: v, edge, towards } = p;
  const length = 13.8;
  const strip = (start: number, end: number, lo: number, hi: number, from: number, to: number, paint: 'metal' | 'gold' | 'dark') => {
    const a = towards(start), c = towards(end);
    b.box(paint, [a[0] + v * from, c[0] + v * to], [y + lo, y + hi], [a[2] - u * from, c[2] - u * to], { soft: hi > 0 });
  };
  // 12 cm clearance, even on the three narrower platforms.
  strip(HALF.x + 0.12, edge, -0.29, 0, -length, length, 'metal');
  strip(edge + 0.16, edge + 0.31, 0.002, 0.01, -length, length, 'gold');
  // Elevated views from the platform stay beneath the roof and fare
  // boards. These stops are only for the lens. A train, hook or rider
  // passing the edge of a platform must remain free of the overhang.
  const { width, length: span, height, thickness, overhang } = p.canopy;
  const shade = (t: number, depth: number, w: number, d: number, low: number) => {
    const [a, , c] = towards(depth), left = a + v * t, back = c - u * t;
    const hx = Math.abs(v * w + u * d) / 2, hz = Math.abs(u * w + v * d) / 2;
    b.screen([left - hx, left + hx], [y + low, y + height + thickness / 2], [back - hz, back + hz], true);
  };
  shade(0, edge + width / 2, span, width + overhang * 2, 4.18);
  for (const sign of [-1, 1]) shade(6.42 * sign, edge + width / 2, .2, 2.33, 3.49);
  for (const centre of [-PITCH, 0, PITCH]) {
    shade(centre, edge + .62, centre ? 3.46 : 4.08, .2, 3.45);
    for (const sign of [-1, 1]) {
      const t = centre + sign * 1.18;
      strip(edge + 0.34, edge + 1.75, 0.002, 0.01, t, t + 0.09, 'gold');
    }
    const [a, , c] = towards(edge + 2);
    b.hook('platform-' + district + '-' + centre, [x + u * edge + v * centre, y + 0.1, z + v * edge - u * centre], [a + v * centre, y, c - u * centre]);
  }
}

// Piers stand on a solid tenement, never on a route or a landing.
export function pierSites(track: Track) {
  const sites: { s: number; base: number }[] = [];
  for (let s = 3; s < track.length - 2; s += 2) {
    const { x, y, z } = track.at(s);
    let base = -Infinity;
    for (const b of SLICE.mass) {
      const top = b.max[1] + SQUARE_Y;
      if (top > y - 3 || top <= base || top < y - 36) continue;
      if (x - 0.86 < b.min[0] || x + 0.86 > b.max[0] || z - 0.86 < b.min[2] || z + 0.86 > b.max[2]) continue;
      base = top;
    }
    if (!Number.isFinite(base)) continue;
    const occupied = FLOORS.some((f) => {
      const [x0, x1, z0, z1] = f.floor;
      return x + 1.55 > x0 && x - 1.55 < x1 && z + 1.55 > z0 && z - 1.55 < z1 &&
        Math.min(...f.y) - 0.45 < y - 1 && Math.max(...f.y) + f.h > base;
    });
    if (!occupied) { sites.push({ s, base }); s += 12; }
  }
  return sites;
}

// Support a long span over occupied floors from above. The riser is offset
// past the swinging end of a car. Keep the arm below the train and at least
// 3.4 m above anyone under it. Search both sides for the nearest ceiling.
export function bearings(track: Track) {
  const piers = pierSites(track);
  const hangers: { s: number; side: number; x: number; z: number; top: number }[] = [];
  for (let i = 1; i < piers.length; i++) {
    const from = piers[i - 1].s, gap = piers[i].s - from, count = Math.ceil(gap / 21);
    for (let j = 1; j < count; j++) {
      let best: (typeof hangers)[number] | null = null, cost = Infinity;
      for (let ds = -5; ds <= 5; ds += 1) for (const side of [1, -1]) {
        const s = from + j * gap / count + ds, p = track.at(s);
        const scale = side * 4.35 / Math.hypot(p.dx, p.dz), x = p.x + scale * p.dz, z = p.z - scale * p.dx;
        let top = Infinity;
        for (const { min, max } of SLICE.mass) {
          if (x < min[0] || x > max[0] || z < min[2] || z > max[2] || max[1] + SQUARE_Y < p.y) continue;
          top = Math.min(top, min[1] + SQUARE_Y);
        }
        for (const f of FLOORS) {
          const [x0, x1, z0, z1] = f.floor;
          if (Math.max(x, p.x) + 0.44 < x0 || Math.min(x, p.x) - 0.44 > x1 ||
              Math.max(z, p.z) + 0.44 < z0 || Math.min(z, p.z) - 0.44 > z1) continue;
          const y = height(f, x, z);
          if (y > p.y - 6 && y < p.y - 1) { top = -Infinity; break; }
          if (x < x0 - 0.47 || x > x1 + 0.47 || z < z0 - 0.47 || z > z1 + 0.47 || y <= p.y - 6) continue;
          top = Math.min(top, y - 0.18);
        }
        const length = top - p.y, score = length + Math.abs(ds) * 5;
        if (length > 4.5 && length < 65 && score < cost) {
          best = { s, side, x, z, top };
          cost = score;
        }
      }
      if (best) hangers.push(best);
    }
  }
  return { piers, hangers };
}

export interface StackRailSpec extends RideSpec {
  platforms: typeof PLATFORMS;
  bearings: typeof bearings;
}
export function stackRail(): StackRailSpec {
  return {
    id: 'monorail', kind: 'rail', loop: false, radius: 10, car: CARRIAGE,
    cars: CARS.length, pitch: PITCH, skin: 'train', view: 1,
    corners: RAIL.line.map(vec), platforms: PLATFORMS, bearings,
    stops: PLATFORMS.map(({ district, at, door }) => ({ id: DISTRICTS[district].name, at: vec(at), doors: [door] })),
  };
}
