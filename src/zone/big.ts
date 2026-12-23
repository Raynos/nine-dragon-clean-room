// The big events: one a district at most, each of its own kind, and each leaves its street another one than before, whether it was won, lost or walked past
// (docs/research/v2-for-real/story-v2/bosses-and-zone.md, 5). This is what all of them share: when one may come, that nothing else goes on meanwhile, what
// the save keeps of it, and the pay. What happens in it is the district's own: src/districts/<id>/event.ts exports it as `event` and nothing here names it.
//
// An event is made as soon as he comes into its district, all of it, and drawn once under the floor: when it begins nothing new comes into the picture.
// It never begins in a fight, a talk, a side story, a shower's place or before his eyes. If the page is closed in the middle nothing of it is written, and it
// comes again; how it ended is written in the same moment.
import type { Zone } from './open';
import eventsPart, { type Been, type How } from './parts/events';
import { street } from './people';

export type { Been, How };
export interface BigEvent {
  /** once for all; the save knows it by this */ id: string; name: string; /** nobody below it sees it */ level: number; /** only once that mission is done */ after?: string;
  /** s that he has been in the district before the first one */ first: number; /** s of play until it comes again, by how it ended last; Infinity: not by itself */ again: Readonly<Record<How, number>>;
  /** made, but not in the street yet: `?events=all` shows it */ shut?: true;
  /** `mends`: he has put right what was lost, by a short job of its own */ makes(o: Zone, mends: () => void): Promise<Staged>;
}
export interface Staged {
  /** may it begin now, from where he stands? Nobody may come into being before his eyes */ can(): boolean;
  begins(): void; /** once a tick while it is on, until it says how it ended */ tick(dt: number): How | null;
  /** once a tick while it is not on: what goes on after it, and what stands there since */ rests(dt: number, been: Been | null): void; draw?(dt: number): void;
  /** he leaves the district in the middle of it: how did it end? */ leaves(): How; end(): void;
}
/** s until it looks again where it could not begin */
const LOOKS = 1.5;
/** s ahead that the street's gathering is told of it and thins out; and for so long at most, by turns, while it cannot begin */
const SOON = 30, TOLD = 90;
/** the first one he wins is as long as a side story, and pays as one; every time after that it is an event of the street */
export const paysAs = (been: Been | null): 'side' | 'event' => (been?.won ? 'event' : 'side');
/** s until it is due; 0: now */
export const dueIn = (e: Pick<BigEvent, 'again'>, been: Been | null, played: number): number => (been ? Math.max(0, been.at + e.again[been.how] - played) : 0);

export class Big {
  on = false; private wait: number; private early = 0; private over = false; private readonly kept: Record<string, Been>;
  constructor(private readonly o: Zone, readonly event: BigEvent, private readonly staged: Staged) { this.wait = event.first; this.kept = o.visit.file.mine.get(eventsPart).been; }
  get been(): Been | null { return this.kept[this.event.id] ?? null; }
  private get may(): boolean { const { o, event: e } = this; return o.calm && !o.busy && street.event === null && o.haul.level >= e.level && (!e.after || o.visit.quests.done(e.after)) && dueIn(e, this.been, o.visit.earner.person.played) <= 0; }
  tick(dt: number): void {
    const { o, staged, event: e } = this; if (this.on) { const how = staged.tick(dt); if (how) this.ends(how); return; }
    staged.rests(dt, this.been); this.tells(dt); if ((this.wait -= dt) > 0) return; this.wait = LOOKS; if (!this.may || !staged.can()) return; this.on = true; street.event = e.id; this.hushes(); staged.begins(); o.mmo.note({ type: 'task', name: e.name, what: 'new' });
  }
  private tells(dt: number): void {
    const { o, event: e } = this, near = Math.max(this.wait, dueIn(e, this.been, o.visit.earner.person.played)) < SOON && street.event === null && o.haul.level >= e.level && (!e.after || o.visit.quests.done(e.after)); if (!near) { this.hushes(); return; }
    const told = this.early % (2 * TOLD) < TOLD; this.early += dt; if (told) street.soon ??= e.id; else if (street.soon === e.id) street.soon = null;
  }
  private hushes(): void { this.early = 0; if (street.soon === this.event.id) street.soon = null; }
  private ends(how: How): void {
    const { o, event: e, been } = this; this.on = false; if (street.event === e.id) street.event = null; if (how === 'won') o.haul.gives(o.visit.earner.errand(paysAs(been)), e.name, e.id);
    this.kept[e.id] = { how, at: o.visit.earner.person.played, won: (been?.won ?? 0) + (how === 'won' ? 1 : 0) }; if (how !== 'left') o.mmo.note({ type: 'task', name: e.name, what: how === 'won' ? 'done' : 'failed' }); o.soon();
  }
  /** what was lost is put right: from now on the street is as after a win, but it was a short job and is paid as one */
  mends(): void { const { o, event: e, been } = this; if (been?.how !== 'lost') return; this.kept[e.id] = { ...been, how: 'won', at: o.visit.earner.person.played }; o.haul.gives(o.visit.earner.errand('job'), e.name, e.id); o.soon(); }
  draw(dt: number): void { this.staged.draw?.(dt); }
  end(): void { if (this.over) return; this.over = true; this.hushes(); if (this.on) this.ends(this.staged.leaves()); this.staged.end(); }
}
