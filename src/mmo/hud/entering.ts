// When a place's name comes large over the picture: at once the first time he is there and after a journey, and later only once he has stayed. Who walks
// to and fro at a border, or cuts a corner through the next district, has not come in anywhere.

/** s in a place he has read the name of before, until it is told again; m between two pictures that nobody walks */
export const STAYED = 6, JUMP = 30;
/** s after a film without any name: what he has just seen is still in his eyes */ export const QUIET = 10;
type V = { readonly x: number; readonly y: number; readonly z: number };
export class Entering {
  private readonly read = new Set<string>(); private told: string | null = null; private is: string | null = null; private stays = 0; private at: V | null = null;
  private quiet = 0;
  /** a film is on */
  film(): void { this.quiet = QUIET; }
  /** once a picture: is the name to be told now? Nowhere (null) counts as nothing */
  tells(id: string | null, p: V, dt: number): boolean {
    if (this.quiet > 0) { this.quiet -= dt; return false; }
    const jumped = !!this.at && Math.hypot(p.x - this.at.x, p.y - this.at.y, p.z - this.at.z) > JUMP; this.at = { x: p.x, y: p.y, z: p.z };
    if (id === null) return false; if (id !== this.is || jumped) { this.is = id; this.stays = jumped ? STAYED : 0; } this.stays += dt;
    if (id === this.told || (this.read.has(id) && this.stays < STAYED)) return false;
    this.told = id; this.read.add(id); return true;
  }
}
