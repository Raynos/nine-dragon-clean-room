// Who says it: now and then somebody near him, about what is known in that district by now. An exchange goes on with whoever stands
// beside them. Nothing is said while something else is (a talk, a home that answers): whoever calls this knows.
import type { Vec } from '../core/hook';
import type { Live } from '../crowd/view';
import { readFor } from '../talk/moving';
import { N, type News } from './news';

export interface Spoken { who: Live; text: string; han?: string; voice?: string; /** the fact it is about */ fact: string }
const d2 = (a: Vec, b: Vec): number => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
export class StreetTalk {
  /** what is being said */ now: Spoken | null = null;
  private wait: number; private left = 0; private rest: Spoken[] = []; private last = ''; private key = '';
  constructor(private readonly news: News, private readonly hear: (s: Spoken) => void = () => {}, /** is their face in the picture? Whoever is not seen to speak says nothing */ private readonly sees: (p: Live) => boolean = () => true) { this.wait = N.every / 3; }
  /** how long the voice takes (s) */
  lasts(secs: number): void { if (this.now) this.left = Math.max(this.left, secs + 0.25); }
  /** once a tick. `quiet`: nobody else has the word. If somebody takes it, whoever speaks breaks off */
  tick(dt: number, him: Vec, place: string, street: readonly Live[], quiet = true): void {
    if (this.now && !quiet) { this.now = null; this.rest = []; this.news.unsaid(this.key); this.wait = Math.min(this.wait, N.every / 4); }
    if (this.now && (this.left -= dt) <= 0) { this.now = null; const next = this.rest.shift(); if (next && quiet) this.speak(next); else this.rest = []; }
    if (this.now || (this.wait -= dt) > 0) return; this.wait = 1; if (!quiet) return;
    // (whoever stands about before whoever hurries past, and not the same one twice running)
    const near = street.filter((p) => Math.abs(p.pos.y - him.y) < 2.5 && d2(p.pos, him) < N.hears ** 2 && p.who.id !== this.last && !p.act).sort((a, b) => Number(b.idle) - Number(a.idle) || d2(a.pos, him) - d2(b.pos, him)), one = near.find((p) => this.sees(p)); if (!one) return;
    const said = this.news.pick(place); if (!said) { this.wait = 5; return; }
    this.wait = N.every; this.key = said.key; const with_ = street.filter((p) => p !== one && d2(p.pos, one.pos) < N.beside ** 2).sort((a, b) => d2(a.pos, one.pos) - d2(b.pos, one.pos))[0] ?? one;
    const all = said.lines.map((l, i): Spoken => ({ who: i % 2 ? with_ : one, text: l.text, ...(l.han && { han: l.han }), ...(l.voice && { voice: l.voice }), fact: said.fact.id })); this.rest = all.slice(1); this.speak(all[0]);
  }
  private speak(s: Spoken): void { this.now = s; this.left = readFor(s.text); this.last = s.who.who.id; this.hear(s); }
}
