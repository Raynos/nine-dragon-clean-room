// One talk being had: what is on the screen now, and what each press does. No DOM and no clock of its own, so every rule
// here can be tried in a test (box.ts draws it).
//
//   a tap       the next line, on the press
//   a hold      skips to the end, or to the next choice that changes the story
//   a silence   that the scene asks for (`quiet`) passes by itself, after a tap: presses are deaf until it is over
//   mashing     never picks a reply: see `heardFrom`
import { holds, type Known } from '../zone/when.ts';
import { isChoice, isLine, isPress, questOf, type Choice, type Chosen, type Line, type Reply, type Step, type TalkData } from './data.ts';

/** a story in which nothing has happened yet */
export const NOTHING: Known = { done: () => false, on: () => false, past: () => false, chose: () => null, late: () => false, level: () => 1, flag: () => false };

/** Presses are deaf this long (s) after the box opens. Players arrive mid-swing. */
export const DEAF = 0.25;
/** A reply wants this much quiet before it (s) ... */
export const QUIET = 0.35;
/** ... and this much when the finger is still where it was tapping, since a reply may have come up under it. */
export const QUIET_HERE = 1.2;
/** what "still where it was" is, in CSS pixels */
export const HERE = 48;
/** hold this long to skip (s) */
export const SKIP = 0.5;
/** A frame counts for no more than this towards a hold (s), so a stutter never skips a talk or picks an ending. */
const STEP = 0.1;

export interface Spot { x: number; y: number }
export interface Said { talk: string; who: string; text: string; /** its voice */ voice: string; /** the Chinese that is spoken */ han?: string; face?: string; /** he chose to say it */ reply?: boolean }
export interface Tell {
  /** a line comes up; `after`: his reply, to be heard first */
  line?(line: Said, after?: Said): void;
  replies?(choice: Choice): void;
  /** the box goes away for a staged silence. A line, the replies or the end brings it back */
  hush?(): void;
  /** `chosen` holds only what changes the story, and is the same whether he skipped or not */
  over?(end: { skipped: boolean; chosen: Chosen; next: string }): void;
}

export class Talk {
  /** the line in the box. It stays there while he chooses */
  line: Line | null = null;
  /** what he has just answered, shown small over the line that answers it */
  answered: Reply | null = null;
  choice: Choice | null = null;
  over = false;
  /** a reply lit by the arrows or the stick. Never lit by itself */
  lit = -1;
  readonly said: Said[] = [];
  readonly chosen: Chosen = {};

  private todo: Step[];
  private just: Reply | null = null;
  private skipping = false;
  private skipped = false;
  private opened: number;
  private hushed: number | null = null;
  private pressedAt = -Infinity;
  private pressedSpot: Spot | null = null;
  private heldAt: number | null = null;
  private holding: { reply: number; at: number } | null = null;
  private ticked: number;

  readonly data: TalkData;
  private readonly known: Known;
  private readonly tell: Tell;

  constructor(data: TalkData, before: Known, now: number, tell: Tell = {}) {
    this.data = data;
    this.tell = tell;
    // (what he has just chosen counts at once, before the quest has written it down)
    this.known = Object.create(before, { chose: { value: (quest: string, choice: string) => (quest === questOf(data.id) ? this.chosen[choice] : undefined) ?? before.chose(quest, choice) } }) as Known;
    this.todo = [...data.steps];
    this.opened = this.ticked = now;
    this.next();
  }

  /** a press anywhere but on a reply. True when it did something */
  press(now: number, spot: Spot | null = null): boolean {
    if (this.over) return false;
    const deaf = now - this.opened < DEAF;
    this.pressedAt = now;
    this.pressedSpot = spot;
    if (deaf) return false;
    this.heldAt = now;
    if (this.choice || this.hushed !== null) return false;
    this.after(this.line, now);
    return true;
  }
  /** what follows a line or a reply: its silence first, unless nothing more is coming */
  private after(said: { quiet?: number } | null, now: number): void {
    if (!said?.quiet || !this.todo.length) { this.next(); return; }
    this.hushed = now + said.quiet;
    this.tell.hush?.();
  }
  /** the box is away, for a silence that the scene asks for */
  get silent(): boolean { return this.hushed !== null; }
  release(): void { this.heldAt = null; this.holding = null; }

  /** the arrows and the stick */
  light(by: number): void {
    const n = this.choice?.replies.length ?? 0;
    if (n) this.lit = this.lit < 0 ? (by > 0 ? 0 : n - 1) : (this.lit + by + n) % n;
  }

  /** A press on a reply, by finger, mouse, its number or the lit one. One that changes the story starts to fill: at once, or if he has only just pressed, as soon as the quiet is over and he still holds it.
   *  (Whoever taps it reads "Hold" and presses there again at once. That press was thrown away, and he held on for nothing, 25 December 2026) */
  pick(i: number, now: number, spot: Spot | null = null): boolean {
    const reply = this.choice?.replies[i];
    const from = this.heardFrom(spot);
    this.pressedAt = now;
    this.pressedSpot = spot;
    if (!reply) return false;
    if (this.choice!.changes) { this.holding = { reply: i, at: Math.max(now, from) }; return true; }
    if (now < from) return false;
    this.answer(reply, now);
    return true;
  }
  /** when a press there is heard again (s): some quiet after the last one */
  private heardFrom(spot: Spot | null): number {
    const last = this.pressedSpot, here = !!spot && !!last && Math.hypot(spot.x - last.x, spot.y - last.y) < HERE;
    return this.pressedAt + (here ? QUIET_HERE : QUIET);
  }

  tick(now: number): void {
    const { holding, choice } = this, lost = Math.max(0, now - this.ticked - STEP);
    this.ticked = now;
    // (what began during the stutter began no earlier than it could have)
    if (holding && holding.at < now) holding.at = Math.min(now, holding.at + lost);
    if (this.heldAt !== null) this.heldAt = Math.min(now, this.heldAt + lost);
    if (holding && choice?.changes && now - holding.at >= choice.changes) { this.holding = null; this.answer(choice.replies[holding.reply], now); }
    else if (this.heldAt !== null && !choice && now - this.heldAt >= SKIP) { this.heldAt = null; this.skip(); }
    if (this.hushed !== null && now >= this.hushed) { this.hushed = null; this.next(); }
  }

  /** 0 to 1: how far the held reply has filled, and the skip */
  filled(i: number, now: number): number { return this.holding?.reply === i && this.choice?.changes ? Math.max(0, Math.min(1, (now - this.holding.at) / this.choice.changes)) : 0; }
  skipFilled(now: number): number { return this.heldAt === null || this.choice ? 0 : Math.min(1, (now - this.heldAt) / SKIP); }
  /** a choice that changes the story is the one thing that cannot be skipped */
  get canSkip(): boolean { return !this.over && !this.choice?.changes; }

  skip(): void {
    if (!this.canSkip) return;
    this.skipping = this.skipped = true;
    this.hushed = null;
    this.choice = null;
    this.next();
  }

  private answer(reply: Reply, now: number): void {
    const choice = this.choice!;
    this.choice = null;
    this.lit = -1;
    this.just = reply;
    if (choice.changes) this.chosen[choice.choice] = reply.id;
    if (!reply.deed && !reply.silent) this.said.push({ talk: this.data.id, who: 'tao', text: reply.text, voice: `${this.data.id}.${choice.choice}.${reply.id}`, reply: true });
    this.todo.unshift(...(reply.then ?? []));
    // (the finger is still down: letting go and pressing again is the next tap)
    this.heldAt = null;
    this.after(reply, now);
  }

  private next(): void {
    for (let step = this.todo.shift(); step; step = this.todo.shift()) {
      if (!holds(step.if, this.known)) continue;
      if (isLine(step)) {
        const said: Said = { talk: this.data.id, who: step.who, text: step.text, voice: `${this.data.id}.${step.id}`, ...(step.han && { han: step.han }), ...(step.face && { face: step.face }) };
        this.said.push(said);
        if (this.skipping) continue;
        this.line = step;
        this.answered = this.just;
        this.just = null;
        this.tell.line?.(said, this.answered && !this.answered.deed && !this.answered.silent ? this.said.at(-2) : undefined);
        return;
      }
      if (isChoice(step) || isPress(step)) {
        // (one button is asked for as a reply is, so mashing does not press it either)
        const choice: Choice = isPress(step) ? { choice: step.press, replies: [{ id: step.press, text: step.text, deed: true }] } : step;
        if (this.skipping && !choice.changes) continue;
        this.choice = choice;
        this.lit = -1;
        this.tell.replies?.(choice);
        return;
      }
    }
    this.over = true;
    this.tell.over?.({ skipped: this.skipped, chosen: { ...this.chosen }, next: this.data.skip });
  }
}
