// Plays a mission from its first beat to its last. The story file has the steps (story/quests/m1.json), a list of beats says what is
// played for each of them, and the page brings a start for every beat. This keeps the order, the goal on the screen, the retry, the
// save and the places. It draws nothing and knows no mission by name.
//
//   const run = new Run('m1', M1, { visit, keeper, places: { car: openCar, market: openMarket }, starts: { c1: (c) => film(c.place), ... } });
//   run.on((e) => ...);  run.begin();        he begins, or goes on where he was
//   run.tick(dt)                             once a tick of the game, before it is drawn
//   run.goals                                what stands on the screen: { standing, now }
//
// A start gives something with tick(dt), which answers 'on', 'done' or 'lost'. Done goes on. Lost begins the same beat again after a
// moment, or the one its `back` names. The place stays as it is from beat to beat, and goes when a beat in another place is ready.
import type { World } from '../zone/goals';
import type { Keeper } from '../zone/keeper';
import type { Quest } from '../zone/quest';
import type { Visit } from '../zone/visit';
import beatPart, { type Left } from '../zone/parts/beat';
import storyPart from '../zone/parts/story';

export interface Beat {
  id: string; place: string;
  /** the step of the story file that is done when this beat is */
  step?: string;
  /** from this beat on the step's words stand on the screen, or no longer do. Until it is said, they do not: the story file is often a beat ahead */
  goal?: boolean;
  /** lost, or come back to: begin at that earlier beat instead */
  back?: string;
  /** a place to open from this beat on, while he plays. It stays until it has been played in */
  loads?: string;
  /** the line that stands there after a skip */
  after?: string;
  /** its step is a choice and he was not asked, because the beat is not built or the page was opened after it (?at=): this answer counts */
  takes?: string;
}
export interface Playing { tick(dt: number): 'on' | 'done' | 'lost'; /** a place that a later beat `loads`, asked for already in a moment when the picture rests: building it stops the picture for a third of a second now and then */ readonly early?: string; /** a film or a talk can be left: the next tick says 'done' */ skip?(): void; stop(): void }
export interface Place { stop(): void }
export interface Start<P extends Place> { place: P; /** another place, if it is open by now */ other(id: string): P | null; /** how often he has lost this beat, one after the other */ tries: number; /** he comes in here and not from the beat before: put him, and the others, where they belong */ fresh: boolean; /** what is kept of a fight he has not won yet, also when the page is closed; it is gone once the beat is done. Left out: nothing is */ left?: Keeps }
export interface Keeps { get(): Omit<Left, 'beat'> | null; set(left: Omit<Left, 'beat'>): void }
export type Starts<P extends Place> = Readonly<Record<string, (c: Start<P>) => Playing | Promise<Playing>>>;
export type RunEvent =
  | { type: 'beat'; id: string; fresh: boolean } | { type: 'opens'; place: string } | { type: 'lost'; id: string; tries: number } | { type: 'again'; id: string }
  | { type: 'done'; step: string; text: string } | { type: 'after'; text: string } | { type: 'over' } | { type: 'broken'; id: string; error: Error };
export interface RunOptions<P extends Place> { visit: Visit; keeper?: Pick<Keeper, 'soon'>; places: Readonly<Record<string, () => Promise<P>>>; starts: Starts<P>; level?: number; /** s he lies there before it begins again */ falls?: number }

export class Run<P extends Place = Place> {
  phase: 'before' | 'opens' | 'on' | 'fell' | 'over' | 'broken' = 'before';
  private i = 0; private playing: Playing | null = null; private asked = ''; private t = 0; private lost = 0; private turn = 0; private here: string | null = null; private skipped = false;
  private readonly open = new Map<string, P>(); private readonly opening = new Map<string, Promise<P>>(); private readonly been = new Set<string>(); private readonly ears: ((e: RunEvent) => void)[] = []; private readonly quest: Quest;
  constructor(readonly id: string, readonly beats: readonly Beat[], private readonly o: RunOptions<P>) {
    const q = o.visit.quests.book.get(id); if (!q) throw new Error(`there is no mission ${id}`); this.quest = q;
    // (said when the page opens, and not when he gets there)
    const steps = beats.flatMap((b) => b.step ?? []), all = q.steps.map((s) => s.id), at = (x: string): number => beats.findIndex((b) => b.id === x);
    if (steps.join() !== all.join()) throw new Error(`${id} has the steps ${all.join(', ')}, and its beats do ${steps.join(', ')}`);
    if (beats.at(-1)?.step === undefined) throw new Error(`${id}: its last beat must end the last step`);
    beats.forEach((b, i) => {
      if (at(b.id) !== i) throw new Error(`${id}: two beats ${b.id}`); if (!o.starts[b.id]) throw new Error(`${id}: nobody starts ${b.id}`); if (b.back !== undefined && !(at(b.back) >= 0 && at(b.back) < i)) throw new Error(`${id}: ${b.id} goes back to ${b.back}, which is not before it`);
      for (const p of [b.place, b.loads]) if (p !== undefined && !o.places[p]) throw new Error(`${id}: nobody opens ${p}`);
    });
  }
  on(f: (e: RunEvent) => void): this { this.ears.push(f); return this; }
  private tell(e: RunEvent): void { for (const f of this.ears) f(e); }
  private get wounds(): Record<string, Left> { return (this.o.visit.file.mine.get(beatPart).left ??= {}); }
  /** for one beat alone, whoever asks later */
  private keeps(beat: string): Keeps { return { get: () => { const l = this.wounds[this.id]; return l?.beat === beat ? { share: l.share, at: l.at } : null; }, set: ({ share, at }) => { if (this.beat.id === beat) this.wounds[this.id] = { beat, share, at }; } }; }
  private get kept(): Record<string, string> { return this.o.visit.file.mine.get(beatPart).at; }
  get beat(): Beat { return this.beats[this.i]; }
  get over(): boolean { return this.phase === 'over'; }

  /** What stands on the screen. A goal that stands over the whole story is in `standing` and nowhere else. Once the mission is over none is left: the story keeps it, and the next mission shows it again */
  get goals(): { standing: string[]; now: string | null } {
    if (this.phase === 'over') return { standing: [], now: null };
    const { quests } = this.o.visit, standing = quests.standing().map((l) => l.step.text), from = this.first(this.step); let shown = false; for (let k = from; k <= this.i; k++) shown = this.beats[k].goal ?? shown;
    const now = !shown ? null : quests.step(this.id)?.text || null; return { standing, now: now !== null && standing.includes(now) ? null : now };
  }
  /** the step the beats are in, by its number */
  private get step(): number { return this.beats.slice(0, this.i).filter((b) => b.step).length; }
  /** the first beat of the nth step */
  private first(n: number): number { let k = 0; for (let s = 0; s < n; k++) if (this.beats[k].step) s++; return k; }

  /** he begins, or goes on where he was. `at`: a beat to begin at, whatever the save says, for trying it out: the steps before it count as done */
  begin(at?: string): void {
    const { visit } = this.o, { quests } = visit; this.world(); this.opened(); if (!quests.on(this.id) && !quests.done(this.id)) quests.start(this.id);
    if (at !== undefined) { const to = this.beats.findIndex((b) => b.id === at); if (to < 0) throw new Error(`${this.id} has no beat ${at}`); this.forget(); for (const b of this.beats.slice(0, to)) if (b.step) this.finish(b.step); this.go(to, true); return; }
    if (quests.done(this.id)) { this.phase = 'over'; this.tell({ type: 'over' }); return; }
    const n = this.quest.steps.findIndex((s) => s.id === quests.step(this.id)?.id); if (n < 0) throw new Error(`${this.id} does not open for him`);
    const from = this.first(n), to = this.beats.findIndex((b, k) => k >= from && b.step !== undefined), was = this.beats.findIndex((b) => b.id === this.kept[this.id]); this.go(this.back(was >= from && was <= to ? was : from), true);
  }
  /** Asked for by its number, a mission opens for everybody: the ones before it count as done. One that was only counted, and not played to its end, still has its beat in the save, and goes on from there */
  private opened(): void {
    const { quests, file } = this.o.visit, save = file.mine.get(storyPart), { kept } = this;
    if (quests.done(this.id)) {
      if (!(this.id in kept)) return; const k = Math.max(0, this.beats.findIndex((b) => b.id === kept[this.id])), past = this.beats.slice(0, k).flatMap((b) => b.step ?? []);
      save.over = save.over.filter((x) => x.id !== this.id); save.past[this.id] = past; save.on[this.id] = this.quest.steps[past.length].id; return;
    }
    if (quests.on(this.id) || quests.open(this.quest)) return; const all: Quest[] = [];
    for (let q: Quest | undefined = this.quest; q;) { const id: unknown = (q.opens as { done?: unknown } | undefined)?.done; q = typeof id === 'string' ? quests.book.get(id) : undefined; if (!q || all.includes(q)) break; all.unshift(q); }
    for (const q of all) if (!quests.done(q.id)) {
      kept[q.id] ??= ''; delete save.on[q.id]; save.past[q.id] = q.steps.map((s) => s.id); save.over.push({ id: q.id, how: 'done' });
      for (const s of q.steps) { for (const f of s.flags ?? []) quests.raise(f); if (s.gives && !save.carry.includes(s.gives)) save.carry.push(s.gives); }
    }
    this.world(); // (what they open begins now)
  }
  /** all of this mission as if it had never been played */
  forget(): void {
    const save = this.o.visit.file.mine.get(storyPart), own = new Set(this.quest.steps.flatMap((s) => s.flags ?? [])); this.been.clear(); delete save.on[this.id]; delete save.past[this.id]; save.over = save.over.filter((x) => x.id !== this.id); save.flags = save.flags.filter((f) => !own.has(f)); delete this.kept[this.id]; delete this.wounds[this.id]; for (const k of Object.keys(save.chose)) if (k.startsWith(`${this.id}.`)) delete save.chose[k];
    const { looked } = this.o.visit; looked.save.at = looked.save.at.filter((x) => !this.quest.steps.some((s) => s.goal.do === 'look' && s.goal.at === x));
    // (and what it opened that stands over the story)
    for (const q of this.o.visit.quests.book.quests) if (q.stands && this.opens(q)) { delete save.on[q.id]; delete save.past[q.id]; save.over = save.over.filter((x) => x.id !== q.id); }
    this.o.visit.quests.start(this.id); this.o.keeper?.soon();
  }
  private opens(q: Quest): boolean { return JSON.stringify(q.opens ?? null).includes(`"${this.id}"`); }
  private back(k: number): number { const b = this.beats[k].back; return b === undefined ? k : this.beats.findIndex((x) => x.id === b); }

  tick(dt: number): void {
    if (this.phase === 'over' || this.phase === 'broken' || this.phase === 'before') return; this.world(dt);
    if (this.phase === 'fell') { if ((this.t += dt) >= (this.o.falls ?? 1.8)) { this.tell({ type: 'again', id: this.beat.id }); this.go(this.back(this.i), true); } return; }
    if (this.phase !== 'on' || !this.playing) return; const is = this.playing.tick(dt), { early } = this.playing; if (early !== undefined && early !== this.asked) { this.asked = early; this.load(early).catch(() => { /* (asked for again by its beat) */ }); }
    if (is === 'lost') { this.lost++; this.t = 0; this.phase = 'fell'; this.tell({ type: 'lost', id: this.beat.id, tries: this.lost }); return; }
    if (is !== 'done') return;
    delete this.wounds[this.id]; const b = this.beat; if (b.step) this.finish(b.step); if (this.skipped && b.after) this.tell({ type: 'after', text: b.after }); this.lost = 0;
    if (this.i === this.beats.length - 1) { this.phase = 'over'; this.leave(); delete this.kept[this.id]; this.o.keeper?.soon(); this.tell({ type: 'over' }); return; }
    this.go(this.i + 1, false);
  }
  /** he has had enough of a film or a talk. False: this cannot be left */
  skip(): boolean { if (this.phase !== 'on' || !this.playing?.skip) return false; this.skipped = true; this.playing.skip(); return true; }
  /** the page goes away */
  stop(): void { this.turn++; this.leave(); for (const p of this.open.values()) p.stop(); this.open.clear(); this.here = null; this.phase = 'before'; }

  // ---------------------------------------------------------------- one beat after the other
  private leave(): void { this.playing?.stop(); this.playing = null; }
  private go(k: number, fresh: boolean): void {
    this.leave(); this.i = k; this.skipped = false; this.phase = 'opens'; const b = this.beats[k], turn = ++this.turn, { keeper, starts } = this.o; this.kept[this.id] = b.id; keeper?.soon();
    const fail = (e: unknown): void => { if (turn !== this.turn) return; this.phase = 'broken'; this.tell({ type: 'broken', id: b.id, error: e instanceof Error ? e : new Error(String(e)) }); };
    const is = (p: Playing): void => {
      if (turn !== this.turn) { p.stop(); return; } this.playing = p; this.phase = 'on'; for (const [id, old] of this.open) if (!this.beats.some((x, n) => n >= this.i && x.place === id)) { old.stop(); this.open.delete(id); } this.here = b.place;
      this.tell({ type: 'beat', id: b.id, fresh }); for (const id of new Set(this.beats.slice(0, this.i + 1).flatMap((x) => x.loads ?? []))) if (this.beats.some((x, n) => n > this.i && x.place === id)) this.load(id).catch(() => { /* (asked for again, and told, when he gets there) */ });
    };
    const start = (place: P): void => { if (turn !== this.turn) return; try { const p = starts[b.id]({ place, other: (id) => this.open.get(id) ?? null, tries: this.lost, fresh, left: this.keeps(b.id) }); if (p instanceof Promise) p.then(is).catch(fail); else is(p); } catch (e) { fail(e); } };
    // (what is ready goes on in this very tick: no picture between two beats)
    const ready = this.open.get(b.place); if (ready) { start(ready); return; } if (this.here !== b.place) this.tell({ type: 'opens', place: b.place }); this.load(b.place).then(start).catch(fail);
  }
  private load(id: string): Promise<P> {
    const ready = this.open.get(id), on = this.opening.get(id); if (ready) return Promise.resolve(ready); if (on) return on;
    const p = this.o.places[id]().then((place) => { this.open.set(id, place); return place; }).finally(() => this.opening.delete(id)); this.opening.set(id, p); return p;
  }

  // ---------------------------------------------------------------- the story file
  /** Told as every other mission is: what the story sees for itself by its being so, everything else by saying so */
  private finish(step: string): void {
    const { quests } = this.o.visit, s = this.quest.steps.find((x) => x.id === step)!; if (quests.step(this.id)?.id !== step) return;
    if (!quests.did(this.id, step)) { this.sees(s.goal); this.world(); }
    const takes = this.beats.find((b) => b.step === step)?.takes; if (takes !== undefined && !quests.past(this.id, step)) quests.choose(this.id, step, takes);
    if (!quests.past(this.id, step)) throw new Error(`${this.id}: the beats are through with ${step}, and the story is not`);
    this.world(); // (what it opens begins now)
    // a goal that stands over the whole story is never ticked: it goes on standing there in the same words
    if (s.text && !quests.standing().some((l) => l.step.text === s.text)) this.tell({ type: 'done', step, text: s.text });
  }
  /** a place he is at, a thing he rides, somebody he has beaten, a look, a count: the beat says that it is so */
  private sees(g: Quest['steps'][number]['goal']): void {
    const { counter, looked } = this.o.visit, line = String(g.line), to = Number(g.to);
    if (g.do === 'look') looked.add(String(g.at)); else if (g.do === 'count') { if ((counter.of(line) ?? -Infinity) < to) counter.move({ line, to }); } else this.been.add(String(g.at ?? g.on ?? g.foes));
  }
  private world(dt = 0): void { const { visit, level } = this.o, w: World = { dt, level: level ?? visit.earner.person.level, calm: true, near: (p) => this.been.has(p), beaten: (x) => this.been.has(x), aboard: (x) => this.been.has(x) }; visit.tick(w); }
}
