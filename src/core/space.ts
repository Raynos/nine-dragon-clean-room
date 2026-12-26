// The 500 m cube and its 64 m streaming cells. x and z run -half..half, y runs 0..size, up.
import { M } from '../metrics';
import type { BoxCol } from './physics';
import { endless } from './ends';

export const CUBE_HALF = M.cubeSize / 2;
export const CUBE_TOP = M.cubeSize;
/** cells a side: eight cubes of 64 m are 512 m, centred on the cube, the lowest starting at y 0 */
export const CELLS = Math.ceil(M.cubeSize / M.cellSize);
const ORIGIN_XZ = (-CELLS * M.cellSize) / 2;

export type CellId = `${number},${number},${number}`;

const index = (v: number) => Math.min(CELLS - 1, Math.max(0, Math.floor(v / M.cellSize)));
/** the cell a point is in; a point outside the cube belongs to the nearest cell */
export function cellOf(x: number, y: number, z: number): CellId {
  return `${index(x - ORIGIN_XZ)},${index(y)},${index(z - ORIGIN_XZ)}`;
}

/** the middle of a cell */
export function cellMid(id: CellId): { x: number; y: number; z: number } {
  const [i, j, k] = id.split(',').map(Number), s = M.cellSize;
  return { x: ORIGIN_XZ + (i + 0.5) * s, y: (j + 0.5) * s, z: ORIGIN_XZ + (k + 0.5) * s };
}

/** every cell the box round a ball of radius r touches */
export function cellsNear(x: number, y: number, z: number, r: number): CellId[] {
  const out: CellId[] = [];
  const x1 = index(x + r - ORIGIN_XZ), y1 = index(y + r), z1 = index(z + r - ORIGIN_XZ);
  for (let i = index(x - r - ORIGIN_XZ); i <= x1; i++) for (let j = index(y - r); j <= y1; j++) for (let k = index(z - r - ORIGIN_XZ); k <= z1; k++) out.push(`${i},${j},${k}`);
  return out;
}

/** one axis of a box, cut at the cell borders: [centre, half] each */
function spans(c: number, h: number, origin: number): [number, number][] {
  const out: [number, number][] = [];
  const end = c + h;
  for (let a = c - h; end - a > 1e-6;) {
    if (out.length > 4 * CELLS) { endless('a box cut at the cells\' borders', 4 * CELLS); break; }
    const i = Math.floor((a - origin) / M.cellSize + 1e-9);
    // what sticks out of the cube stays with the outermost cell
    const border = i < 0 ? origin + M.cellSize : i >= CELLS - 1 ? Infinity : origin + (i + 1) * M.cellSize;
    const b = Math.min(end, border);
    out.push([(a + b) / 2, (b - a) / 2]);
    a = b;
  }
  return out;
}

/** that part of an upright box that lies in the same cell as this point: a block and the pieces of it (BoxCol.was) are cut at the borders alike */
function within(w: NonNullable<BoxCol['was']>, x: number, y: number, z: number): NonNullable<BoxCol['was']> {
  const one = (c: number, h: number, origin: number, at: number): [number, number] => spans(c, h, origin).find(([m, k]) => Math.abs(at - m) <= k) ?? [c, h], [wx, hx] = one(w.x, w.hx, ORIGIN_XZ, x), [wy, hy] = one(w.y, w.hy, 0, y), [wz, hz] = one(w.z, w.hz, ORIGIN_XZ, z); return { x: wx, y: wy, z: wz, hx, hy, hz };
}
/**
 * Boxes sorted into their cells. An upright box is cut at the cell borders, so no cell's ground hangs on
 * its neighbour being loaded; a turned box, or one with a shape of its own (hull), goes whole to the cell its
 * middle is in (keep those small): half of it would still hang the whole shape about its own middle.
 */
export function boxesByCell<B extends BoxCol>(boxes: readonly B[]): Map<CellId, B[]> {
  const cells = new Map<CellId, B[]>();
  const put = (b: B) => {
    const id = cellOf(b.x, b.y, b.z), list = cells.get(id);
    if (list) list.push(b); else cells.set(id, [b]);
  };
  for (const b of boxes) {
    if (b.rot || b.hull) { put(b); continue; }
    for (const [x, hx] of spans(b.x, b.hx, ORIGIN_XZ)) for (const [y, hy] of spans(b.y, b.hy, 0)) for (const [z, hz] of spans(b.z, b.hz, ORIGIN_XZ)) put({ ...b, x, hx, y, hy, z, hz, ...(b.was && { was: within(b.was, x, y, z) }) });
  }
  return cells;
}
