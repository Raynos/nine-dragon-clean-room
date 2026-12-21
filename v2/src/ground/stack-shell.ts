// Mesh, player and camera share the cut skyline, including the light wells,
// the kite launch and the rooms cut into the first layer of housing.
import { citySkin, Skin } from '../cityscape/faces';
import type { BoxCol, Veil } from '../core/physics';
import type { Solid } from '../core/place';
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
  const m = Skin.pitch;
  const lo = (v: number) => Math.floor((v - 9) / m), hi = (v: number) => Math.ceil((v + 9) / m);
  const axis = (i: number) => [Math.min(...near.map(b => lo(b[i]))), Math.max(...near.map(b => hi(b[i + 1])))];
  const [l, r] = axis(0), [n, s] = axis(2), [bottom, top] = axis(4);
  const shell: Veil[] = [];
  merge(l, r, n, s, bottom, top, near, lo, hi, b => {
    // Fixtures project below the slab. The extra clearance is camera-only.
    shell.push({ ...b, y: b.y - .55, hy: b.hy + .55, fixed: true });
  });
  return saved = shell;
}

let mass: Solid[] | undefined;
/** The visible blocks themselves stop a fall, a climb and a projectile.
 * Include the full height of the city. Cropping around the authored floors
 * would create phantom roof edges and let gliders slip under the buildings. */
export function stackMass(): Solid[] {
  if (mass) return mass;
  const blocks: Solid[] = [];
  const m = Skin.pitch;
  const [x, y, z] = Skin.origin, side = Skin.side;
  const bounds = [x, x + side, z, z + side, y, y + side];
  const cell = (v: number) => v / m;
  merge(cell(x), cell(x + side), cell(z), cell(z + side), cell(y), cell(y + side),
    [bounds], cell, cell, b => blocks.push({ ...b, tone: 'wall' }));
  return mass = blocks;
}

function merge(l: number, r: number, n: number, s: number, bottom: number, top: number,
  near: number[][], lo: (v: number) => number, hi: (v: number) => number, put: (b: BoxCol) => void) {
  const skin = citySkin(), m = Skin.pitch;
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
    put({ x: (x + east) * m / 2, hx: (east - x) * m / 2, y: (y + high) * m / 2, hy: (high - y) * m / 2,
      z: (z + south) * m / 2, hz: (south - z) * m / 2 });
  }
}
