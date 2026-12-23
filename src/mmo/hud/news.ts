// The large sign over a new contract tells of the one he has. Whoever takes one and is in the next district before the sign comes has another by then
// (a district's contract stays there), and the sign would tell of the place he has left.
import type { Note, Task } from '../state';

/** s until the list beside the picture has a contract that has just been told */
const LISTED = 0.5;
export class News {
  private readonly told = new WeakMap<Note, { at: number; place: string | null; listed: boolean }>();
  tells(n: Note, now: number, place: string | null): void { this.told.set(n, { at: now, place, listed: false }); }
  /** asked once a picture: is it behind him? (Something large that begins in the street may never stand in the list: it goes only with its place) */
  gone(n: Note, now: number, place: string | null, tasks: readonly Pick<Task, 'name'>[]): boolean {
    const was = n.type === 'task' && n.what === 'new' ? this.told.get(n) : undefined; if (!was) return false;
    if (tasks.some((t) => t.name === (n as { name: string }).name)) { was.listed = true; return false; }
    return was.listed || (place !== null && place !== was.place && now - was.at > LISTED);
  }
}
