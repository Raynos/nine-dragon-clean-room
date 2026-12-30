import type { BufferGeometry, Mesh, Object3D } from 'three/webgpu';
import type { Hero } from './hero';

class Cut {
  private geometry: BufferGeometry | null = null;
  private start = 0;
  private count = 0;

  show(part: Object3D, end: number): void {
    const g = this.geometry = (part as Mesh).geometry;
    this.start = g.drawRange.start;
    this.count = g.drawRange.count;
    g.setDrawRange(0,end);
  }
  restore(): void {
    this.geometry?.setDrawRange(this.start,this.count);
    this.geometry = null;
  }
}

/** Look from within the collar. Keep the rig, its shadow contacts,
 * the real grips and everything attached to them in the scene. */
export class Inside {
  private readonly gear = new Cut();
  private readonly hem = new Cut();
  private readonly away: Object3D[] = [];

  show(him: Hero, down = false, finder = false): void {
    // A street photo excludes the photographer. Keep the offered palm
    // when the subject of a close-up is standing on that hand.
    if (finder && !him.idleHand?.weight) {
      him.group.visible = false;
      return;
    }
    him.group.visible = true;
    for (const part of him.group.children) {
      if (!part.visible || part.type === 'Bone' || part.name === 'skin') continue;
      if (part.name === 'gear' && him.cuffs) {
        this.gear.show(part,down ? him.coat : him.cuffs);
      } else if (down && part.name === 'cloth' && him.skirt) {
        this.hem.show(part,him.skirt);
      } else {
        this.away.push(part);
        part.visible = false;
      }
    }
  }

  /** Before the next pose. A fitted head may switch detail at any turn. */
  restore(): void {
    this.gear.restore();
    this.hem.restore();
    for (const part of this.away) part.visible = true;
    this.away.length = 0;
  }
}
