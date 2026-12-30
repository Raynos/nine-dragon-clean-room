// Everything that is said in one mission, for the page that plays it: the talks one taps through, what is said while he moves,
// the shouts, and what people say as he goes by. The page says where he is in the script (`enter`), what has just happened
// (`cue`) and how things stand (`tick`); who says what, and how long it stays, is known here and in moving.ts.
//
//   const words = new Words(quest, { log, voices, known: quests, after: (text) => goal.flash(text) });
//   words.soon('bucket')                a beat has begun that has this talk: the voice of its first line is fetched, so that it comes with its words
//   words.talk('bucket', () => ...)      the talk box. The fight and the captions wait while `words.talking`
//   words.talk('seven-doors/ask'), words.enter('seven-doors/stair')     of another quest: a side story in the free street
//   words.enter('roof'); words.cue('first-on-his-line');
//   words.street('street-before')        people say these as he passes, one by one, each once; street(null): nobody
//   words.again('again')                what the boss says at every new try, heard before or not
//   words.say('m6/kang.late')          this one line now, over a film too: voice and caption. Gives back what ends it early
//   words.said('wall')                 nothing of that scene is left to say; said('station', 'soup'): that line is over
//   words.told(text)                   it has stood on black already: it is not said again
//   words.close()                       the part he is in is broken off: nothing stays on the screen
//   words.tick(dt, { fight, busy, far, passer })        once a frame
import { fits } from './fit';
import { TalkBox, type Over } from './box';
import { LINES, portrait, TALKS } from './book';
import { Captions } from './caption';
import { isChoice, isLine, type TalkData } from './data';
import type { Log } from './log';
import { isSaid, type Outside, type Scene } from './lines';
import { CALM, Moving, readFor, type Around } from './moving';
import { NOTHING, type Said } from './talk';
import { holds, type Known } from '../zone/when';
import type { Voices } from './voice';
import './caption.css';

/** s that a cue waits for its scene */
const EARLY = 1;
const has = (s: Scene, cue: string): boolean => s.lines.some((l) => !('sign' in l) && l.cue === cue);
/** m from which a passer-by is heard; s between two of them, and between a question and its answer */
export const PASSER = 7, GAP = 5, ANSWER = 0.5;

/** What people say as he goes by, in order. No DOM */
export class Street {
  now: Outside | null = null;
  /** the last one was broken off */
  cut = false;
  private readonly todo: Outside[];
  private t = 0; private long = 0; private wait = 1.5; private calm = CALM;
  constructor(scene: Scene, heard: ReadonlySet<string> = new Set(), /** what he has done: a line with `if` is said only where that is so */ private readonly known?: Known) { this.todo = scene.lines.filter(isSaid).filter((l) => l.how === 'street' && !heard.has(l.id)); }
  get left(): number { return this.todo.filter((l) => this.fits(l)).length; }
  private fits(l: Outside): boolean { return !this.known || holds(l.if, this.known); }
  /** how long the voice takes (s) */
  lasts(secs: number): void { this.long = Math.max(this.long, secs + 0.25); }
  /** `near`: how far the nearest of them is (m), null for nobody; `still`: nothing else is being said */
  tick(dt: number, near: number | null, still: boolean, fight = false): void {
    this.calm = fight ? 0 : this.calm + dt;
    if (this.now) {
      // (broken off by a fight or a talk, it is said again from the start)
      if (!still || fight) { this.todo.unshift(this.now); this.now = null; this.cut = true; this.wait = GAP; return; }
      if ((this.t += dt) < this.long) return;
      this.wait = this.now.text.endsWith('?') && !this.now.han ? ANSWER : GAP; this.now = null; this.cut = false;
      return;
    }
    this.wait -= dt;
    if (this.wait > 0 || !still || this.calm < CALM || near === null || near > PASSER) return;
    const i = this.todo.findIndex((l) => this.fits(l)); this.now = i < 0 ? null : this.todo.splice(i, 1)[0]!; this.t = 0; this.long = this.now ? readFor(this.now.text) : 0;
  }
}

/** A scene's words for a new try, to be said at once over everything, each time anew. What else is in the scene is left out */
export const retryOf = (s: Scene): Scene => ({ ...s, lines: s.lines.filter(isSaid).filter((l) => l.how === 'retry').map(({ cue: _, ...l }) => ({ ...l, how: 'shout' as const })) });

/** One line of a scene by itself, to be said at once, whatever it hangs on in the scene */
export const lineOf = (s: Scene, line: string): Scene => ({ ...s, lines: s.lines.filter(isSaid).filter((l) => l.id === line).map(({ cue: _, if: __, ...l }) => ({ ...l, how: 'shout' as const })) });

/** the portraits of everybody who speaks in a talk of this mission */
export function facesOf(quest: string): string[] {
  const all = new Set<string>(), walk = (steps: TalkData['steps']): void => { for (const s of steps) { if ('who' in s) all.add(portrait(s.who, s.face) ?? ''); else if ('choice' in s) for (const r of s.replies) walk(r.then ?? []); } };
  for (const [id, t] of Object.entries(TALKS)) if (id.startsWith(`${quest}/`)) walk(t.steps);
  all.delete(''); return [...all];
}

/** A scene where no screen is there to say what is said on screens: it is captions like the rest, in its place, and heard wherever he stands */
export const aloud = (s: Scene): Scene => ({ ...s, lines: s.lines.map((l) => (isSaid(l) && l.how === 'screen' ? { ...l, how: 'moving' as const, hears: 'around' as const } : l)) });

export interface Now extends Around { /** how far off the nearest passer-by is (m). Null, or left out: nobody */ passer?: number | null }
export interface WordsOptions {
  log: Log; voices?: Voices | null; known?: Known; home?: HTMLElement;
  /** what stands on the screen after a talk that was skipped */
  after?(text: string): void;
  /** the place has screens that say the lines of screens themselves (src/screens/shows.ts). Without them those are captions */
  screens?: boolean;
  /** what he has heard, from `heard`, when he goes on from a save */
  heard?: Readonly<Record<string, readonly string[]>>;
}

export class Words {
  private readonly scenes: ReadonlyMap<string, Scene>;
  private readonly had = new Map<string, Set<string>>();
  private on: { id: string; captions: Captions } | null = null;
  private box: TalkBox | null = null;
  private anew: Captions | null = null;
  /** a line said by itself. It is up over a film too: there its beat asks for it */
  private one: { scene: string; captions: Captions } | null = null;
  private readonly next = new Set<string>(); private readonly early = new Map<string, number>(); private readonly begun = new Set<string>();
  private people: { id: string; street: Street } | null = null;
  /** their faces, here before their first word, and kept: the browser lets go of a picture that nobody holds */
  readonly faces: readonly HTMLImageElement[];
  private readonly passer = document.createElement('div'); private shown: Outside | null = null;

  constructor(readonly quest: string, private readonly o: WordsOptions) {
    this.scenes = new Map((LINES[quest]?.scenes ?? []).map((s) => [s.id, s]));
    for (const [id, lines] of Object.entries(o.heard ?? {})) this.had.set(id, new Set(lines));
    this.faces = facesOf(quest).map((url) => { const i = new Image(); i.src = url; void i.decode().catch(() => {}); return i; });
    this.passer.className = 'caption passer'; this.passer.setAttribute('role', 'status');
    (o.home ?? document.body).append(this.passer);
  }
  /** a talk box is up: nothing else may move him or hurt him */
  get talking(): boolean { return !!this.box; }
  /** the line of the open talk that is on the screen, by its id, and null in a silence between two: things in the place may hang on it. A talk that is skipped goes past them all, so `over` has to put everything right as well */
  get line(): string | null { const talk = this.box?.talk; return talk && !talk.silent ? talk.line?.id ?? null : null; }
  /** the caption that is up, by the name of its voice: 'm2/station.forty'. A screen shows the picture that goes with it */
  get saying(): string | null { return (this.one?.captions.talk.caption ?? this.anew?.talk.caption ?? this.on?.captions.talk.caption)?.said.voice ?? null; }
  /** The actual words and their take for an actor on the screen. */
  get speaker(): Said | null {
    const t = this.box?.talk;
    if (t) return t.silent ? null : t.said.at(-1) ?? null;
    return (this.one?.captions.talk.caption ?? this.anew?.talk.caption ?? this.on?.captions.talk.caption)?.said ?? null;
  }
  /** what he has heard, by scene, for the save */
  get heard(): Record<string, string[]> { this.keep(); return Object.fromEntries([...this.had].map(([id, s]) => [id, [...s]])); }

  /** The beat of this talk has begun. Only its first line is fetched, and not before there is a picture (`tick`); one that doesn't come holds nobody up */
  soon(name: string): void {
    const data = TALKS[`${this.quest}/${name}`] ?? TALKS[name], first = data?.steps.find((s) => isChoice(s) || (isLine(s) && holds(s.if, this.o.known ?? NOTHING)));
    if (first && isLine(first)) this.next.add(`${data.id}.${first.id}`);
  }
  /** Opens a talk: one of this mission's own, or any by its full name ('luk/before'), which is how the open city asks. `over` is told of its end, tapped through or skipped alike */
  talk(name: string, over: (end: Over) => void): void {
    const data = TALKS[`${this.quest}/${name}`] ?? TALKS[name];
    if (!data) throw new Error(`no talk ${this.quest}/${name}`);
    this.box?.remove();
    this.box = new TalkBox(data, { log: this.o.log, voices: this.o.voices, known: this.o.known ?? NOTHING, over: (end) => { this.box = null; if (end.skipped && end.next) this.o.after?.(end.next); over(end); } }, this.o.home);
  }
  /** Where he is in the script. What was left unsaid in the scene before is dropped. The same scene again, after a retry, says nothing twice */
  enter(id: string | null): void {
    if (this.on?.id === id) return;
    this.keep(); this.on?.captions.remove(); this.on = null;
    if (id === null) return;
    const { log, voices, known, home } = this.o; this.begun.add(id);
    this.on = { id, captions: new Captions(this.questOf(id), this.o.screens ? this.scene(id) : aloud(this.scene(id)), { log, voices, known, home, heard: this.had.get(id) }) };
    for (const name of [...this.early.keys()]) if (has(this.scene(id), name)) { this.early.delete(name); this.on.captions.cue(name); }
  }
  /** He tries it again: the scene's `retry` words, every time. The scene that is open waits meanwhile, and stays as it is */
  again(id: string): void {
    const scene = retryOf(this.scene(id)); if (!scene.lines.length) throw new Error(`nothing for a new try in ${this.voice(id)}`);
    const { log, voices, known, home } = this.o;
    this.anew?.remove(); this.anew = new Captions(this.quest, scene, { log, voices, known, home });
  }
  /** One line by itself, at once, with its voice, also while a film or a lens of a beat's own has the screen: 'm6/kang.late'. It stays as long as the voice takes. What it gives back ends it early, for the beat's `stop`: skipped is skipped, its scene does not say it later */
  say(id: string): () => void {
    const [, quest, scene, line] = /^([^/]+)\/([^.]+)\.(.+)$/.exec(id) ?? [], own = quest === this.quest, /* (or of a story that plays in the city, by its full name) */ key = own ? scene : `${quest}/${scene}`, alone = own || !!LINES[quest]?.scenes.some((x) => x.id === scene) ? lineOf(this.scene(key), line) : null;
    if (!alone?.lines.length) throw new Error(`no line ${id} in ${this.quest}`);
    const { log, voices, known, home } = this.o, captions = new Captions(own ? this.quest : quest, alone, { log, voices, known, home });
    this.one?.captions.remove(); this.one = { scene: key, captions };
    return () => { if (this.one?.captions === captions) { captions.remove(); this.one = null; this.heardAt(key, line); } };
  }
  /** Has he heard this line to its end? Without a line: is nothing of the scene left to say? What waits for a cue that has not come does not count. False before the scene has begun */
  said(scene: string, line?: string): boolean {
    this.keep(); if (line !== undefined) return !!this.had.get(scene)?.has(line);
    if (this.on?.id === scene) return this.on.captions.talk.quiet;
    const had = this.had.get(scene); return !!had && new Moving(this.questOf(scene), this.o.screens ? this.scene(scene) : aloud(this.scene(scene)), this.o.known, {}, had).quiet;
  }
  /** Lines that something later refers to, and that he never heard although their scene has been and gone: a fault in whatever brought him past them. Empty in a sound mission */
  get lost(): string[] {
    this.keep(); const out: string[] = [];
    for (const id of this.begun) if (this.on?.id !== id) for (const l of this.scene(id).lines) if (isSaid(l) && l.later?.length && l.how !== 'street' && holds(l.if, this.o.known ?? NOTHING) && !this.had.get(id)?.has(l.id)) out.push(`${this.quest}/${id}.${l.id}`);
    return out;
  }
  /** This line has stood on the screen by other means, on black or in a film: no scene says it again. By its text, since that is all the page knows of it */
  told(text: string): void { for (const [id, s] of this.scenes) for (const l of s.lines) if (isSaid(l) && l.text === text) this.heardAt(id, l.id); }
  /** Something has happened. Said a moment before its scene is entered, it waits for it */
  cue(name: string): void { if (this.on && has(this.scene(this.on.id), name)) this.on.captions.cue(name); else this.early.set(name, EARLY); }
  /** has the street something of that scene left to say? */
  tells(id: string): boolean { return new Street(this.scene(id), this.had.get(id), this.o.known).left > 0; }
  /** somebody says something as he goes by */
  get passing(): boolean { return !!this.shown; }
  street(id: string | null): void {
    if (this.people?.id === id) return;
    if (this.shown && !this.talking) this.o.voices?.stop();
    if (id) this.o.voices?.warm(this.scene(id).lines.flatMap((l) => ('who' in l ? [`${this.voice(id)}.${l.id}`] : [])));
    this.people = id === null ? null : { id, street: new Street(this.scene(id), this.had.get(id), this.o.known) };
  }
  tick(dt: number, now: Now): void {
    if (this.next.size) { this.o.voices?.warm([...this.next]); this.next.clear(); }
    for (const [name, left] of this.early) if (left <= dt) this.early.delete(name); else this.early.set(name, left - dt);
    const busy = !!now.busy || this.talking;
    if (this.one) { const { scene, captions } = this.one; captions.tick(dt, { ...now, busy: this.talking }); if (captions.talk.quiet) { for (const l of captions.talk.said) this.heardAt(scene, l); captions.remove(); this.one = null; } }
    this.anew?.tick(dt, { ...now, busy: busy || !!this.one });
    if (this.anew?.talk.quiet) { this.anew.remove(); this.anew = null; }
    this.on?.captions.tick(dt, { ...now, busy: busy || !!this.anew || !!this.one });
    const still = !busy && !this.anew && !this.one && !this.on?.captions.talk.caption;
    this.people?.street.tick(dt, now.passer ?? null, still, now.fight);
    const line = this.people?.street.now ?? null;
    if (line === this.shown) return;
    this.shown = line;
    this.passer.classList.toggle('on', !!line);
    // (cut off: his voice goes with his words, unless somebody else is speaking by now)
    if (!line) { if (this.people?.street.cut && !this.talking && !this.on?.captions.talk.caption) this.o.voices?.stop(); return; }
    void this.o.voices?.say(`${this.voice(this.people!.id)}.${line.id}`).then((secs) => { if (secs && this.shown === line) this.people?.street.lasts(secs); });
    this.mark(this.people!.id, line.id);
    const han = document.createElement('span'), p = document.createElement('p');
    han.lang = 'zh-Hant'; han.className = 'caption-han'; han.textContent = line.han ?? ''; p.textContent = line.text;
    this.passer.classList.toggle('spoken-han', !!line.han); this.passer.replaceChildren(han, p); fits(this.passer, line.text, !!line.han);
  }
  /** Broken off, by a new try or by going to another part: every word and voice is gone at once, and `over` is not told. What he had not heard to its end is said again when its scene is entered anew */
  close(): void {
    this.box?.remove(); this.box = null; this.one?.captions.remove(); this.one = null; this.anew?.remove(); this.anew = null; this.early.clear();
    if (this.shown) { if (this.people) this.had.get(this.people.id)?.delete(this.shown.id); this.o.voices?.stop(); this.shown = null; this.passer.classList.remove('on'); }
    this.enter(null); this.people = null;
  }
  remove(): void { this.close(); this.passer.remove(); }

  private questOf(id: string): string { return id.includes('/') ? id.slice(0, id.indexOf('/')) : this.quest; }
  /** the first half of its lines' names: 'm3/knock' */
  private voice(id: string): string { return id.includes('/') ? id : `${this.quest}/${id}`; }
  /** 'stair', or 'seven-doors/stair' of another quest */
  private scene(id: string): Scene { const s = id.includes('/') ? LINES[this.questOf(id)]?.scenes.find((x) => x.id === id.slice(id.indexOf('/') + 1)) : this.scenes.get(id); if (!s) throw new Error(`no scene ${id} in ${this.quest}`); return s; }
  private mark(scene: string, line: string): void { let s = this.had.get(scene); if (!s) this.had.set(scene, (s = new Set())); s.add(line); }
  /** heard outside its scene: if that is the open one, it does not say it again either */
  private heardAt(scene: string, line: string): void { this.mark(scene, line); if (this.on?.id === scene) this.on.captions.talk.drop(line); }
  private keep(): void { if (this.on) for (const l of this.on.captions.talk.said) this.mark(this.on.id, l); }
}
