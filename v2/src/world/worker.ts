// Builds cells off the main thread, so a load never costs a frame. One message in, one cell out.
import { PLAN, STORY } from '../city/plan';
import type { CellId } from '../core/space';
import { City, type LiveCell } from './generate';
import type { CellMesh } from './mesh';

export type Ask = { id: CellId; state: keyof typeof STORY; far: boolean };
export type Answer = { id: CellId; far: false; cell: LiveCell; ms: number } | { id: CellId; far: true; mesh: CellMesh; ms: number };

const scope = globalThis as unknown as { onmessage: (e: MessageEvent<Ask>) => void; postMessage(m: Answer, move: Transferable[]): void };
// (at once: the page is still loading)
const city = new City(PLAN);
const buffers = (m: CellMesh): Transferable[] => [m.pos.buffer, m.normal.buffer, m.tint.buffer, m.idx.buffer] as Transferable[];

scope.onmessage = ({ data }) => {
  const from = performance.now();
  if (data.far) {
    const mesh = city.far(data.id);
    scope.postMessage({ id: data.id, far: true, mesh, ms: performance.now() - from }, buffers(mesh));
  } else {
    const cell = city.live(data.id, STORY[data.state]);
    scope.postMessage({ id: data.id, far: false, cell, ms: performance.now() - from }, [...buffers(cell.mesh), (cell.tris!.verts as Float32Array).buffer, (cell.tris!.idx as Uint32Array).buffer] as Transferable[]);
  }
};
