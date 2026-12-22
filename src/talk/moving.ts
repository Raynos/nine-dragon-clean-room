// A talk on the move: captions while he walks, climbs and rides (story/lines/*.json). No DOM and no clock of its own.
// Nothing waits for a tap and nothing here is needed to play, so what matters is that he misses none of it:
//
//   a fight     stops it on the word. When it has been quiet for a while it goes on, from the start of the line that was cut
//   a talk box  or anything else that has the screen (`busy`) does the same
//   left behind whoever speaks waits until he is near again
//   a shout     goes over everything, at once. So does whatever is cued while he fights: it is about the fight
import { holds, type Known } from '../zone/when.ts';
import type { Hears, Spoken } from './data.ts';
import { isSaid, type How, type Outside, type OutsideStep, type Scene } from './lines.ts';
import { NOTHING, type Said } from './talk.ts';

/** so long without a blow before anybody goes on talking (s) */
export const CALM = 2.5;
/** and so long after a talk box, a menu or a scene */
export const AFTER = 0.6;
/** nobody talks to somebody farther off than this, and they go on when he is back within the second (m) */
export const LEFT = 14, BACK = 10;
/** between two lines (s) */
export const PAUSE = 0.35;
/** who has heard this much of a line has heard it: it is not said again */
export const HEARD = 0.8;
/** reading takes a moment to begin, then so many words a second; and no line is gone before the least (s) */
const LOOK = 0.9, WORDS = 2.8, LEAST = 1.8;
/** what is a caption here. Screens, street chatter, films and signs belong to others */
const MINE: readonly How[] = ['moving', 'phone', 'shout'];

export const readFor = (text: string): number => Math.max(LEAST, LOOK + text.split(/[\s—–-]+/).filter(Boolean).length / WORDS);

export interface Around {
  /** blows are being struck, or are about to be */
  fight: boolean;
  /** a talk box, a menu or a scene has the screen */
  busy?: boolean;
  /** how far off that person is (m). Null: there is nobody to walk away from (a phone, a voice from the roof) */
  far?(who: string): number | null;
}
export interface Caption { said: Said; how: How; hears: Hears; line: Spoken }
export interface MovingTell {
  /** say it and show it. Tell `lasts` how long the voice takes, once that is known */
  line?(caption: Caption): void;
  /** the words are over, or were cut off */
  hush?(cut: boolean): void;
}
interface Ready { line: Outside; now: boolean }

export class Moving {
  /** what is being said */
  caption: Caption | null = null;
  /** why nobody speaks, while there is something to say */
  waits: 'fight' | 'busy' | 'far' | null = null;
  private readonly all: readonly OutsideStep[];
  private readonly voice: string;
  private readonly asked = new Set<string>();
  private readonly done: Set<string>;
  private queue: Ready[] = [];
  private on: Ready | null = null;
  private t = 0; private long = 0; private pause = 0;
  private calm = Infinity; private free = Infinity;
  private away = false; private fighting = false; private fresh = true;

  /** `heard`: the lines he has heard already, by id, from `said`, when the place is built again after a fall or a visit */
  constructor(quest: string, private readonly scene: Scene, private readonly known: Known = NOTHING, private readonly tell: MovingTell = {}, heard: Iterable<string> = []) {
    this.all = scene.lines;
    this.voice = `${quest}/${scene.id}`;
    this.done = new Set(heard);
    // (what has no cue comes first, and by itself)
    this.add(this.from(0));
  }

  /** what he has heard, to be kept */
  get said(): readonly string[] { return [...this.done]; }
  /** nothing is being said, and nothing waits to be */
  get quiet(): boolean { return !this.on && !this.queue.length; }

  /** Something in the play has come about: whatever hangs on it is said, with the lines that follow it */
  cue(name: string): void {
    this.all.forEach((l, i) => { if (!('sign' in l) && l.cue === name) this.add([l, ...this.from(i + 1)]); });
  }
  /** he has heard this line by other means: it is not said here any more */
  drop(id: string): void { this.done.add(id); this.queue = this.queue.filter((r) => r.line.id !== id); }
  /** how long the voice of the line that is up takes (s) */
  lasts(secs: number): void { if (this.on) this.long = Math.max(this.long, secs + 0.25); }

  tick(dt: number, a: Around): void {
    this.fighting = a.fight;
    // (cued in the very moment the scene began, before anybody had said that there is a fight: it is about the fight all the same)
    if (this.fresh && a.fight) for (const r of this.queue) if (r.line.cue) r.now = true;
    this.fresh = false;
    this.calm = a.fight ? 0 : this.calm + dt;
    this.free = a.busy ? 0 : this.free + dt;
    if (this.on) {
      const why = this.stops(this.on, a, true);
      if (why) this.cut(why);
      else if (this.queue[0] && this.queue[0].now && !this.on.now) this.cut(null);
      else if ((this.t += dt) >= this.long) { this.done.add(this.on.line.id); this.pause = PAUSE + (this.on.line.quiet ?? 0); this.end(false); }
    }
    this.pause -= dt;
    if (this.on) return;
    while (this.queue.length && !holds(this.queue[0].line.if, this.known)) this.queue.shift();
    const next = this.queue[0];
    this.waits = next ? this.stops(next, a, false) : null;
    if (!next || this.waits || (this.pause > 0 && !next.now)) return;
    this.queue.shift();
    this.on = next;
    this.t = 0;
    this.long = readFor(next.line.text);
    const { line } = next;
    this.caption = {
      said: { talk: this.voice, who: line.who, text: line.text, voice: `${this.voice}.${line.id}`, ...(line.han && { han: line.han }) },
      how: line.how, hears: line.hears ?? this.scene.hears ?? 'near', line,
    };
    this.tell.line?.(this.caption);
  }

  /** what keeps this line from being said now */
  private stops({ line, now }: Ready, a: Around, speaking: boolean): 'fight' | 'busy' | 'far' | null {
    if (speaking ? a.busy : this.free < AFTER) return 'busy';
    if (!now && (speaking ? a.fight : this.calm < CALM)) return 'fight';
    // (over the phone, over a loudspeaker or over the roofs, he hears it anywhere)
    const near = (line.hears ?? this.scene.hears ?? 'near') === 'near' && line.how === 'moving', far = near ? a.far?.(line.who) ?? null : null;
    this.away = far !== null && far > (this.away ? BACK : LEFT);
    return this.away ? 'far' : null;
  }
  /** broken off. It is said again from its beginning, unless he had heard nearly all of it */
  private cut(why: 'fight' | 'busy' | 'far' | null): void {
    const was = this.on!;
    if (this.t >= HEARD * this.long) this.done.add(was.line.id);
    // (behind whatever pushes in before it)
    else { const i = this.queue.findIndex((r) => !r.now); this.queue.splice(was.now ? 0 : i < 0 ? this.queue.length : i, 0, was); }
    this.waits = why;
    this.pause = 0;
    this.end(true);
  }
  private end(cut: boolean): void { this.on = null; this.caption = null; this.tell.hush?.(cut); }

  /** the lines from here to the next cue */
  private from(i: number): OutsideStep[] {
    const next = this.all.findIndex((l, k) => k >= i && !('sign' in l) && l.cue);
    return this.all.slice(i, next < 0 ? undefined : next);
  }
  private add(lines: readonly OutsideStep[]): void {
    const mine = lines.filter(isSaid).filter((l) => MINE.includes(l.how) && !this.asked.has(l.id) && !this.done.has(l.id));
    for (const line of mine) this.asked.add(line.id);
    const ready = mine.map((line) => ({ line, now: this.fighting || line.how === 'shout' })), old = ready.filter((r) => !r.now), i = this.queue.findIndex((r) => !r.now);
    this.queue.splice(i < 0 ? this.queue.length : i, 0, ...ready.filter((r) => r.now));
    this.queue.push(...old);
  }
}
