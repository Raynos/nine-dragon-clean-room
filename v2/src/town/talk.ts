// Who on the street says what, and when: hawkers call, people who are together talk, and they answer what happens. The
// lines and their rules are data (lines.ts, TALK); this finds somebody near enough to overhear with the right voice.
// One thing is said at a time, the same thing not again for minutes, and nothing at all while the story speaks.
import { wordsOf } from '../audio/voices/files';
import { line, SPEAKERS } from '../audio/voices/lines';
import type { TakeKey } from '../audio/voices/shelf';
import type { Teller } from '../audio/voices/teller';
import type { Vec } from '../core/hook';
import { Rng } from '../core/rng';
import { DISTRICTS } from '../ground/atlas';
import { remembered, type LocalEvents } from './neighbours';
import type { Said } from '../scene/player';
import type { Live } from './crowd';
import { STREET_LINES, TALK, type StreetLineId, type Talk } from './lines';

type When = Talk['when'];
/** m from the hero to who begins, at most */
const REACH: Record<When, number> = { local: 9, call: 14, chat: 9, pass: 7, rain: 10, hero: 4.5, wave: 18, greet: 16, falling: 16, fight: 18, 'after-fight': 14 };
/** what is said first when several things could be */
const FIRST: readonly (readonly When[])[] = [['greet'], ['wave'], ['local'], ['hero'], ['pass', 'rain'], ['chat', 'call', 'chat']];
/** s before the same thing is said again, and of quiet between two things */
const AGAIN = { call: 45, other: 200 }, QUIET = [4, 10] as const;
/** people in one conversation stand this near each other (m); it is over when the hero is this far off */
const TOGETHER = 7, LOST = 22;
/** s between two lines of one conversation, and to wait for a recording to load */
const BREATH = 0.35, PATIENCE = 1.5;
/** a word about something that happened is still worth saying this long after (s) */
const FRESH = 4;

export interface Street {
  hero: Vec;
  /** 0 to 1 */
  rain: number;
  /** is this quest finished? */
  done(quest: string): boolean;
  /** somebody in the story speaks, or a choice is open */
  hush: boolean;
  events?: LocalEvents;
}

export class StreetTalk {
  /** who speaks now, and who they speak with */
  speaker: Live | null = null;
  party: readonly Live[] = [];
  private on: { talk: Talk; who: Live[]; i: number; wait: number } | null = null;
  private news: { when: When; left: number } | null = null;
  private last = new Map<Talk, number>();
  private clock = 0;
  private quiet = 3;
  private readonly rng = new Rng('street talk');
  constructor(private readonly teller: Teller) {}

  /** something happened that people have a word for */
  tell(when: 'falling' | 'fight' | 'after-fight'): void { if (this.news?.when !== 'fight') this.news = { when, left: FRESH }; }
  /** a loudspeaker: over whatever was being said */
  announce(id: StreetLineId, at: Vec): void { this.stop(); this.teller.say(id, { ...at, y: at.y + 3 }); this.quiet = 2; }
  stop(): void {
    if (!this.on) return;
    // Shan can start a story just before the reply. If the two neighbours
    // are still here afterwards, let them return to the unfinished question.
    const { talk, i } = this.on;
    if (talk.landing && i < talk.say.length - 1) this.last.delete(talk);
    this.teller.hush();
    this.on = this.speaker = null;
    this.party = [];
    this.quiet = this.rng.range(...QUIET);
  }

  tick(dt: number, all: Iterable<Live>, w: Street): void {
    this.clock += dt;
    this.teller.tick(dt);
    if (this.news && (this.news.left -= dt) <= 0) this.news = null;
    if (w.hush) { this.stop(); this.teller.hush(); return; }
    if (this.on) {
      const { on } = this;
      if (on.talk.landing && (!w.events || remembered(w.events, on.talk.landing) !== on.talk.result)) return this.stop();
      if (on.who.some((a) => a.far > LOST || ((on.talk.when === 'chat' || on.talk.when === 'local') && (a.doing === 'run' || a.doing === 'hide' || a.doing === 'walk')))) return this.stop();
      if (this.news && !ANSWERS.has(on.talk.when)) this.stop(); else return this.go(dt);
    }
    if (this.teller.now) return;
    // (who waves has only a moment to call: that does not wait for the quiet to be over)
    let waves = false;
    if ((this.quiet -= dt) > 0 && !this.news) { for (const a of all) waves ||= a.job === 'wave' && a.far < REACH.wave; if (!waves) return; }
    const near = [...all].filter((a) => a.far < 18).sort((a, b) => a.far - b.far);
    for (const whens of this.news ? [[this.news.when]] : waves ? [['greet' as const], ['wave' as const]] : FIRST) {
      const can = TALK.flatMap((talk) => { const who = whens.includes(talk.when) && this.may(talk, w) ? cast(talk, near) : null; return who ? [{ talk, who }] : []; });
      if (!can.length) continue;
      this.on = { ...this.rng.pick(can), i: -1, wait: 0 };
      this.party = this.on.who;
      this.news = null;
      this.last.set(this.on.talk, this.clock);
      this.teller.next([...this.on.talk.say]);
      return;
    }
    // nobody near has anything to say: look again in a moment
    if (!waves) this.quiet = 1;
  }
  private may(t: Talk, w: Street): boolean {
    if (t.landing && (!w.events || remembered(w.events, t.landing) !== t.result)) return false;
    if ((t.after && !w.done(t.after)) || (t.until && w.done(t.until)) || (t.when === 'rain' && w.rain < 0.35)) return false;
    const last = this.last.get(t);
    return last === undefined || this.clock - last > (t.when === 'call' ? AGAIN.call : AGAIN.other);
  }
  /** the next line, once the one before it is said and this one is loaded */
  private go(dt: number): void {
    const on = this.on!;
    if (this.teller.now) return;
    this.speaker = null;
    const id = on.talk.say[on.i + 1];
    if (!id) return this.stop();
    on.wait += dt;
    if (on.wait < (on.i < 0 ? 0 : BREATH) || (!this.teller.ready(id) && on.wait < PATIENCE)) return;
    const a = on.who[++on.i];
    on.wait = 0;
    this.speaker = a;
    this.teller.say(id, () => ({ x: a.pos.x, y: a.pos.y + 1.5, z: a.pos.z }));
  }

  /** for the subtitles (scene/subtitles.ts), which know how near one must be */
  said(hero: Vec): Said[] {
    const s = this.teller.now;
    if (!s) return [];
    const l = line(s.id), key = s.key as TakeKey, at = typeof s.at === 'function' ? s.at() : s.at;
    return [{ id: `street/${s.n}`, s: { id: s.id, who: l.who, name: SPEAKERS[l.who].name, line: l, key, t: 0, end: s.length }, t: s.t, words: wordsOf(key), far: at ? Math.hypot(at.x - hero.x, at.y - 1.5 - hero.y, at.z - hero.z) : 0 }];
  }
}
const ANSWERS: ReadonlySet<When> = new Set<When>(['falling', 'fight', 'after-fight']);

/** somebody for every line of it, the first as near the hero as its kind asks and the others near the first; null when there is nobody */
function cast(talk: Talk, near: readonly Live[]): Live[] | null {
  const fit = (a: Live, voice: string): boolean => {
    if (a.who.voice !== voice) return false;
    switch (talk.when) {
      case 'call': return a.who.role === 'vendor' && a.idle;
      case 'greet': return a.job === 'wave' && !!a.greets;
      case 'wave': return a.job === 'wave' && a.who.role === 'watcher';
      case 'pass': return a.doing === 'walk';
      case 'fight': return true;
      case 'falling': case 'after-fight': return a.doing !== 'run';
      default: return a.idle;
    }
  };
  const voices = talk.say.map((id) => STREET_LINES[id].who);
  if (talk.landing) {
    const prefix = DISTRICTS[talk.landing].id + '/neighbour-';
    const a = near.find(x => x.who.id === prefix + 0);
    const b = near.find(x => x.who.id === prefix + 1);
    if (!a || !b || a.far > REACH.local || !fit(a, voices[0]) || !fit(b, voices[1])) return null;
    return Math.hypot(a.pos.x - b.pos.x, (a.pos.y - b.pos.y) * 2, a.pos.z - b.pos.z) < TOGETHER ? [a, b] : null;
  }
  for (const a of near) {
    if (a.far > REACH[talk.when]) return null;
    if (!fit(a, voices[0]) || (talk.at && !talk.at.some((d) => a.who.id.startsWith(`${d}/`)))) continue;
    const who: Live[] = [a];
    for (const v of voices.slice(1)) {
      const b = who.find((x) => x.who.voice === v) ?? near.find((x) => !who.includes(x) && fit(x, v) && Math.hypot(x.pos.x - a.pos.x, (x.pos.y - a.pos.y) * 2, x.pos.z - a.pos.z) < TOGETHER);
      if (!b) break;
      who.push(b);
    }
    if (who.length === voices.length) return who;
  }
  return null;
}
