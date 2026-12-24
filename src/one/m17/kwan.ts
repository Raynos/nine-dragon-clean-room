// Miss Kwan (missions/m16-m20.md, M17): the rules of the dance, with no renderer and no fight under it. The tune is slow and in three. Between their two palms lies a
// blade as thin as a hairpin, and its point rests on his scar. Nobody in the room may notice.
//   Her thumb moves on the first beat, and she strikes on the third: parry there. He may strike on the second: a heel, an elbow, a turn a little too tight.
//   There is no health bar. There is the blade: at 0 it points at him, at 1 at her, and each clean stop turns it by a finger's width.
//   There are the heads: a stop off the beat, a blow off the beat, a brush against another couple, his hand snatched away, and one more of them turns round. At
//   three the guards walk in and the band stops. Four clean bars, and everybody looks at their own feet again.
//   hold     one strike in every two bars, then one in every bar
//   figure   the hands let go; when the lines close she offers him the empty one. Take that, and watch the other. Then an old gentleman cuts in, and she comes by behind him
//   chorus   eight bars of nothing but dancing; then on any beat, while the band slows down; and on the last note it is his
//
//   const dance = new Dance({ tries, from, seed });   dance.tick(dt, { parry, light, x, brushed });   dance.state: 'on', 'won', 'lost'
import { Rng } from '../../core/rng';

export const KWAN = {
  /** a beat (s), and how many make a bar */ beat: 0.7, bar: 3,
  /** a press so near the beat is clean, and so near it still stops her, but somebody sees it (s) */ clean: 0.17, rough: 0.34,
  /** his own blow has to be so near the second beat (s) */ light: 0.18,
  /** each clean stop turns the blade so far, each of his own blows; a missed one turns it back */ turns: 1 / 14, nudge: 1 / 40, back: 1 / 14,
  /** so many heads and the guards come; so many clean bars and they look away: lost never, once, twice, three times */ heads: 3, calm: [2, 1, 1, 1],
  /** in the hold he learns the beat: so many of his mistakes there turn no head */ learns: 2,
  /** the blade stands here when the figure opens, and here when the old gentleman cuts in */ opens: 0.42, cuts: 0.72,
  /** bars: every second one has a strike for so long; the hands are apart; he has one to choose in; strikes before the hands open again */ slow: 8, apart: 2, choose: 1, between: 5,
  /** bars with the old lady, and in which of them the point comes from behind; bars of nothing but dancing */ lady: 8, behind: [3, 6], free: 8,
  /** the last strikes: beats from one to the next, and how long a beat is then (s) */ last: [[3, 0.7], [2, 0.7], [4, 0.7], [2, 0.9], [3, 0.9], [2, 0.9], [3, 1.2], [2, 1.2]],
  /** lost never, once, twice, three times: so much wider is every window */ eases: [1.25, 1.5, 1.7, 1.8],
} as const;
export type Part = 'hold' | 'figure' | 'lady' | 'free' | 'chorus' | 'note';
/** where the band picks up again: the last chorus counts as one */
export type From = 'hold' | 'figure' | 'chorus';
export type Side = -1 | 1;
export interface Strike { /** when it lands, in beats since the band began */ at: number; /** which of her hands has the blade: -1 the one he holds in the hold */ side: Side; /** it comes from behind him: heard, not seen */ behind: boolean; answer: 'clean' | 'rough' | 'missed' | null }
export type DanceEvent =
  | { type: 'beat'; n: 1 | 2 | 3 } | { type: 'part'; part: Part }
  /** her thumb moves; or, behind him, a breath of silk */ | { type: 'thumb'; strike: Strike }
  | { type: 'stop'; clean: boolean; strike: Strike } | { type: 'scratch'; strike: Strike } | { type: 'light'; clean: boolean }
  /** the hands are apart; she holds this one out; he has taken one */ | { type: 'apart' } | { type: 'offers'; side: Side } | { type: 'took'; right: boolean }
  | { type: 'heads'; n: number; why: 'late' | 'light' | 'brushed' | 'hand' | null }
  | { type: 'last' } | { type: 'won' } | { type: 'lost' };
export interface Steps { parry: boolean; light: boolean; /** the stick, to the left or to the right */ x: number; /** they have touched another couple */ brushed: boolean }

export class Dance {
  state: 'on' | 'won' | 'lost' = 'on';
  part: Part; blade: number; heads = 0;
  /** beats since the band began, and how long one is now (s) */ at = 0; beat: number = KWAN.beat;
  strike: Strike | null = null; /** the hand she holds out, while he has to choose */ offers: Side | null = null;
  readonly events: DanceEvent[] = [];
  /** the furthest he has come: the band picks up there */ reached: From;
  private readonly rng: Rng; private readonly ease: number; private readonly calm: number;
  /** the beat this part began on, and the bar he last did something wrong in */ private since = 0; private wrong = -1; private hit = -9; private touching = false; private choice: number | null = null; private n = 0; private side: Side = -1; private answered = false; private lady = false; private learns: number = KWAN.learns;
  constructor(o: { tries?: number; from?: From; seed?: number } = {}) {
    this.rng = new Rng(o.seed ?? 17); this.ease = KWAN.eases[Math.min(o.tries ?? 0, KWAN.eases.length - 1)]!; this.calm = KWAN.calm[Math.min(o.tries ?? 0, KWAN.calm.length - 1)]!; this.reached = o.from ?? 'hold';
    this.part = this.reached === 'chorus' ? 'free' : this.reached; this.blade = { hold: 0, figure: KWAN.opens, chorus: 1 }[this.reached];
    this.events.push({ type: 'part', part: this.part }); if (this.part === 'figure') this.events.push({ type: 'apart' });
  }
  /** which beat of its bar it is: 0, 1, 2 and what lies between */
  get inBar(): number { return this.at % KWAN.bar; }
  get bar(): number { return Math.floor(this.at / KWAN.bar); }
  /** 0 to 1: how far her thumb has gone. It is what one reads */
  get thumb(): number { const s = this.strike; return s && !s.answer ? Math.min(1, Math.max(0, 1 - (s.at - this.at) / 2)) : 0; }
  private emit(e: DanceEvent): void { this.events.push(e); }
  private look(why: 'late' | 'light' | 'brushed' | 'hand'): void {
    if (this.part === 'hold' && why !== 'brushed' && this.learns > 0) { this.learns--; return; }
    this.wrong = this.bar; this.heads++; this.emit({ type: 'heads', n: this.heads, why });
    if (this.heads >= KWAN.heads) { this.state = 'lost'; this.strike = null; this.emit({ type: 'lost' }); }
  }
  private go(part: Part): void {
    this.part = part; this.since = Math.ceil(this.at - 1e-6); this.n = 0; this.strike = null; this.offers = null; this.choice = null;
    if (part === 'figure') { this.reached = 'figure'; this.emit({ type: 'apart' }); } if (part === 'free') this.reached = 'chorus';
    this.emit({ type: 'part', part });
  }
  private comes(at: number, side: Side, behind = false): void { this.strike = { at, side, behind, answer: null }; this.answered = false; this.emit({ type: 'thumb', strike: this.strike }); }

  tick(dt: number, h: Steps): void {
    if (this.state !== 'on') return;
    const was = Math.floor(this.at + 1e-9); this.at += dt / this.beat; const now = Math.floor(this.at + 1e-9);
    if (h.brushed && !this.touching) this.look('brushed'); this.touching = h.brushed; if (this.state !== 'on') return;
    this.hands(h); if (this.state !== 'on') return;
    this.late(); if (this.state !== 'on') return;
    for (let b = was + 1; b <= now && this.state === 'on'; b++) this.on(b);
  }
  /** what he pressed: one answer to each strike, the first one */
  private hands(h: Steps): void {
    if (this.offers !== null && this.choice === null && Math.abs(h.x) > 0.5) { this.choice = Math.sign(h.x); this.takes(); if (this.state !== 'on') return; }
    const s = this.strike;
    if (h.parry && s && !this.answered) {
      const off = Math.abs(s.at - this.at) * this.beat;
      // (long before it, his fingers close on nothing: that is no answer yet)
      if (off <= KWAN.rough * this.ease) {
        this.answered = true; const clean = off <= KWAN.clean * this.ease; s.answer = clean ? 'clean' : 'rough'; this.emit({ type: 'stop', clean, strike: s });
        if (clean) this.blade = Math.min(1, this.blade + (this.part === 'chorus' ? 0 : KWAN.turns)); else this.look('late');
      } else if (off < this.beat * 0.9) { this.answered = true; }
    }
    if (h.light && this.part === 'note') { const off = Math.abs(this.since + 2 - this.at) * this.beat; if (off <= KWAN.rough * this.ease) { this.state = 'won'; this.emit({ type: 'won' }); } return; }
    if (h.light && (this.part === 'hold' || this.part === 'figure') && this.offers === null && !this.apart) {
      if (this.bar - this.hit < 2) return; this.hit = this.bar;
      const clean = Math.abs(this.inBar - 1) * this.beat <= KWAN.light * this.ease; this.emit({ type: 'light', clean });
      if (clean) this.blade = Math.min(1, this.blade + KWAN.nudge); else this.look('light');
    }
  }
  /** the hands are apart, and other people pass between them */
  get apart(): boolean { return this.part === 'figure' && this.n === 0 && this.at < this.since + KWAN.apart * KWAN.bar; }
  private takes(): void {
    const right = this.choice === this.offers; this.side = (this.offers === 1 ? -1 : 1) as Side; this.offers = null; this.emit({ type: 'took', right });
    if (!right) { this.blade = Math.max(KWAN.opens, this.blade - KWAN.back); this.look('hand'); }
  }
  /** nobody answered, and it has landed: he snatches his hand away */
  private late(): void {
    const s = this.strike; if (!s || s.answer || (this.at - s.at) * this.beat <= KWAN.rough * this.ease) return;
    s.answer = 'missed'; this.emit({ type: 'scratch', strike: s });
    const least = this.part === 'hold' ? 0 : this.part === 'chorus' ? 1 : KWAN.opens; this.blade = Math.max(least, this.blade - KWAN.back); this.look('hand');
  }
  /** a beat has come */
  private on(b: number): void {
    const n = ((b % 3) + 1) as 1 | 2 | 3, first = n === 1, bar = Math.floor(b / 3), i = Math.floor((b - this.since) / 3); this.emit({ type: 'beat', n });
    if (first && this.heads && bar - this.wrong > this.calm) { this.heads = 0; this.emit({ type: 'heads', n: 0, why: null }); }
    if (this.part === 'chorus') return this.chorus(b);
    if (this.part === 'note') { if (b - this.since > 3) { this.since = b; this.emit({ type: 'last' }); } return; }
    if (!first) return;
    if (this.part === 'hold') { if (this.blade >= KWAN.opens) this.go('figure'); else if (i >= 1 && (i >= KWAN.slow || i % 2 === 1)) this.comes(b + 2, -1); }
    else if (this.part === 'figure') this.figure(b, i);
    else if (this.part === 'lady') { if (i >= KWAN.lady) { this.part = 'figure'; this.since = b; this.n = 0; this.emit({ type: 'part', part: 'figure' }); this.emit({ type: 'apart' }); } else if ((KWAN.behind as readonly number[]).includes(i)) this.comes(b + 2, 1, true); }
    else if (this.part === 'free' && i >= KWAN.free) { this.go('chorus'); this.next = b + 1; this.chorus(b); }
  }
  private figure(b: number, i: number): void {
    if (this.n === 0) {
      if (i === KWAN.apart) { this.offers = this.rng.next() < 0.5 ? -1 : 1; this.choice = null; this.emit({ type: 'offers', side: this.offers }); }
      else if (i >= KWAN.apart + KWAN.choose) { if (this.offers !== null) { this.choice = 0; this.takes(); if (this.state !== 'on') return; } this.n = 1; }
      return;
    }
    if (this.blade >= 1) return this.go('free');
    if (!this.lady && this.blade >= KWAN.cuts) { this.lady = true; return this.go('lady'); }
    if (this.n > KWAN.between) { this.since = b; this.n = 0; this.strike = null; this.emit({ type: 'apart' }); return; }
    this.n++; this.comes(b + 2, this.side);
  }
  /** the beat her thumb moves on next */ private next = 0;
  private chorus(b: number): void {
    const s = this.strike, l = KWAN.last; if (b < this.next || (s && !s.answer)) return;
    if (this.n >= l.length) { this.go('note'); this.since = b; this.emit({ type: 'last' }); return; }
    const [gap, long] = l[this.n]!; this.n++; this.beat = long; this.comes(b + 2, this.rng.next() < 0.5 ? -1 : 1); this.next = b + 2 + gap - 1;
  }
}
