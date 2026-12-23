// Who teaches Ren Tao what, and what he knows by now. The twelve key bosses of the main story teach the twelve lessons
// (story/lessons.json). Every other head of a district teaches a finisher, or a second form of a lesson, which he may put in
// that lesson's place wherever he is safe (story/forms.json). It works however many heads the city has: a form whose head is
// not there is simply never met. Nothing here knows a button; the moves themselves are in arts/.
import lessonsFile from '../../story/lessons.json';
import formsFile from '../../story/forms.json';
import movesPart, { type MovesSave } from '../zone/parts/moves';
import type { Visit } from '../zone/visit';

export interface Lesson { id: string; /** the mission it is in */ after: string; /** the step of it that ends with the boss beaten: from there on he has it, as the rest of the mission asks for it */ beat: string; from: string; name: string; how: string; why: string }
export interface Form { id: string; from: string; /** the head's id in his share */ head: string; district: string; level: number; name: string; how: string; why: string; /** the lesson it is a second form of */ of?: string; finisher?: boolean }
export interface Book { lessons: readonly Lesson[]; forms: readonly Form[] }
export const BOOK: Book = { lessons: lessonsFile, forms: formsFile };
/** The second forms and finishers that have a move behind them. Any other one is not taught, not known and not worn: in its lesson's place it would
 *  switch the lesson off and give nothing back. Whoever builds one adds it here, and its proof to tests/moves/forms.test.ts */
export const MADE: ReadonlySet<string> = new Set(['sink', 'stoop', 'yoke', 'rise', 'snuff', 'wedge', 'short', 'toss', 'joint', 'half-step', 'swerve', 'relay']);

/** the level of a main mission: they are one a level */
const levelOf = (l: Lesson): number => Number(l.after.slice(1));

/** What is wrong with who teaches what, in plain words. `heads`: the ones this city has. `steps`: those of a mission, if the story is there to ask. An empty list: it may be played */
export function faults(book: Book, heads: readonly { id: string; level: number; teaches?: string }[], steps?: (mission: string) => readonly string[]): string[] {
  const out: string[] = [], ids = [...book.lessons.map((l) => l.id), ...book.forms.map((f) => f.id)], twice = (xs: readonly string[]) => [...new Set(xs.filter((x, i) => xs.indexOf(x) !== i))];
  for (const id of twice(ids)) out.push(`"${id}" is taught twice`);
  for (const n of twice([...book.lessons, ...book.forms].map((x) => x.name))) out.push(`two moves are called "${n}"`);
  for (const h of twice(book.forms.map((f) => f.head))) out.push(`the head "${h}" teaches two things`);
  for (const m of twice(book.lessons.map((l) => l.after))) out.push(`mission ${m} teaches two lessons`);
  for (const f of twice(book.forms.flatMap((f) => (f.of ? [f.of] : [])))) out.push(`"${f}" has two second forms, and he can only put one in its place`);
  for (const f of book.forms) {
    const l = book.lessons.find((x) => x.id === f.of);
    if (!f.of === !f.finisher) out.push(`"${f.id}" is a finisher or a second form, one of the two`);
    if (f.of && !l) out.push(`"${f.id}" is a second form of "${f.of}", which nobody teaches`);
    if (l && levelOf(l) > f.level) out.push(`"${f.id}" comes at level ${f.level}, before "${l.id}" at ${levelOf(l)}`);
  }
  if (steps) for (const l of book.lessons) if (!steps(l.after).includes(l.beat)) out.push(`"${l.id}" comes at the step "${l.beat}" of ${l.after}, which it has not got`);
  for (const id of twice(heads.map((h) => h.id))) out.push(`two heads are called "${id}"`);
  for (const h of heads) {
    const f = book.forms.find((x) => x.head === h.id);
    if (!f) { out.push(`the head "${h.id}" teaches nothing`); continue; }
    if (h.teaches !== undefined && h.teaches !== f.id) out.push(`the head "${h.id}" teaches "${f.id}", and his share says "${h.teaches}"`);
    if (h.level !== f.level) out.push(`the head "${h.id}" is level ${h.level}, and "${f.id}" comes at ${f.level}`);
  }
  return out;
}

export type Learned = { type: 'lesson'; move: Lesson } | { type: 'form'; move: Form };
/** what he has beaten, as his own save says */
export interface Beaten { past(mission: string, step: string): boolean; done(mission: string): boolean; heads: readonly string[] }

export class School {
  private readonly ears: ((e: Learned) => void)[] = [];
  /** Hears no more of what he does. Without it the visit kept each city he had left: its school, its game, its ground */
  ends: () => void = () => {};
  /** `safe`: is he somewhere that he may change how he fights? Whoever builds the place says so */
  constructor(readonly save: MovesSave, readonly safe: () => boolean = () => true, readonly book: Book = BOOK, readonly made: ReadonlySet<string> = MADE) {}
  /** the forms there are moves for */
  private get taught(): Form[] { return this.book.forms.filter((f) => this.made.has(f.id)); }
  onLearn(f: (e: Learned) => void): void { this.ears.push(f); }

  knows(id: string): boolean { return this.save.learned.includes(id) && (this.book.lessons.some((l) => l.id === id) || this.taught.some((f) => f.id === id)); }
  /** may he do this now? A lesson, unless its second form is in its place; that form, if it is, and he knows the lesson; a finisher always */
  does(id: string): boolean {
    if (!this.knows(id)) return false;
    const f = this.book.forms.find((x) => x.id === id);
    return f ? !f.of || (this.knows(f.of) && this.save.worn[f.of] === id) : !this.form(id);
  }
  /** the second form that is in this lesson's place now */
  form(lesson: string): Form | null { const id = this.save.worn[lesson]; return (id && this.knows(id) && this.book.forms.find((f) => f.id === id && f.of === lesson)) || null; }
  /** the second forms he could put there */
  forms(lesson: string): Form[] { return this.book.forms.filter((f) => f.of === lesson && this.knows(f.id)); }
  /** Puts a second form in a lesson's place, or the lesson back (null). Why not, or null when it is done */
  wear(lesson: string, form: string | null): 'unsafe' | 'unknown' | null {
    if (!this.safe()) return 'unsafe';
    if (!this.knows(lesson) || (form !== null && !this.forms(lesson).some((f) => f.id === form))) return 'unknown';
    if (form === null) delete this.save.worn[lesson]; else this.save.worn[lesson] = form;
    return null;
  }

  private learn(id: string): boolean {
    if (this.save.learned.includes(id)) return false;
    this.save.learned.push(id);
    return true;
  }
  /** He has it from now on, and once. A boss whose lesson is what beats him (Lady Sung, Siu) teaches it in the middle of the fight */
  teach(lesson: string): Lesson | null {
    const l = this.book.lessons.find((x) => x.id === lesson);
    if (!l || !this.learn(l.id)) return null;
    for (const f of this.ears) f({ type: 'lesson', move: l });
    return l;
  }
  /** that step of that mission is done: the lesson that comes with it, if one does and he had not got it */
  step(mission: string, step: string): Lesson | null {
    const l = this.book.lessons.find((x) => x.after === mission && x.beat === step);
    return l ? this.teach(l.id) : null;
  }
  /** A head is beaten. A rematch teaches nothing new. (One whose move is not made yet teaches nothing: `catchUp` gives it to him once it is) */
  head(id: string): Form | null {
    const f = this.taught.find((x) => x.head === id);
    if (!f || !this.learn(f.id)) return null;
    for (const e of this.ears) e({ type: 'form', move: f });
    return f;
  }
  /** What he had earned before this part of the save was there. Nobody is told: he was there */
  catchUp(b: Beaten): void {
    for (const l of this.book.lessons) if (b.done(l.after) || b.past(l.after, l.beat)) this.learn(l.id);
    for (const f of this.taught) if (b.heads.includes(f.head)) this.learn(f.id);
  }
  /** Is this the once that its button may be shown? */
  shows(id: string): boolean { return !this.save.shown.includes(id); }
  shown(id: string): void { if (this.shows(id)) this.save.shown.push(id); }
}

/** A school that hangs on a visit: his missions teach him at the step their boss falls, and a head when he is beaten (zone/heads.ts) */
export function schoolOf(visit: Visit, safe: () => boolean, made: ReadonlySet<string> = MADE): School {
  const s = new School(visit.file.hero.get(movesPart), safe, BOOK, made);
  s.catchUp({ past: (m, x) => visit.quests.past(m, x), done: (m) => visit.quests.done(m), heads: visit.won.heads });
  const offs = [visit.quests.onEvent((e) => { if (e.type === 'step_done') s.step(e.quest.id, e.step.id); }), visit.onHead((id) => s.head(id))]; s.ends = () => { for (const off of offs) off(); };
  return s;
}
