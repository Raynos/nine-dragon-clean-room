// The quest engine: which quests are on, which step each is at, and what the world must do to move one on. It is
// told facts once a tick and asks for things by events; it never touches the world, the screen or a save file.
import type { Vec } from '../core/hook';
import type { Person, PersonId } from './people';
import { PEOPLE } from './people';
import type { Goal, Item, Quest, SceneId, Step } from './types';

/** part of the save */
export interface QuestSave {
  /** quests begun: the step each is at */
  on: Record<string, number>;
  done: string[];
  flags: string[];
  carry: Item[];
  /** the one on the screen */
  tracked: string | null;
  /** XP paid for completing a chapter mission, apart from its step awards */
  paidXp?: Record<string, number>;
}
export const noQuests = (): QuestSave => ({ on: {}, done: [], flags: [], carry: [], tracked: null });

/** what the world says of a place: the game knows where names are */
export interface Facts {
  time: number;
  /** metres over the ground plan, and up: from the hero to a place */
  near(at: string, r: number, dy?: number): boolean;
  /** as high as that place, and not far from it */
  high(at: string): boolean;
  grounded: boolean;
  fighting: boolean;
  cleared(den: string): boolean;
  /** when the hook last brought the hero up on to something */
  hooked: number;
  /** at this station, by train, lift or on foot */
  inspectionReady?: boolean;
  finaleReady?: boolean;
  atStation(line: string, station: string): boolean;
}
export type QuestEvent =
  | { type: 'quest'; quest: Quest }
  | { type: 'step'; quest: Quest; step: Step }
  | { type: 'step_done'; quest: Quest; step: Step; brisk: boolean }
  | { type: 'quest_done'; quest: Quest }
  | { type: 'scene'; id: SceneId; quest: Quest; step: Step };

export class QuestLog {
  readonly save: QuestSave;
  private readonly byId: Map<string, Quest>;
  private readonly began = new Map<string, number>();
  /** scenes asked for and not yet over */
  private readonly asked = new Set<string>();
  private readonly looked = new Map<string, number>();
  private time = 0;
  private ears: ((e: QuestEvent) => void)[] = [];

  constructor(readonly quests: readonly Quest[], save: QuestSave = noQuests(), readonly people: readonly Person[] = PEOPLE) {
    this.byId = new Map(quests.map((q) => [q.id, q]));
    this.save = save;
  }
  on(f: (e: QuestEvent) => void): void { this.ears.push(f); }
  private emit(e: QuestEvent): void { for (const f of this.ears) f(e); }

  get(id: string): Quest { return this.byId.get(id)!; }
  isDone(id: string): boolean { return this.save.done.includes(id); }
  /** 'a+b': both */
  flag(f: string): boolean { return f.split('+').every((x) => this.save.flags.includes(x)); }
  raise(f: string): void { if (!this.flag(f)) this.save.flags.push(f); }
  /** may it begin? */
  open(q: Quest): boolean { return !this.isDone(q.id) && !(q.id in this.save.on) && (q.after ?? []).every((a) => this.isDone(a)); }
  /** (a quest that is on, but whose District is not built yet, waits: it keeps its place in the save) */
  step(id: string): Step | null { const n = this.save.on[id]; return n === undefined ? null : this.byId.get(id)?.steps[n] ?? null; }
  /** every step that counts now: the quests that are on, then the first step of a side quest that waits to be found */
  live(): { quest: Quest; step: Step; begun: boolean }[] {
    const out = Object.keys(this.save.on).flatMap((id) => { const step = this.step(id); return step ? [{ quest: this.get(id), step, begun: true }] : []; });
    if (!out.some((l) => l.quest.alone)) for (const q of this.quests) if (!q.main && this.open(q)) out.push({ quest: q, step: q.steps[0], begun: false });
    return out;
  }
  /** what the screen shows: the one picked, else the main line */
  tracked(): { quest: Quest; step: Step } | null {
    const on = this.live().filter((l) => l.begun);
    return on.find((l) => l.quest.alone) ?? on.find((l) => l.quest.id === this.save.tracked) ?? on.find((l) => l.quest.main) ?? on[0] ?? null;
  }
  track(id: string | null): void { this.save.tracked = id; }

  /** where somebody stands: as the last step that moved them says */
  stands(id: PersonId): string {
    const who = this.people.find((p) => p.id === id)!, moved = who.moves?.filter((m) => this.flag(m.flag)).pop();
    if (moved) return moved.at;
    let at: string = who.at;
    const take = (q: Quest, n: number): void => { for (const s of q.steps.slice(0, n)) if (s.cast?.[id]) at = s.cast[id]!; };
    // (done first, in the order they were done; then those that are on)
    for (const d of this.save.done) { const q = this.byId.get(d); if (q) take(q, q.steps.length); }
    for (const [d, n] of Object.entries(this.save.on)) { const q = this.byId.get(d); if (q) take(q, n + 1); }
    return at;
  }

  /** may their name be read over their head? Who the main line has yet to introduce is a stranger until it sends the hero to them */
  met(id: PersonId): boolean {
    for (const q of this.quests) if (q.main) for (const [n, s] of q.steps.entries()) if (s.goal.do === 'talk' && s.goal.to === id) return this.isDone(q.id) || (this.save.on[q.id] ?? -1) >= n;
    return true;
  }

  // ---------------------------------------------------------------- moving on
  start(id: string): void {
    const q = this.byId.get(id);
    if (!q || !this.open(q)) return;
    this.save.on[id] = 0;
    this.emit({ type: 'quest', quest: q });
    this.begin(q);
  }
  private begin(q: Quest): void {
    this.began.set(q.id, this.time);
    this.looked.delete(q.id);
    this.emit({ type: 'step', quest: q, step: this.step(q.id)! });
  }
  /** the step that is on was done */
  private finish(q: Quest): void {
    const step = this.step(q.id)!, { save } = this, g = step.goal;
    const brisk = g.do === 'go' && !!g.brisk && this.time - (this.began.get(q.id) ?? -Infinity) <= g.brisk;
    if (step.gives && !save.carry.includes(step.gives)) save.carry.push(step.gives);
    if (step.takes) save.carry = save.carry.filter((i) => i !== step.takes);
    if (step.flag) this.raise(step.flag);
    save.on[q.id]++;
    this.emit({ type: 'step_done', quest: q, step, brisk });
    if (this.step(q.id)) return this.begin(q);
    delete save.on[q.id];
    save.done.push(q.id);
    if (save.tracked === q.id) save.tracked = null;
    this.emit({ type: 'quest_done', quest: q });
  }
  private is(q: Quest, step: Step): boolean { return this.step(q.id) === step; }

  /** one tick: the main line starts itself, and what is plainly true is done */
  tick(f: Facts): void {
    this.time = f.time;
    for (const q of this.quests) if (q.main && this.open(q)) this.start(q.id);
    for (const { quest, step, begun } of this.live()) {
      if (!begun) continue;
      const g = step.goal;
      if (!this.began.has(quest.id)) this.began.set(quest.id, f.time); // (a game that was loaded)
      if (g.do === 'scene') {
        if (g.id === 'the-last-car' && !f.finaleReady) continue;
        if (g.id === 'carriage-three' && !f.inspectionReady) continue;
        if (!this.asked.has(quest.id) && (!g.at || f.near(g.at, 4.5)) && f.grounded && !f.fighting) { this.asked.add(quest.id); this.emit({ type: 'scene', id: g.id, quest, step }); }
      } else if (this.holds(quest, g, f)) this.finish(quest);
    }
  }
  private holds(q: Quest, g: Goal, f: Facts): boolean {
    switch (g.do) {
      case 'go': return f.grounded && f.near(g.at, g.near ?? 6, 3);
      case 'activity': return this.flag(g.until);
      case 'fight': return f.cleared(g.den);
      case 'ride': return f.atStation(g.line, g.to);
      case 'hook': return f.grounded && f.hooked > (this.began.get(q.id) ?? f.time);
      case 'height': return f.grounded && f.high(g.as);
      case 'look': {
        const t = (this.looked.get(q.id) ?? 0) + (f.near(g.at, 14, 4) && !f.fighting ? 1 / 60 : 0);
        this.looked.set(q.id, t);
        return t >= g.secs;
      }
      default: return false; // the hero's own doing: said, used, sceneOver
    }
  }
  /** the talk with them was heard to its end */
  talked(q: Quest, step: Step): void {
    if (!(q.id in this.save.on) && this.open(q) && q.steps[0] === step) { this.start(q.id); if (this.people === PEOPLE) this.track(q.id); }
    if (this.is(q, step) && step.goal.do === 'talk') this.finish(q);
  }
  /** The ticket, attackers and cab switch are on moving cars. */
  carriage(q: Quest, step: Step): void { if (this.is(q, step) && step.goal.do === 'carriage') this.finish(q); }
  /** they looked at what is for sale and went on */
  shopped(who: PersonId): void { for (const { quest, step, begun } of this.live()) if (begun && step.goal.do === 'shop' && step.goal.to === who) this.finish(quest); }
  used(q: Quest, step: Step): void { if (this.is(q, step) && (step.goal.do === 'use' || step.goal.do === 'carry')) this.finish(q); }
  sceneOver(id: SceneId): void {
    for (const { quest, step, begun } of this.live()) if (begun && step.goal.do === 'scene' && step.goal.id === id) { this.asked.delete(quest.id); this.finish(quest); }
  }
  /** it could not be played now, or was broken off: ask again when the hero is back */
  sceneOff(id: SceneId): void { for (const { quest, step } of this.live()) if (step.goal.do === 'scene' && step.goal.id === id) this.asked.delete(quest.id); }
}
