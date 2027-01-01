// Reconcile a shelf of twelve negatives with a single hook in a district
// that streams in and out. The roll owns both the image and the gift.
import type { Object3D } from 'three/webgpu';
import type { Album, Photograph } from '../../../photos/album';
import type { Mount } from './mount';

type Card = Pick<Mount,'root'|'step'|'stop'|'drawn'> & Partial<Pick<Mount,'proof'|'unpack'>>;
type Make = (frame: Photograph) => Promise<Card>;
type Reserved = { frame: Photograph; left: number; stock?: Promise<Card | null>; flat?: Card };
const makePrint: Make = async frame => (await import('./mount')).mount(frame);

export class KitePrints {
  get drawn(): boolean { return !!this.displayed?.drawn; }
  waiting: string | null = null;
  shown: Photograph | null = null;
  private displayed: Card | null = null;
  private reserved: Reserved | null = null;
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
    if (this.accepting) return;
    if (this.version !== this.album.revision) return this.refresh();
    // Let a passing visitor leave without paying for a second sheet.
    // The compiler can work off stage while the courier walks up.
    const r = this.reserved;
    if (!r) return;
    if (!r.stock && (r.left -= dt) <= 0) {
      r.stock = this.enlarge(r.frame);
      void r.stock.then(card => {
        if (!card || this.reserved !== r) return;
        r.flat = card;
        r.left = 2;
        card.proof?.(this.scene);
      });
    }
    // A lost device or a suppressed pass must not leave a second
    // submission running for the rest of the visit.
    if (r.flat && (r.flat.drawn || (r.left -= dt) <= 0)) {
      r.flat.unpack?.();
      r.flat = undefined;
    }
  }

  private async enlarge(frame: Photograph): Promise<Card | null> {
    let card: Card | undefined;
    try {
      card = await this.make(frame);
      await this.prepare?.(card.root);
      return card;
    } catch {
      card?.stop();
      return null;
    }
  }

  private release(): void {
    void this.reserved?.stock?.then(card => card?.stop());
    this.reserved = null;
  }

  private async refresh(gift?: Photograph | null): Promise<void> {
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
    // Only a successful, matching handover may claim a prepared copy.
    // A new wash or removal from the roll discards the old enlargement.
    const r = this.reserved;
    const reuse = r && gift && hanging?.id === gift.id && gift.id === r.frame.id &&
      gift.taken === r.frame.taken && gift.paper?.lifted === r.frame.paper?.lifted &&
      gift.paper?.exposure === r.frame.paper?.exposure && this.shown?.id !== gift.id;
    if (!reuse) this.release();
    this.reserved = next ? { frame: next, left: .36 } : null;
    if (this.waiting !== (next?.id ?? null)) {
      this.waiting = next?.id ?? null;
      this.changed();
    }
    if (hanging?.id === this.shown?.id) return;
    this.remove();
    if (!hanging) return;
    let displayed = reuse && r.stock ? await r.stock : null;
    if (!displayed && current()) displayed = await this.enlarge(hanging);
    if (!displayed) return;
    if (!current()) return displayed.stop();
    displayed.unpack?.();
    this.displayed = displayed;
    this.scene.add(displayed.root);
    this.shown = hanging;
    this.changed();
  }

  async give(id: string): Promise<boolean> {
    if (this.waiting !== id || this.accepting || this.version !== this.album.revision) return false;
    this.accepting = true;
    const ticket = ++this.generation;
    try {
      const gift = await this.album.present(id);
      if (ticket !== this.generation) return false;
      await this.refresh(gift);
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
    this.release();
    this.remove();
    this.changed();
  }
}
