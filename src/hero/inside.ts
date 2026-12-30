import type { BufferGeometry, Mesh, Object3D } from 'three/webgpu';
import type { Hero } from './hero';

/** Look from within the collar. Keep the rig, its shadow contacts,
 * the real grips and everything attached to them in the scene. */
export class Inside {
  private gear: BufferGeometry | null = null;
  private start = 0;
  private count = 0;
  private readonly away: Object3D[] = [];

  show(him: Hero): void {
    him.group.visible = true;
    for (const part of him.group.children) {
      if (!part.visible || part.type === 'Bone' || part.name === 'skin') continue;
      if (part.name === 'gear' && him.cuffs) {
        const g = this.gear = (part as Mesh).geometry;
        this.start = g.drawRange.start;
        this.count = g.drawRange.count;
        g.setDrawRange(0,him.cuffs);
      } else {
        this.away.push(part);
        part.visible = false;
      }
    }
  }

  /** Before the next pose. A fitted head may switch detail at any turn. */
  restore(): void {
    if (this.gear) this.gear.setDrawRange(this.start,this.count);
    this.gear = null;
    for (const part of this.away) part.visible = true;
    this.away.length = 0;
  }
}
