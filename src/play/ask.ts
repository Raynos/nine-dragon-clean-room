// One press the game asks of the player, as data, and the thing that listens for it. Missions (a goal of kind "press"),
// scenes and talks all write it like this. It counts in ticks of the game, and knows no screen and no key.
// Tools run this file as it is, so it imports nothing.

/** click: once.  knock: several, quickly.  hold: keep it down.  both: two at once.  squeeze: in time, slowly.
 *  wind: keep it down, and a ratchet keeps what he has won when he lets go. */
export const HOWS = ['click', 'knock', 'hold', 'both', 'squeeze', 'wind'] as const;
export type How = (typeof HOWS)[number];
export interface Ask {
  /** a button of the game, by its name there (core/input.ts: Action) */
  button: string;
  /** "click" unless said */
  how?: How;
  /** what stands on the button. An empty string: nothing does */
  say?: string;
  /** hold and both: how long (1.5). wind: how long for all of it (6). squeeze: from one to the next (1.6) */
  secs?: number;
  /** knock: how many (3). squeeze: how many (6). wind: teeth of the ratchet (12) */
  times?: number;
  /** the second button of "both". A wheel that takes two hands has one too */
  with?: string;
  /** "both", and he holds only the first: the other goes down by itself, and stays down */
  alone?: true;
  /** Tao won't. The button shows that it was heard, and nothing comes of it */
  refuses?: true;
}
/** the player's buttons. `hit`: it went down in the last `early` seconds, and nobody has used that yet */
export interface Hands { held(button: string): boolean; hit(button: string, early: number): boolean }

const TICK = 1 / 60;
/** a click may come this long before the button lights (s) */
export const EARLY = 0.25;
/** a knock this long after the last one begins again (s) */
const LAPSE = 1.2;
/** a squeeze sooner than this share of the time between two does nothing yet */
const SOON = 0.65;
/** let go of a hold, and it runs back this many times as fast */
const BACK = 2;
const SECS: Record<How, number> = { click: 0, knock: 0, hold: 1.5, both: 1.5, squeeze: 1.6, wind: 6 }, TIMES: Record<How, number> = { click: 1, knock: 3, hold: 1, both: 1, squeeze: 6, wind: 12 };

/** what was heard this tick. `count`: a knock, a squeeze or a tooth that counts. `soon`: a squeeze out of time */
export type Heard = 'down' | 'count' | 'soon' | 'refused' | 'done' | null;

export class Asking {
  readonly ask: Ask;
  readonly how: How;
  readonly secs: number;
  readonly times: number;
  /** 0 to 1. Of a wheel: how far it has been wound */
  share = 0;
  /** knocks, squeezes or teeth so far */
  count = 0;
  /** how often he was refused */
  refused = 0;
  done = false;
  on = false;
  /** somebody winds with him: 2 is twice as fast */
  help = 1;
  /** how far down each of the two buttons is, 0 to 1 */
  readonly down = { first: 0, second: 0 };
  private stale = new Set<string>();
  private since = Infinity;
  private first = false;

  constructor(ask: Ask) {
    this.ask = ask;
    this.how = ask.how ?? 'click';
    this.secs = ask.secs ?? SECS[this.how]; this.times = ask.times ?? TIMES[this.how];
  }
  /** the button lights. `from`: how far a wheel was wound before */
  start(from = 0): this {
    this.on = true; this.done = false; this.first = true; this.since = Infinity; this.refused = 0;
    this.share = this.how === 'wind' ? Math.min(1, Math.max(0, from)) : 0;
    this.count = this.how === 'wind' ? this.teeth() : 0;
    this.share = this.how === 'wind' ? this.count / this.times : 0;
    return this;
  }
  /** it goes out, and nothing is left of a press that was half done */
  stop(): void { this.on = false; this.down.first = this.down.second = 0; this.stale.clear(); }

  /** 0 to 1 through the wait for the next squeeze: 1 is the moment */
  get beat(): number { return Math.min(1, this.since / this.secs); }
  private teeth(): number { return Math.floor(this.share * this.times + 1e-6); }
  /** held, and pressed after it lit */
  private held(hands: Hands, button: string): boolean {
    if (!hands.held(button)) this.stale.delete(button);
    return hands.held(button) && !this.stale.has(button);
  }

  /** once a tick of the game */
  tick(hands: Hands): Heard {
    if (!this.on || this.done) return null;
    const { ask, how } = this, two = ask.with !== undefined;
    if (this.first) { this.first = false; for (const b of [ask.button, ...(two ? [ask.with!] : [])]) if (hands.held(b)) this.stale.add(b); }
    const hit = hands.hit(ask.button, EARLY), one = this.held(hands, ask.button), other = two && this.held(hands, ask.with!);
    this.since += TICK;
    this.down.first = one ? 1 : Math.max(0, this.down.first - TICK * 8);
    if (!ask.alone) this.down.second = other ? 1 : Math.max(0, this.down.second - TICK * 8);
    if (ask.refuses) { if (!hit) return null; this.refused++; this.down.first = 1; return 'refused'; }

    if (how === 'click') { if (!hit) return null; this.down.first = this.count = 1; return this.end(); }
    if (how === 'knock' || how === 'squeeze') {
      if (how === 'knock' && this.count && this.since > LAPSE) this.count = this.share = 0;
      if (!hit) return null;
      this.down.first = 1;
      if (how === 'squeeze' && this.count && this.since < this.secs * SOON) return 'soon';
      this.since = 0; this.count++; this.share = this.count / this.times;
      return this.count >= this.times ? this.end() : 'count';
    }
    const both = one && (!two || ask.alone === true || other), step = TICK * this.help / this.secs;
    if (how === 'wind') {
      const was = this.count;
      if (both) this.share = Math.min(1, this.share + step); else this.share = Math.max(this.count / this.times, this.share - step * BACK);
      this.count = Math.max(was, this.teeth());
      return this.count >= this.times ? this.end() : this.count > was ? 'count' : hit ? 'down' : null;
    }
    this.share = both ? Math.min(1, this.share + step) : Math.max(0, this.share - step * BACK);
    // (his own is half way: the other side goes down, and no hand of his is on it)
    if (ask.alone && (this.share >= 0.5 || this.down.second > 0)) this.down.second = Math.min(1, this.down.second + TICK * 2);
    return this.share >= 1 - 1e-6 && (!ask.alone || this.down.second >= 1) ? this.end() : hit ? 'down' : null;
  }
  private end(): 'done' { this.share = 1; this.done = true; return 'done'; }
}

/** what is wrong with one, in plain words */
export function askFaults(x: unknown): string[] {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return ['a press is an object with a "button"'];
  const a = x as Ask, out: string[] = [], how = a.how ?? 'click', KEYS = ['button', 'how', 'say', 'secs', 'times', 'with', 'alone', 'refuses'];
  for (const k of Object.keys(a)) if (!KEYS.includes(k)) out.push(`a press has no "${k}"`);
  if (typeof a.button !== 'string' || !a.button) out.push('a press needs a button');
  if (!HOWS.includes(how)) return [...out, `"${how}" is no way to press. There are ${HOWS.join(', ')}`];
  if (a.secs !== undefined && !(typeof a.secs === 'number' && a.secs > 0)) out.push('"secs" is more than 0');
  if (a.secs !== undefined && (how === 'click' || how === 'knock')) out.push(`a ${how} takes no "secs"`);
  if (a.times !== undefined && !(Number.isInteger(a.times) && a.times > 1)) out.push('"times" is 2 or more');
  if (a.times !== undefined && ['click', 'hold', 'both'].includes(how)) out.push(`a ${how} takes no "times"`);
  if (how === 'both' && !a.with) out.push('"both" needs the second button, as "with"');
  if (a.with !== undefined && how !== 'both' && how !== 'wind') out.push(`a ${how} has one button`);
  if (a.with !== undefined && a.with === a.button) out.push('the two buttons are the same');
  if (a.alone && how !== 'both') out.push('only of "both" can one side go down by itself');
  return out;
}
