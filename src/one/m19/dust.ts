// Zhen, grey with dust to the elbows: she has turned up the light at ten thousand doors before she comes down the aisle (mission 19, cutscene C5). It lies in the colours her body is
// made with, thick on hands and forearms and thin on the rest, so it costs nothing to draw.
import * as THREE from 'three/webgpu';
import { clamp, hash2 } from '../../core/rng';
import type { Hero } from '../../hero/hero';

/** linear; how thick it lies below the elbow, and everywhere else */
export const DUST19 = { grey: [0.19, 0.178, 0.16], arms: 0.78, rest: 0.07 } as const;
/** the bones from the elbow down: the forearm, and whatever hangs on it */
export const below = (bones: readonly THREE.Object3D[]): ReadonlySet<number> => { const all = new Set<number>(); bones.forEach((b, i) => { for (let o: THREE.Object3D | null = b; o; o = o.parent) if (/^fore[LR]$/.test(o.name)) { all.add(i); break; } }); return all; };
const done = new WeakSet<object>();
/** once for a body, before it is drawn */
export function dusty(b: Pick<Hero, 'group' | 'bones'>): void {
  if (done.has(b)) return; done.add(b); const arms = below(b.bones);
  b.group.traverse((o) => {
    const { geometry: g } = o as THREE.SkinnedMesh; if (!(o as THREE.SkinnedMesh).isSkinnedMesh) return; const c = g.getAttribute('color'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'); if (!c || !si || !sw) return;
    const to = c.clone(); for (let i = 0; i < to.count; i++) {
      let arm = 0; for (let k = 0; k < 4; k++) if (arms.has(si.getComponent(i, k))) arm += sw.getComponent(i, k); const { arms: a, rest } = DUST19, thick = clamp((rest + (a - rest) * arm) * (0.75 + 0.5 * hash2(i >> 3, 19)), 0, 0.9);
      for (let k = 0; k < 3; k++) to.setComponent(i, k, to.getComponent(i, k) * (1 - thick) + DUST19.grey[k]! * thick);
    }
    g.setAttribute('color', to);
  });
}
