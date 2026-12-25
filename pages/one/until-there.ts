// A beat of a mission is not there yet: its place is still being built, or its people. He sees the loading screen meanwhile, and neither plain black nor the city he
// stood in. That is so when the page opens again in the middle of a mission, when a mission begins or goes on, and between two beats in different places. The beat
// rests as soon as it is there, until its first picture is whole. Nobody waits for ever: after LONGEST he is told what is missing, and has the city. Only the time counts
// in which the page is awake: a phone that is put away stands still, and so does a tab behind others, while the clock goes on.
import type { Playing } from './types';
import beatPart from '../../src/zone/parts/beat';
import type { Visit } from '../../src/zone/visit';

/** `coming`: it is asked for and not there; `breaks`: give it up (src/zone/stories/beats.ts) */
export type Coming = Playing & { readonly coming?: boolean; breaks?(why: Error): void };
/** ms: so long plain dark may last before the loading screen comes over it (a beat that is there by then has until NEARLY for its picture: a screen that only flashes up is worse than a cut), so long the screen stands at least, so long a beat may take, and its first picture after that */
export const DARK = 700, NEARLY = 1400, STANDS = 600, LONGEST = 40000, WHOLE = 20000;
/** Is something missing? `amid`: he was in the middle of a mission as the page opened, so as long as he only walks about it has not gone on yet */
export const lacking = (p: Coming | null, amid: boolean): boolean => (!p || p.roams ? amid : !!p.coming);
/** the mission he is in the middle of: it goes on by itself (the marks are the missions' own, src/one/stories/city) */
export function amidst({ quests, file }: Pick<Visit, 'quests' | 'file'>): string | null {
  for (const [k, v] of Object.entries(file.mine.get(beatPart).at)) if (v && k.endsWith(' amid') && quests.on(k.slice(0, -5))) return k.slice(0, -5); return null;
}

interface Does { lacks(): boolean; gone(): boolean; /** the loading screen comes */ shows(): void; /** done when the first picture of it is whole */ whole(): Promise<unknown>; /** it did not come */ gives(): void }
const rest = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
/** ms: more than this between two looks at the clock, and the page stood still */
const LOOKS = 100, STILL = 250;
/** Done when the page has been awake for so long (or `over`): what stands still in the background gets its time when he is back */
export async function awake(ms: number, over: () => boolean = () => false): Promise<void> {
  let left = ms, last = performance.now(); while (left > 0 && !over()) { await rest(Math.min(left, LOOKS)); const now = performance.now(); if (!globalThis.document?.hidden) left -= Math.min(now - last, STILL); last = now; }
}
export class UntilThere {
  /** somebody waits already */ on = false;
  constructor(private readonly o: Does, private readonly longest = LONGEST) {}
  /** nothing of it may be played now: it is there, and he does not see it yet */
  get rests(): boolean { return this.on && !this.o.lacks(); }
  /** false: somebody waits already, or nothing is missing */
  async waits(): Promise<boolean> {
    const { o } = this; if (this.on || !o.lacks()) return false; this.on = true; let since = 0; const now = (): void => { since = performance.now(); o.shows(); }; let shows = setTimeout(() => { if (o.lacks()) now(); else shows = setTimeout(now, NEARLY - DARK); }, DARK);
    try { if (await this.comes()) { let whole = false; await Promise.race([o.whole(), awake(WHOLE, () => whole)]).finally(() => { whole = true; }); } clearTimeout(shows); if (since && !o.gone()) await rest(STANDS - (performance.now() - since)); } finally { clearTimeout(shows); this.on = false; } return true;
  }
  /** The same under a cover that somebody else takes away: only until it is there. False: it was given up */
  async under(): Promise<boolean> { this.on = true; try { return await this.comes(); } finally { this.on = false; } }
  private async comes(): Promise<boolean> {
    const { o } = this; let late = false, there = false; void awake(this.longest, () => there).then(() => { late = !there; });
    while (!o.gone() && o.lacks()) { if (late) { o.gives(); return false; } await rest(16); } there = true; return !o.gone();
  }
}

/** A part breaks at its beginning, for a file of it does not come: the mission begins again by itself, and that is another try. But not for ever, for he sees only the
 *  loading screen meanwhile (a script of mission 1 refused, 25 December 2026) */
export class Breaks {
  private had = 0; private from = 0; private last = -Infinity;
  constructor(private readonly longest = LONGEST / 1000, /** s: later than that it is another matter */ private readonly apart = 30) {}
  /** one has just broken, and it begins again */
  tries(t: number): boolean { return t - this.last < 3; }
  /** once a tick, at `t` (s): so often something `broke` by now; `on`: a part is there and is played. True: it is given up */
  tick(t: number, broke: number, on: boolean): boolean {
    if (on) this.last = -Infinity; if (broke <= this.had) { this.had = broke; return false; } this.had = broke; if (t - this.last > this.apart) this.from = t; this.last = t;
    if (t - this.from < this.longest) return false; this.last = -Infinity; return true;
  }
}
/** a part of a mission is there, and he is in it */
export const inIt = (p: Playing | null): boolean => !!p && !p.roams && (!('now' in p) || !!p.now);
