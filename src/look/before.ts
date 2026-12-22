// A picture is smoothed over several frames (TRAA), and for that it asks where each point was one frame ago. Whoever moves points in
// `positionNode` has to answer. Left alone, three.js answers "where the unmoved shape lies": every edge is then mixed with the wrong place
// of the last picture, and what is drawn that way is jagged, has specks and holes, and loses its folds.
// NEEDED: solid things whose `positionNode` moves points (bent, turned, waved, or put in their place there).
// NOT needed: three's own SkinnedMesh and InstancedMesh, which answer for themselves; see-through things that write no speed (dark.clear);
// the phone's picture, which is not smoothed over time.
import * as THREE from 'three/webgpu';
import { Fn, positionPrevious } from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** the place of a point now, and with it the place it had: the same, if nobody says (right for whatever moves less than a pixel or two a frame; what is faster needs `before`) */
export const placed = (now: () => any, before?: () => any): any => (Fn as any)((builder: { needsPreviousData(): boolean }) => {
  const at = now().toVar();
  if (builder.needsPreviousData()) (positionPrevious as any).assign(before ? before() : at);
  return at;
})();
/** The same for a finished material: `steady(m)` after its `positionNode` is set. ONLY for what moves little in one picture. It says that a point stood
 *  still, and of a thing that flies that is worse than saying nothing: the scarf in a fast turn was further from a clean picture with it than without.
 *  Such a thing keeps its last places and gives them as `before` (src/hero/cloth.ts). */
export function steady<M extends THREE.Material>(m: M): M { const own = m as unknown as { positionNode: any }, now = own.positionNode; own.positionNode = placed(() => now); return m; }
