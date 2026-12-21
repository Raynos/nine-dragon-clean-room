// Mesh and camera share the cut skyline, including the light wells,
// the kite launch and the rooms cut into the first layer of housing.
import { citySkin, Skin } from '../cityscape/faces';
import type { Veil } from '../core/physics';
import { FLOORS, RAIL } from './atlas';

let saved: Veil[] | undefined;
export function stackShell(): Veil[] {
  if (saved) return saved;
  // Nine metres covers a portrait arm at full downward pitch. Include
  // the rider standing on a carriage, from each station through the bends.
  const near = FLOORS.map(({ floor, y }) => [...floor, Math.min(...y), Math.max(...y) + 2]);
  for (let i = 1; i < RAIL.line.length; i++) {
    const [x, y, z] = RAIL.line[i], [a, b, c] = RAIL.line[i - 1];
    near.push([Math.min(x, a), Math.max(x, a), Math.min(z, c), Math.max(z, c), Math.min(y, b), Math.max(y, b) + 5]);
  }
  const skin = citySkin(), m = Skin.pitch;
  const lo = (v: number) => Math.floor((v - 9) / m), hi = (v: number) => Math.ceil((v + 9) / m);
  const axis = (i: number) => [Math.min(...near.map(b => lo(b[i]))), Math.max(...near.map(b => hi(b[i + 1])))];
  const [l, r] = axis(0), [n, s] = axis(2), [bottom, top] = axis(4);
  const at = (x: number, y: number, z: number) => x - l + (r - l) * (z - n + (s - n) * (y - bottom));
  const full = new Uint8Array((r - l) * (s - n) * (top - bottom));
  for (const [a, b, c, d, e, f] of near)
    for (let x = lo(a); x < hi(b); x++) for (let z = lo(c); z < hi(d); z++) for (let y = lo(e); y < hi(f); y++)
      if (skin.inside((x + .5) * m, (y + .5) * m, (z + .5) * m)) full[at(x, y, z)] = 1;

  // Merge only complete runs, then rectangles, then consecutive storeys.
  // Keeping the volume intact costs far fewer queries than six face stops.
  const row = (x: number, end: number, y: number, z: number) => {
    for (; x < end; x++) if (!full[at(x, y, z)]) return false;
    return true;
  };
  const shell: Veil[] = [];
  for (let y = bottom; y < top; y++) for (let z = n; z < s; z++) for (let x = l; x < r; x++) {
    if (!full[at(x, y, z)]) continue;
    let east = x + 1, south = z + 1, high = y + 1;
    while (east < r && full[at(east, y, z)]) east++;
    while (south < s && row(x, east, y, south)) south++;
    up: while (high < top) {
      for (let k = z; k < south; k++) if (!row(x, east, high, k)) break up;
      high++;
    }
    for (let j = y; j < high; j++) for (let k = z; k < south; k++) full.fill(0, at(x, j, k), at(east, j, k));
    // Relief's lighting bars, cross-girders and paired mains hang as
    // far as 1.1 m below a service deck. They cross the train roof too.
    const low = y * m - 1.1;
    shell.push({ x: (x + east) * m / 2, hx: (east - x) * m / 2, y: (low + high * m) / 2, hy: (high * m - low) / 2,
      z: (z + south) * m / 2, hz: (south - z) * m / 2, fixed: true });
  }
  return saved = shell;
}
