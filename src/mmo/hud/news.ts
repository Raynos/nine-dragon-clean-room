// The large sign over a new contract tells of the one he has. Whoever takes one and is in the next district before the sign comes has another by then
// (a district's contract stays there), and the sign would tell of the place he has left. So with a district's own name: flying he is in the next one
// while the last one still stands there large, and the round map beside it said another.
import type { Note, Task } from '../state';

/** s until the list beside the picture has a contract that has just been told */
const LISTED = 0.5;
export class News {
  private readonly told = new WeakMap<Note, { at: number; place: string | null; listed: boolean }>();
  private readonly names_ = new WeakMap<Note, string>();
  tells(n: Note, now: number, place: string | null): void { this.told.set(n, { at: now, place, listed: false }); }
  /** the large name of the district he has come into: it stands only as long as the map says so too */
  names(n: Note, place: string): void { this.names_.set(n, place); }
  /** asked once a picture: is it behind him? (Something large that begins in the street may never stand in the list: it goes only with its place) */
  gone(n: Note, now: number, place: string | null, tasks: readonly Pick<Task, 'name'>[], airborne = false): boolean {
    // He has left the lookout. Keep the discovery in the log and
    // clear the space just ahead of him for steering and landing.
    if (airborne && n.type === 'found') return true;
    const own = this.names_.get(n); if (own !== undefined) return place !== null && place !== own;
    const was = n.type === 'task' && n.what === 'new' ? this.told.get(n) : undefined; if (!was) return false;
    if (tasks.some((t) => t.name === (n as { name: string }).name)) { was.listed = true; return false; }
    return was.listed || (place !== null && place !== was.place && now - was.at > LISTED);
  }
}
