// The engine study's own test block (docs/research/v2-for-real/sketch/engine/levels.ts): streets stacked on one another over a
// 64 m square, with houses, a stair from each to the next and an open shaft through all of them. Ten levels 8 m apart, as the
// city has them, and two 3 m apart, for code that must not take one level for another.
import { turn, type BoxCol } from '../../core/physics';
import type { Solid } from '../../core/place';
import type { Built, Ground } from '../ground';

const HALF = 32, HOLE = 6;
export interface Stack { solids: Solid[]; y0: number; gap: number; n: number }
/** `gap`: metres from one street to the next. `mx`, `mz`: its middle */
export function stack(n: number, gap: number, mx = 0, mz = 0, y0 = 60): Stack {
  // (half a street's thickness: concrete that carries itself to the next post, as tools/air.mjs reckons it)
  const solids: Solid[] = [], run = Math.max(8, gap * 1.6), a = Math.atan2(gap, run), T = gap > 4 ? 0.35 : 0.3;
  const put = (x: number, y: number, z: number, hx: number, hy: number, hz: number, tone: Solid['tone'] = 'floor', rot?: BoxCol['rot']) => { solids.push({ x: x + mx, y, z: z + mz, hx, hy, hz, tone, ...(rot ? { rot } : {}) }); };
  for (let i = 0; i < n; i++) {
    const y = y0 + i * gap, side = i % 2 ? 1 : -1, from = -side * 24, top = i > 0 ? { x0: from - 3, x1: from + 3, z0: -run / 2, z1: run / 2 } : null;
    // the street in strips round the shaft, and round the stair that comes up through it
    for (let x = -HALF; x < HALF; x += 2) for (let z = -HALF; z < HALF;) {
      const cut = (w: number): boolean => i > 0 && ((Math.abs(x + 1) < HOLE && Math.abs(w + 1) < HOLE) || (!!top && x + 1 > top.x0 && x + 1 < top.x1 && w + 1 > top.z0 && w + 1 < top.z1));
      if (cut(z)) { z += 2; continue; }
      let e = z; while (e < HALF && !cut(e)) e += 2;
      put(x + 1, y - T, (z + e) / 2, 1, T, (e - z) / 2); z = e;
    }
    for (const [hx, hz] of [[-14, -20], [14, -20], [-14, 20], [14, 20], [0, -24], [0, 24], [-27, -22], [27, -22], [-27, 22], [27, 22]]) put(hx, y + gap / 2 - T, hz, 4, gap / 2 - T, 4, 'wall');
    // what holds the next street where no house does: the corners of the shaft, and both sides of the stairs
    if (i < n - 1) for (const sx of [-1, 1]) for (const [px, pz] of [[7, -7], [7, 7], [19.5, -9], [19.5, 0], [19.5, 9], [30, -9], [30, 0], [30, 9]]) put(sx * px, y + gap / 2 - T, pz, 0.4, gap / 2 - T, 0.4, 'wall');
    if (i < n - 1) put(side * 24, y + gap / 2 - 0.2 * Math.cos(a), 0, 2.5, 0.2, Math.hypot(run, gap) / 2 + 0.2, 'floor', turn('x', -a));
  }
  return { solids, y0, gap, n };
}
const built = (n: number, gap: number) => (): Built => {
  const s = stack(n, gap), at = (i: number) => ({ x: 10, y: s.y0 + i * gap + 0.05, z: 10 });
  return { geo: { solids: s.solids, anchors: [], updrafts: [], labels: [], spawn: at(0) },
    // (the lowest street is paved on it, and it goes 16 m further out: who falls off a high one lands somewhere)
    land: { height: () => s.y0 - 0.2, x0: -HALF - 16, z0: -HALF - 16, x1: HALF + 16, z1: HALF + 16 }, stations: [{ id: 'low', name: 'Lowest street', at: at(0), facing: Math.PI }, { id: 'mid', name: 'Half way up', at: at(n >> 1), facing: Math.PI }, { id: 'top', name: 'Highest street', at: at(n - 1), facing: Math.PI }] };
};
export const grounds: Ground[] = [{ id: 'levels', name: 'Ten streets, 8 m apart', make: built(10, 8) }, { id: 'close', name: 'Two streets, 3 m apart', make: built(2, 3) }];
