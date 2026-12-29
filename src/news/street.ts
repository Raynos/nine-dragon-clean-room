// A person who can see the street gives the news. A neighbour close enough
// to hear can answer. The same street often has two floors at the same x,z.
import type { Vec } from '../core/hook';
import type { Live } from '../crowd/view';
import { readFor } from '../talk/moving';
import type { Deed } from '../zone/parts/news';
import { N, type News } from './news';

export interface Spoken { who: Live; text: string; han?: string; voice?: string; /** the fact it is about */ fact: string; replyTo?: Live }
const d2 = (a: Vec, b: Vec): number => (a.x-b.x)**2 + (a.z-b.z)**2;
const close = (p: Live, him: Vec): boolean =>
  !p.act && Math.abs(p.pos.y-him.y)<2.5 && d2(p.pos,him)<=N.hears**2;
function beside(a: Live, b: Live): boolean {
  const run = d2(a.pos,b.pos), rise = Math.abs(a.pos.y-b.pos.y);
  // Allow a conversation up an occupied flight of stairs. Separate two
  // nearly superimposed people behind the floor of a gallery.
  return a!==b && a.who.id!==b.who.id && run+rise*rise<N.beside**2 && rise<=.5+.75*Math.sqrt(run);
}

export class StreetTalk {
  now: Spoken | null = null;
  private place = '';
  private wait: number; private left = 0; private rest: Spoken[] = []; private last = ''; private key = '';
  constructor(
    private readonly news: News,
    private readonly hear: (s: Spoken) => void = () => {},
    private readonly sees: (p: Live) => boolean = () => true,
    private readonly local?: (place: string, report: Readonly<Deed>) => string | undefined,
  ) { this.wait = N.every / 3; }
  lasts(secs: number): void { if (this.now) this.left = Math.max(this.left, secs + 0.25); }
  tick(dt: number, him: Vec, place: string, street: readonly Live[], quiet = true): void {
    if (this.now && !quiet) {
      // A local answer is extra. Its interruption must not replay a report already heard.
      if (!this.now.replyTo) this.news.unsaid(this.key);
      this.now = null; this.rest = []; this.wait = Math.min(this.wait,N.every/4);
    }
    if (this.now && (this.left -= dt) <= 0) {
      this.now = null;
      const next = this.rest.shift();
      if (next && quiet) {
        const here = (p: Live) => street.includes(p) && close(p,him) && this.sees(p);
        if (here(next.who) && (!next.replyTo || (this.place===place && here(next.replyTo) && beside(next.who,next.replyTo)))) this.speak(next);
        else {
          this.rest = [];
          if (!next.replyTo) this.news.unsaid(this.key);
        }
      } else this.rest = [];
    }
    if (this.now || (this.wait -= dt) > 0) return;
    this.wait = 1; if (!quiet) return;
    const near = street.filter(p => close(p,him));
    const one = near.filter(p => p.who.id!==this.last && d2(p.pos,him)<N.hears**2)
      .sort((a,b) => Number(b.idle)-Number(a.idle) || d2(a.pos,him)-d2(b.pos,him)).find(p => this.sees(p));
    if (!one) return;
    const said = this.news.pick(place);
    if (!said) { this.wait = 5; return; }
    this.wait = N.every; this.key = said.key; this.place = place;
    const exchange = said.lines.length > 1;
    const other = exchange || (said.report && this.local)
      ? near.filter(p => beside(p,one)).sort((a,b) => d2(a.pos,one.pos)-d2(b.pos,one.pos)).find(p => this.sees(p))
      : undefined;
    const all = said.lines.map((l,i): Spoken => ({ who: i%2 && other ? other : one, text:l.text,
      ...(l.han && {han:l.han}), ...(l.voice && {voice:l.voice}), fact:said.fact.id }));
    if (other && !exchange && said.report) {
      const text = this.local?.(place,said.report);
      if (text) all.push({who:other,replyTo:one,text,fact:said.fact.id});
    }
    this.rest = all.slice(1); this.speak(all[0]);
  }
  private speak(s: Spoken): void { this.now = s; this.left = readFor(s.text); this.last = s.who.who.id; this.hear(s); }
}
