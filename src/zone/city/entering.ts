// A district that he comes near on foot. Put into the picture as a whole it stopped it for a quarter of a second and more: three.js composes a
// shader for each material it has not met, and sends its pictures to the card, all in the one picture that shows them first. So its things enter
// one after the other: at most one with a new material in each picture, seen or not, and of the others as many as are quickly sent.
import type * as THREE from 'three/webgpu';
import type { Ground } from '../grounds';

/** bytes of corners sent in one picture */
const SENT = 1_500_000;
function bytes(o: THREE.Object3D, sent: WeakSet<object>): number {
  const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
  if (!g?.attributes) return 0;
  let n = 0;
  for (const a of [...Object.values(g.attributes), g.index]) {
    if (!a) continue;
    const buffer = 'isInterleavedBufferAttribute' in a ? a.data : a;
    if (sent.has(buffer)) continue;
    n += buffer.array?.byteLength ?? 0;
    sent.add(buffer);
  }
  return n;
}

export class Entering {
  // Several views of one set of stalls share their vertex and index buffers.
  private readonly sent = new WeakSet<object>();
  private readonly left: THREE.Object3D[] = []; private lately: THREE.Object3D[] = [];
  /** hides all that would be drawn of it. What its look has hidden itself stays its own business */
  constructor(group: THREE.Object3D) { group.traverseVisible((o) => { if ((o as THREE.Mesh).material) this.left.push(o); }); for (const o of this.left) o.visible = false; }
  /** once a picture. True: all of it is in */
  next(met: WeakSet<THREE.Material>): boolean {
    for (const o of this.lately) o.frustumCulled = true; this.lately = [];
    for (let room = SENT, fresh = false; this.left.length && room > 0 && !fresh;) {
      const o = this.left.shift()!; o.visible = true; room -= bytes(o, this.sent); if (o.frustumCulled) { o.frustumCulled = false; this.lately.push(o); }
      for (const m of [(o as THREE.Mesh).material].flat()) if (!met.has(m)) { met.add(m); fresh = true; }
    }
    return !this.left.length && !this.lately.length;
  }
  all(): void { for (const o of this.left.splice(0)) o.visible = true; for (const o of this.lately.splice(0)) o.frustumCulled = true; }
}

/** The bodies its first bands need, by the name of their kind: made while he is still on his way, or the first enemy he sees stops the picture. A body is used again, so the most that one camp needs is enough */
export function bodiesFor(zone: Pick<Ground, 'camps'> | null | undefined): Readonly<Record<string, number>> | null {
  const most: Record<string, number> = {};
  for (const c of zone?.camps ?? []) { const mine: Record<string, number> = {}; for (const f of c.bands[0] ?? []) { const id = f.own?.id ?? f.kind; most[id] = Math.max(most[id] ?? 0, (mine[id] = (mine[id] ?? 0) + 1)); } }
  return Object.keys(most).length ? most : null;
}
