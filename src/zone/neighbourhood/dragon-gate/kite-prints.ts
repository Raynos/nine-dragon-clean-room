// Reconcile a shelf of twelve negatives with a single hook in a district
// that streams in and out. The roll owns both the image and the gift.
import type { Object3D } from 'three/webgpu';
import type { Album, Photograph } from '../../../photos/album';
import type { Mount } from './mount';

type Make = (frame: Photograph) => Promise<Pick<Mount,'root'|'step'|'stop'|'drawn'>>;
const makePrint: Make = async frame => (await import('./mount')).mount(frame);

export class KitePrints {
  get drawn(): boolean { return !!this.displayed?.drawn; }
  waiting: string | null = null;
  shown: Photograph | null = null;
  private displayed: Awaited<ReturnType<Make>> | null = null;
  private version = -1;
  private generation = 0;
  private accepting = false;

  constructor(
    private readonly scene: Object3D,
    private readonly album: Album,
    private readonly changed: () => void,
    private readonly make = makePrint,
    private readonly prepare?: (root: Object3D) => Promise<void> | undefined,
  ) {}

  step(dt: number, nearby: boolean): void | Promise<void> {
    if (!nearby) {
      if (this.version !== -1) this.clear();
      return;
    }
    this.displayed?.step(dt);
    if (!this.accepting && this.version !== this.album.revision) return this.refresh();
  }

  private async refresh(): Promise<void> {
    const ticket = ++this.generation;
    const current = () => ticket === this.generation && this.version === this.album.revision;
    this.version = this.album.revision;
    const roll = await this.album.read();
    if (!current()) return;
    let next: Photograph | null = null, hanging: Photograph | null = null;
    for (const frame of roll) {
      if (frame.subject !== 'swallows' || !frame.paper) continue;
      if (frame.paper.given) {
        if (frame.paper.given > (hanging?.paper?.given ?? 0)) hanging = frame;
      } else if (!next || (frame.paper.lifted ?? frame.taken) > (next.paper?.lifted ?? next.taken)) next = frame;
    }
    if (this.waiting !== (next?.id ?? null)) {
      this.waiting = next?.id ?? null;
      this.changed();
    }
    if (hanging?.id === this.shown?.id) return;
    this.remove();
    if (!hanging) return;
    try {
      const displayed = await this.make(hanging);
      if (!current()) return displayed.stop();
      // Prepare both material pipelines off screen. The first close-up
      // should already see the clip and its photograph together.
      try { await this.prepare?.(displayed.root); }
      catch { displayed.stop(); return; }
      if (!current()) return displayed.stop();
      this.displayed = displayed;
      this.scene.add(displayed.root);
      this.shown = hanging;
      this.changed();
    } catch { /* A broken JPEG cannot keep the family from flying their kites. */ }
  }

  async give(id: string): Promise<boolean> {
    if (this.waiting !== id || this.accepting || this.version !== this.album.revision) return false;
    this.accepting = true;
    const ticket = ++this.generation;
    try {
      const gift = await this.album.present(id);
      if (ticket !== this.generation) return false;
      await this.refresh();
      return !!gift && this.shown?.id === id;
    } catch { return false; }
    finally { this.accepting = false; }
  }

  private remove(): void {
    this.displayed?.stop();
    this.displayed = null;
    if (this.shown) {
      this.shown = null;
      this.changed();
    }
  }

  clear(): void {
    this.generation++;
    this.version = -1;
    this.waiting = null;
    this.remove();
    this.changed();
  }
}
