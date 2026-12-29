// The big events: one a district at most, each of its own kind, and each leaves its street another one than before, whether it was won, lost or walked past
// (docs/research/v2-for-real/story-v2/bosses-and-zone.md, 5). This is what all of them share: when one may come, that nothing else goes on meanwhile, what
// the save keeps of it, and the pay. What happens in it is the district's own: src/districts/<id>/event.ts exports it as `event` and nothing here names it.
//
// An event is made as soon as he comes into its district, all of it, and drawn once under the floor: when it begins nothing new comes into the picture.
// It never begins in a fight, a talk, a side story, a shower's place or before his eyes. A stage may keep its last safe handoff. Older events
// still begin again after a page close. The result and pay are kept in the same save.
import type { Zone } from './open';
import type { Den } from '../foes/dens';
import eventsPart, { type Been, type How } from './parts/events';
import { street } from './people';
import streetPart from './parts/street-life';
import { streetLife, type StreetEntry, type StreetPay, type StreetStep } from './street-life';

export type { Been, How };

/** The running story can be across the city. Leave its approach clear before sounding an
 * alarm and its hand free during work. A film or dialogue always owns the controls. */
export const storyHolds = (o: Zone, range = 3): boolean =>
  !!o.played || (!!o.busy && !(o.step >= range));
export interface BigEvent {
  /** once for all; the save knows it by this */ id: string; name: string; /** nobody below it sees it */ level: number; /** only once that mission is done */ after?: string;
  /** s that he has been in the district before the first one */ first: number; /** s of play until it comes again, by how it ended last; Infinity: not by itself */ again: Readonly<Record<How, number>>;
  /** made, but not in the street yet: `?events=all` shows it */ shut?: true;
  /** `mends`: he has put right what was lost, by a short job of its own */ makes(o: Zone, mends: () => void): Promise<Staged>;
  /** Leave a local witness in the same turn as a settlement or repair. */
  witnessed?(o: Zone, how: How): void;
}
export interface Staged {
  /** may it begin now, from where he stands? Nobody may come into being before his eyes */ can(): boolean;
  begins(): void; /** once a tick while it is on, until it says how it ended */ tick(dt: number): How | null;
  /** once a tick while it is not on: what goes on after it, and what stands there since */ rests(dt: number, been: Been | null): void; draw?(dt: number): void;
  /** Safe checkpoints are opt-in. Use both hooks together. Restore never creates a new occurrence. */
  save?(): StreetStep;
  /** Return an outcome instead of replaying anything when the handoff already settled. */
  resume?(saved: Readonly<StreetEntry>): How | void;
  /** Null suspends a resumable stage when its district unloads. */
  away?(): How | null;
  /** he leaves the district in the middle of it: how did it end? */ leaves(): How; end(): void;
}
/** Keep the roles of the attackers the player still owes a fight. Do not repay a beaten or yielded man. */
export function remaining(o: Zone, gangs: ReadonlyMap<string, Den>, except?: string): string[] {
  const { dens } = o.fight, roles: string[] = [];
  for (const [id, den] of gangs) {
    if (id === except || !dens.box(id) || dens.cleared(id)) continue;
    const men = dens.of(id);
    if (!men.length) {
      // The room has been saved after dispatch, before the fight has placed them.
      for (const f of den.foes) if (f.own) roles.push(f.own.id);
    } else for (const f of men) if (f.alive && !f.yielded) roles.push(f.kind.id);
  }
  return roles;
}
/** A checkpoint has no authority to call bosses or change a wave into a different kind of fight. */
export const returning = (s: Readonly<StreetEntry>): string[] => (s.threats ?? []).filter(role => role === 'cleaver' || role === 'runner' || role === 'docker');
/** Avoid a new save every tick from rounding drift between two clocks at 60 Hz. */
export const until = (o: Zone, seconds: number): number => Math.round((o.visit.earner.person.played + Math.max(0, seconds)) * 60) / 60;
/** s until it looks again where it could not begin */
const LOOKS = 1.5;
/** s ahead that the street's gathering is told of it and thins out; and for so long at most, by turns, while it cannot begin */
const SOON = 30, TOLD = 90;
/** the first one he wins is as long as a side story, and pays as one; every time after that it is an event of the street */
export const paysAs = (been: Been | null): 'side' | 'event' => (been?.won ? 'event' : 'side');
/** s until it is due; 0: now */
export const dueIn = (e: Pick<BigEvent, 'again'>, been: Been | null, played: number): number => (been ? Math.max(0, been.at + e.again[been.how] - played) : 0);

export class Big {
  on = false;
  private wait: number;
  private early = 0;
  private over = false;
  private readonly kept: Record<string, Been>;
  private readonly life: ReturnType<typeof streetLife> | null;
  private readonly id: string;
  private readonly resumable: boolean;
  private occurrence = 0;
  private checkpointIn = 0;
  private claim: StreetPay | undefined;
  constructor(private readonly o: Zone, readonly event: BigEvent, private readonly staged: Staged) {
    const mine = o.visit.file.mine;
    this.kept = mine.get(eventsPart).been;
    this.life = mine.parts?.some(p => p.id === streetPart.id) ? streetLife(o.visit) : null;
    this.id = 'event/' + event.id;
    this.resumable = !!(this.life && staged.save && staged.resume);
    const last = this.life?.read(this.id);
    this.occurrence = last?.occurrence ?? 0;
    this.wait = this.resumable && last && !last.result ? 0 : event.first;
    if (last?.pending === 'first' || last?.pending === 'repeat' || last?.pending === 'repair') this.claim = last.pending;
    if (this.resumable) o.visit.before.push(this.before);
  }
  get been(): Been | null { return this.kept[this.event.id] ?? null; }
  private may(resume: boolean): boolean {
    const { o, event:e } = this;
    // A warning must leave the whole approach clear. A handoff already in play uses the
    // same three metres as its clock and action so a reload cannot silently lose it.
    return o.calm && !storyHolds(o, resume ? 3 : 45) && street.event === null && o.haul.level >= e.level &&
      (!e.after || o.visit.quests.done(e.after)) && dueIn(e, this.been, o.visit.earner.person.played) <= 0;
  }
  /** A pending claim can survive a failed award. The old Been already counts the win. */
  private pays(): void {
    const { o, event: e, life, claim } = this;
    if (!claim) return;
    const grant = () => o.haul.gives(o.visit.earner.errand(claim === 'repair' ? 'job' : claim === 'first' ? 'side' : 'event'), e.name, e.id);
    if (life) life.pay(this.id, this.occurrence, claim, grant); else grant();
    this.claim = undefined; o.soon();
  }
  private readonly before = (): void => { if (this.on) this.checkpoint(); };
  private checkpoint(): boolean {
    return !!(this.resumable && this.life!.advance(this.id, this.occurrence, this.staged.save!()));
  }
  tick(dt: number): void {
    if (this.over) return;
    const { o, staged, event: e } = this;
    if (this.claim) this.pays();
    if (this.on) {
      const how = staged.tick(dt);
      if (how) this.ends(how);
      else if (this.resumable && (this.checkpointIn -= dt) <= 0) {
        this.checkpointIn = 1;
        if (this.checkpoint()) o.soon();
      }
      return;
    }
    staged.rests(dt, this.been); this.tells(dt);
    if ((this.wait -= dt) > 0) return;
    this.wait = LOOKS;
    const last = this.resumable ? this.life!.read(this.id) : undefined;
    const resume = last && !last.result ? last : undefined;
    if (!this.may(!!resume)) return;
    if (!resume && !staged.can()) return;
    if (!resume && this.resumable && !this.start('signal')) return;
    this.on = true; street.event = e.id; this.hushes();
    if (resume) {
      const settled = staged.resume!(resume);
      if (settled) { this.ends(settled, true); return; }
    } else staged.begins();
    if (this.resumable) { this.checkpoint(); o.soon(); }
    if (!resume) o.mmo.note({ type: 'task', name: e.name, what: 'new' });
  }
  private start(step: string): boolean {
    if (this.life && !this.life.start(this.id, { occurrence: this.occurrence + 1, step })) return false;
    ++this.occurrence; return true;
  }
  private tells(dt: number): void {
    const { o, event: e } = this, near = Math.max(this.wait, dueIn(e, this.been, o.visit.earner.person.played)) < SOON && street.event === null && o.haul.level >= e.level && (!e.after || o.visit.quests.done(e.after)); if (!near) { this.hushes(); return; }
    const told = this.early % (2 * TOLD) < TOLD; this.early += dt; if (told) street.soon ??= e.id; else if (street.soon === e.id) street.soon = null;
  }
  private hushes(): void { this.early = 0; if (street.soon === this.event.id) street.soon = null; }
  private off(): void { this.on = false; if (street.event === this.event.id) street.event = null; }
  private ends(how: How, fromSave = false): void {
    const { o, event: e, been } = this;
    if (!fromSave) this.checkpoint();
    this.off();
    // Original events restart after a page close. They need an identity only at settlement.
    if (!this.resumable && !this.start('end')) return;
    const pending = how === 'won' ? paysAs(been) === 'side' ? 'first' : 'repeat' : undefined;
    if (this.life && !this.life.finish(this.id, this.occurrence, { result: how, pending })) return;
    this.kept[e.id] = { how, at: o.visit.earner.person.played, won: (been?.won ?? 0) + (how === 'won' ? 1 : 0) };
    e.witnessed?.(o, how);
    this.claim = pending; this.pays();
    if (how !== 'left') o.mmo.note({ type: 'task', name: e.name, what: how === 'won' ? 'done' : 'failed' });
    o.soon();
  }
  /** Keep the street compatible with old events. A repair is a job, not a first victory. */
  mends(): void {
    const { o, event: e, been, life } = this;
    if (this.on || this.over || !been || been.how === 'won') return;
    if (life && !life.read(this.id)) {
      if (!this.start('legacy') || !life.finish(this.id, this.occurrence, { result: been.how })) return;
    }
    if (life && !life.mend(this.id, this.occurrence, 'mend')) return;
    this.kept[e.id] = { ...been, how: 'won', at: o.visit.earner.person.played };
    e.witnessed?.(o, 'won');
    this.claim = 'repair'; this.pays();
  }
  draw(dt: number): void { this.staged.draw?.(dt); }
  end(): void {
    if (this.over) return;
    this.over = true; this.hushes();
    if (this.resumable) {
      const before = this.o.visit.before, i = before.indexOf(this.before);
      if (i >= 0) before.splice(i, 1);
    }
    if (this.on) {
      const result = this.staged.away ? this.staged.away() : this.staged.leaves();
      if (result === null && this.resumable) { this.checkpoint(); this.off(); this.o.soon(); }
      else this.ends(result ?? this.staged.leaves());
    }
    this.staged.end();
  }
}
