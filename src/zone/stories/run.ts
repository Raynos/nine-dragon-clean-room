// One side story, played in the place he is in. The quest engine says which step it is at and keeps it (zone/quests.ts); this puts its people there,
// offers the talk, plays it, and hands every step that is more than a talk to the story's own act. Several may run at once: each has a Run of its own.
//
//   const run = new Run(o, story); await run.begin();     o: the free place (zone/open.ts), story: a file of src/one/stories/<place>/
//   run.tick(dt);  run.mark, run.log: what the maps, the tracker and the log say of it now
import type { Extra, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Mark, Quest as Logged } from '../../mmo/state';
import { LINES, TALKS } from '../../talk/book';
import { isLine } from '../../talk/data';
import { isSaid } from '../../talk/lines';
import type { Offer, Zone } from '../open';
import { type Quest, shownLevel, type Step } from '../quest';
import { Cast } from './cast';
import { Props } from './props';
import type { Act, Story, Tools } from './story';
import { type Corner, Way } from './way';

/** the first in a talk who is not him: that is whom he goes to */
const whom = (talk: string): string | null => { const s = TALKS[talk]?.steps.find((x) => isLine(x) && x.who !== 'tao'); return s && isLine(s) ? s.who : null; };
const talkOf = (s: Step): string | null => (typeof s.goal.talk === 'string' ? s.goal.talk : null);
/** m: so near he is still with them, and the next talk goes on by itself; he may speak to somebody from here; out of this nobody moves */
const WITH = 4.5, SPEAKS = 2.3, /** m from the next place, over which a step without words says so */ FAR = 8;

/** what belongs to a step he is at goes before all else he could press there */
const before = (all: readonly Offer[]): readonly Offer[] => { for (const o of all) o.first = true; return all; };

export class Run implements Tools {
  /** hears no more of the quests: they outlive this place */ private readonly off: () => void;
  readonly quest: Quest; readonly cast: Cast; readonly props: Props;
  private step: string | null = null; private act: Act | null = null; private had = { xp: 0, coins: 0 }; private talking = false; /** the step before ended just now, with him there */ private fresh = false; private on = false; private words: string | null = null; private waits = false;
  constructor(readonly o: Zone, private readonly story: Story) {
    const q = o.visit.quests.book.get(story.quest); if (!q) throw new Error(`no quest ${story.quest}`); this.quest = q; this.cast = new Cast(o.game); this.props = new Props(o.game);
    this.off = o.visit.quests.onEvent((e) => { if (this.on && e.type === 'over' && e.quest === q && e.how === 'done' && !story.traces && this.told(this.step)) this.paid(); });
  }
  private get quests() { return this.o.visit.quests; }
  /** this file has that step to tell (Story.tells) */ private told(step: string | null): boolean { return this.story.tells?.(step, step === null && (this.quests.done(this.quest.id) || this.quests.late(this.quest.id))) ?? true; }
  /** it may be begun, or is running, or is over and has left something behind */
  get open(): boolean { return this.told(null) && this.quests.open(this.quest) && !this.story.apart?.some((id) => this.quests.on(id)); }
  /** somebody or something of it is there, or soon: until then nobody makes its people */
  get wanted(): boolean { const { quests, quest, story } = this; if (story.traces) return story.traces(this.o); if (!this.told(null)) { const s = quests.on(quest.id) && quests.step(quest.id); return !!s && this.told(s.id); } return quests.open(quest) || quests.on(quest.id) || quests.done(quest.id) || quests.late(quest.id); }
  async begin(): Promise<void> {
    const { story, cast, props, o } = this; o.knows(story.places); for (const [who, role] of Object.entries(story.roles)) await cast.makes(who, role, (g) => props.makes(g));
    await story.begin?.(this); await props.readies(); this.on = true; this.owed = !story.traces && this.told(null) && this.quests.done(this.quest.id); o.game.extras.add(this.after); this.counts(); this.enters(false);
  }
  get shot() { return this.on ? this.story.shot?.(this) : undefined; }
  /** What people who pass near its places say of it: what they always say, until something he has done in it has words of its own (`if` in story/lines). Null: nothing */
  get street(): string | null {
    const { quests, quest: { id }, open } = this, scenes = LINES[id]?.scenes, after = scenes?.find((s) => s.id === 'street-after'); if (!this.on || !scenes || this.story.traces || this.resting) return null;
    if (after?.lines.some((l) => isSaid(l) && l.if && quests.holds(l.if))) return `${id}/street-after`; return (open || quests.on(id)) && scenes.some((s) => s.id === 'street-before') ? `${id}/street-before` : null;
  }
  /** m from him to the nearest place of it, whoever gives it included; on another floor it is further */
  get away(): number { const h = this.o.game.hero.pos, { story: { giver, places }, cast } = this; return Math.min(...[...Object.values(places), ...(cast.has(giver) ? [cast.get(giver).pos] : [])].map((p) => Math.hypot(p.x - h.x, (p.y - h.y) * 3, p.z - h.z))); }
  private counts(): void { const { earner } = this.o.visit; this.had = { xp: earner.total, coins: earner.person.coins }; }
  /** the thing it pays by name; the gear knows whether he has had it. `owed`: the story was over before that thing was made */
  private owed = false; private gives(): void { this.owed = false; if (this.quest.pays) this.o.haul.reward(this.quest.pays); }
  private paid(): void {
    const { earner } = this.o.visit, xp = earner.total - this.had.xp, coins = earner.person.coins - this.had.coins; this.counts(); this.o.haul.gives({ xp, coins }, this.quest.name); this.o.mmo.note({ type: 'task', name: this.quest.name, what: 'done', of: this.quest.kind === 'main' ? 'mission' : 'story' });
    // (the thing it pays by name lies before his feet, once; one that isn't made yet is left out)
    this.gives(); this.o.soon();
  }
  /** the step he is at now, if it is another one: who was there goes, who is there comes */
  private enters(fresh: boolean): void {
    if (this.story.traces) { this.story.sets(this, null); return; }
    const was = this.step; this.act?.end?.(); this.act = null; const s = this.quests.on(this.quest.id) ? this.quests.step(this.quest.id) : null; this.step = s?.id ?? null; this.fresh = fresh; this.story.sets(this, this.step); this.waits = this.open; this.resting = this.quests.rests(this.quest);
    /* (a mission is played on this ground: its people go, and so do its things, but for what a story that is over has left standing there, for one might walk against it) */ this.props.group.visible = !this.resting || this.quests.done(this.quest.id); if (this.resting) this.cast.hide(...Object.keys(this.story.roles));
    this.later = !!s && (this.resting || !(this.told(s.id) && this.quests.ready(s))); this.alone(!!s && !this.later);
    this.act = (this.later || this.resting ? null : s ? this.story.acts?.[s.id]?.(this) : this.quests.done(this.quest.id) && this.told(null) ? this.story.after?.(this, fresh) : this.waits ? this.story.before?.(this) : null) ?? null;
    // (its next part comes many missions later: what he has done so far is paid now)
    if (s && fresh && !this.quests.ready(s) && this.told(was)) { const { haul, visit, mmo } = this.o; const { id, steps } = this.quest, again = steps.some((x) => x.waits && this.quests.past(id, x.id)); haul.gives(again ? visit.earner.errand('event') : visit.earner.part(), this.quest.name); mmo.note({ type: 'task', name: this.quest.name, what: 'rests', of: this.quest.kind === 'main' ? 'mission' : 'story' }); this.quests.returns(this.quest.id); this.counts(); this.o.soon(); }
  }
  /** The gangs whose ground it needs keep off it while it runs. Whoever stands there goes at once: it begins with a talk, and the lens has just gone beside the two (later, he looks at them all the
   *  while, and they would stand in the middle of it). Also those who are after him already: he opened the game in the middle of it, and they were there before the story was */
  private alone(on: boolean): void { const { dens } = this.o.fight, { rests } = dens; for (const id of this.story.rests ?? []) if (!on) rests.delete(id); else if (!rests.has(id)) { rests.add(id); dens.leaves(id, 0); } }
  /** the step he is at waits for a later mission: nobody speaks of it until then */ private later = false;
  // ---------------------------------------------------------------- what an act may ask for
  begins(): void { const { quests, quest, o } = this; if (!quests.start(quest.id)) return; quests.turns(quest.id); /* (what he takes last goes before the contract he took before it) */ o.mmo.job = null; o.mmo.note({ type: 'task', name: quest.name, what: 'new', of: quest.kind === 'main' ? 'mission' : 'story' }); this.enters(false); o.soon(); }
  done(): void {
    const s = this.quests.step(this.quest.id); if (!s || s.id !== this.step) return;
    // (a goal that holds by itself is not told that it is done: what it looks at is made true)
    if (s.goal.do === 'beat' && typeof s.goal.foes === 'string') this.o.visit.beatCamp(s.goal.foes); else if (s.goal.do === 'look' && typeof s.goal.at === 'string') this.o.visit.looked.add(s.goal.at); else if (s.goal.do === 'ride' && typeof s.goal.on === 'string') this.o.visit.rode.add(s.goal.on); else this.quests.did(this.quest.id, s.id); this.o.soon();
  }
  talks(id: string, then?: () => void): boolean {
    const { o, cast, story } = this, who = whom(id); if (this.talking || !o.calm || !who || !cast.has(who)) return false;
    const stands = story.stands?.[id], said = o.game.talk(id), was = o.game.armed; let first = true;
    const p: Playing = { hands: 'none', tick: (dt) => { if (first) { first = false; o.game.armed = false; if (stands) o.game.put({ at: { ...stands.at }, facing: stands.facing }); } return said.tick(dt); }, stop: () => said.stop(), lens: (dt) => cast.lens(dt, who) };
    if (!o.plays(p, (how) => { this.talking = false; cast.talks(null); o.game.armed = was; if (how === 'done') then?.(); })) { said.stop(); return false; }
    this.talking = true; cast.talks(id); return true;
  }
  scene(id: string | null): void { const is = id && `${this.quest.id}/${id}`; if (is === this.words) return; this.words = is; this.o.game.enter(is); }
  cue(name: string): void { this.o.game.cue(name); }
  get quiet(): boolean { return this.words === null || this.o.game.said(this.words); }

  // ---------------------------------------------------------------- once a tick
  /** a mission is played on its ground just now (Quests.rests) */ private resting = false;
  tick(dt: number): void {
    // (somewhere else it has gone on, or is over: what lies here is as the save says, and changes only out of his sight)
    if (this.story.traces) { this.traces(); return; }
    const { quests, quest, act, o } = this, now = quests.on(quest.id) ? quests.step(quest.id) : null;
    if (quests.rests(quest) !== this.resting) { this.enters(false); o.soon(); return; }
    if ((now?.id ?? null) !== this.step || (!now && this.open !== this.waits)) { this.enters(true); return; } if (this.later) { if (now && !this.resting && this.told(now.id) && quests.ready(now)) { this.enters(false); /* (long after the part before: he is told that it goes on) */ o.mmo.note({ type: 'task', name: quest.name, what: 'new', of: quest.kind === 'main' ? 'mission' : 'story' }); o.soon(); } return; }
    if (now && !act && this.fresh && !this.talking) { const talk = talkOf(now), who = talk && whom(talk); if (who && this.cast.has(who) && this.cast.far(who) < WITH && this.follows(now)) this.says(now, talk); else this.fresh = false; }
    act?.tick?.(dt); if (o.calm) { this.counts(); if (this.owed) this.gives(); }
  }
  private lies = true;
  private traces(): void { const is = this.story.traces!(this.o); if (is === this.lies) return; this.lies = is; this.story.sets(this, null); }
  /** these begin by themselves: what stands on no list, and what follows a thing done together */
  private follows(s: Step): boolean { return s.shown === false || !!this.story.follows?.includes(s.id); }
  private says(s: Step, talk: string): void { this.talks(talk, () => { if (this.quests.step(this.quest.id)?.id === s.id) this.done(); }); }
  private readonly offered = new Map<string, Offer>();
  offers(): readonly Offer[] { if (this.story.traces || this.resting) return []; const more = this.talking || !this.on ? [] : [...(this.story.beside?.(this) ?? []), ...this.hooks()]; return more.length ? [...this.main(), ...more] : this.main(); }
  /** the mark goes up here, and only the hook does */
  private hooks(): Offer[] { const { hero } = this.o.game, c = this.step !== null && !this.later && hero.grounded && this.goal ? this.way?.hooks(hero.pos) : null; if (!c) return []; /* (looking elsewhere the line finds nothing: the key did nothing, five times out of eight) */ const word = hero.hook ? c.hook! : `${c.hook!}: look at the arrow`, id = `${word} ${c.x} ${c.z}`; let of = this.offered.get(id); if (!of) this.offered.set(id, (of = { id: `${this.quest.id} hook`, at: c, reach: 4, by: 'grapple', word, press() {} })); return [of]; }
  private main(): readonly Offer[] {
    const { quests, quest, story, cast, act } = this, s = quests.on(quest.id) ? quests.step(quest.id) : null;
    if (this.later) return []; if (act?.offers) return (s ? before(act.offers()) : act.offers()); if (this.talking) return [];
    const talk = s ? talkOf(s) : talkOf(quest.steps[0]), who = s ? talk && whom(talk) : this.open ? story.giver : null; if (!talk || !who || !cast.has(who)) return [];
    let of = this.offered.get(talk); if (!of) this.offered.set(talk, (of = { id: `${quest.id} ${talk}`, at: cast.get(who).pos, reach: SPEAKS, word: 'Talk', press: () => this.pressed(talk) })); of.first = !!s; return [of];
  }
  private pressed(talk: string): void {
    const { quests, quest, o } = this; if (!quests.on(quest.id)) { this.begins(); if (!quests.on(quest.id)) return; }
    const s = quests.step(quest.id); if (s && talkOf(s) === talk) this.says(s, talk);
  }
  /** (after all bodies are placed, and before the picture is taken) */ private readonly after: Extra = { draw: (dt) => this.act?.draw?.(dt), stop: () => undefined };

  // ---------------------------------------------------------------- what the screen says of it
  /** where he has to go now */
  get to(): Vec | null {
    const to = this.goal, way = to && !(to as { sees?: true }).sees && this.way; if (!way) return to; const h = this.o.game.hero.pos; return way.over(h) ? to : way.next(h);
  }
  /** where that way ends */ get ends(): Vec | null { return this.goal; }
  /** the corners on the way to it */ private get way(): Way | null { const by = this.story.ways?.[this.step ?? 'giver']; if (!by) return null; let way = this.ways.get(by); if (!way) this.ways.set(by, (way = new Way(by))); return way; }
  private readonly ways = new Map<readonly Corner[], Way>();
  private get goal(): Vec | null {
    if (this.later) return null; const s = this.step === null ? null : this.quests.step(this.quest.id); /* (whoever has it to give may be out of sight until he comes in: then the act says where to go) */ if (!s) return !this.open ? null : this.cast.has(this.story.giver) ? this.cast.get(this.story.giver).pos : this.act?.to?.() ?? null;
    const act = this.act?.to?.(); if (act) return act; /* (a place in the air that only a beat ends: no arrow over his head while a talk or a film plays) */ if (this.act && this.story.told?.includes(String(s.goal.at ?? ''))) return null; const talk = talkOf(s), who = talk && whom(talk); return who && this.cast.has(who) ? this.cast.get(who).pos : this.story.places[String(s.goal.at ?? '')] ?? null;
  }
  get mark(): Mark | null {
    if (this.story.traces) return null; const at = this.to, { quest } = this; if (!at) return null; const running = this.step !== null, s = running ? this.quests.step(quest.id) : null, person = !running || (!!s && !!talkOf(s) && !this.act);
    // (the name goes while "Talk" stands at the same spot)
    const h = this.o.game.hero.pos, close = person && this.o.calm && Math.hypot(at.x - h.x, at.z - h.z) < SPEAKS + 0.3;
    return { id: quest.id, kind: person ? 'giver' : 'goal', at, name: close ? '' : quest.name, level: shownLevel(quest), rim: running || quest.kind === 'main' || undefined, ...(person ? { quest: running ? 'running' as const : 'new' as const } : {}) };
  }
  /** the last words he had on his way here (not those of a step that his answer left out) */
  private get before(): Step | undefined { const { quest, quests } = this, s = quests.step(quest.id); return quest.steps.slice(0, s ? quest.steps.indexOf(s) : 0).reverse().find((x) => x.text && quests.past(quest.id, x.id)); }
  /** A step without words of its own, and its place is some way off: the words before it name what he has already done, unless they send him to the same place */
  private silent(): string | undefined {
    const s = this.quests.step(this.quest.id), to = s && !s.text ? this.to : null, h = this.o.game.hero.pos; if (!s || !to || Math.hypot(to.x - h.x, to.y - h.y, to.z - h.z) <= FAR) return undefined;
    const where = (x: Step | undefined): string => String(x?.goal.at ?? x?.goal.to ?? ''); return where(s) && where(s) === where(this.before) ? undefined : 'Go to its marker';
  }
  private get lines(): Logged['lines'] { const s = this.quests.step(this.quest.id), n = this.act?.count?.(), /* (one without words of its own keeps the last he had) */ text = this.act?.says?.() ?? this.silent() ?? (s?.text || this.before?.text); const why = s && this.story.whys?.[s.id]; return text ? [{ text, ...(n ? { have: n.have, of: n.of } : {}) }, ...(why ? [{ text: why, why: true as const }] : [])] : []; }
  /** (kept back by another story: the giver is away, and the log says why) */ private get kept(): Logged | null { const { quest, story, quests } = this; return story.kept && !this.open && quests.open(quest) ? { id: quest.id, name: quest.name, kind: 'side', state: 'new', rests: true, area: this.o.ground.name, lines: [{ text: story.kept }], at: null, level: shownLevel(quest) } : null; }
  /** (the main quest needs nobody who gives it: it stands there from when it is his turn, with its first step and the way to it) */
  get log(): Logged | null {
    if (this.story.traces) return null; const { quest } = this, main = quest.kind === 'main'; if (this.step === null && !(main && this.open)) return this.kept;
    if (this.resting) return { id: quest.id, name: quest.name, kind: 'side', state: 'running', area: this.o.ground.name, lines: [{ text: 'Rests until the mission here is over' }], at: null, level: shownLevel(quest), rests: true }; if (this.later) return null;
    return { id: quest.id, name: quest.name, kind: main ? 'main' : 'side', state: 'running', area: this.o.ground.name, lines: this.step === null || this.act?.says?.()?.includes('\n') ? /* (an act may take two lines: what to do, and why) */ (this.act?.says?.() ?? quest.steps[0].text).split('\n').map((text, i) => (i ? { text, why: true } : { text })) : this.lines, at: this.to, level: shownLevel(quest) };
  }

  end(): void { this.off(); this.alone(false); this.act?.end?.(); this.act = null; this.on = false; this.o.game.extras.delete(this.after); this.scene(null); this.story.end?.(this); this.cast.stop(); this.props.stop(); }
}
