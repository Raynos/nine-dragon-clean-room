import { CARS, HALF, PITCH } from '../course/car-plan';
import { CARRIAGE } from '../course/cars';
import type { RideSpec } from '../core/rides';
import type { Build, P3 } from '../places/build';
import { DISTRICTS, RAIL, legs, type District } from './atlas';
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
  return { district, at, wait: towards(edge + 1.6), edge, towards, sideX, sideZ, door, floor };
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
  for (const centre of [-PITCH, 0, PITCH]) {
    for (const sign of [-1, 1]) {
      const t = centre + sign * 1.18;
      strip(edge + 0.34, edge + 1.75, 0.002, 0.01, t, t + 0.09, 'gold');
    }
    const [a, , c] = towards(edge + 2);
    b.hook('platform-' + district + '-' + centre, [x + u * edge + v * centre, y + 0.1, z + v * edge - u * centre], [a + v * centre, y, c - u * centre]);
  }
}
export function stackRail(): RideSpec {
  return {
    id: 'monorail', kind: 'rail', loop: false, radius: 10, car: CARRIAGE,
    cars: CARS.length, pitch: PITCH, skin: 'train', view: 1,
    corners: RAIL.line.map(vec),
    stops: PLATFORMS.map(({ district, at, door }) => ({ id: DISTRICTS[district].name, at: vec(at), doors: [door] })),
  };
}
