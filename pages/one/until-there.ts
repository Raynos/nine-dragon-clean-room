// A beat of a mission is not there yet: its place is still being built, or its people. He sees the loading screen meanwhile, and neither plain black nor the city he
// stood in. That is so when the page opens again in the middle of a mission, when a mission begins or goes on, and between two beats in different places. The beat
// rests as soon as it is there, until its first picture is whole. Nobody waits for ever: after LONGEST he is told what is missing, and has the city.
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
export class UntilThere {
  /** somebody waits already */ on = false;
  constructor(private readonly o: Does, private readonly longest = LONGEST) {}
  /** nothing of it may be played now: it is there, and he does not see it yet */
  get rests(): boolean { return this.on && !this.o.lacks(); }
  /** false: somebody waits already, or nothing is missing */
  async waits(): Promise<boolean> {
    const { o } = this; if (this.on || !o.lacks()) return false; this.on = true; let since = 0; const now = (): void => { since = performance.now(); o.shows(); }; let shows = setTimeout(() => { if (o.lacks()) now(); else shows = setTimeout(now, NEARLY - DARK); }, DARK);
    try { if (await this.comes()) await Promise.race([o.whole(), rest(WHOLE)]); clearTimeout(shows); if (since && !o.gone()) await rest(STANDS - (performance.now() - since)); } finally { clearTimeout(shows); this.on = false; } return true;
  }
  /** The same under a cover that somebody else takes away: only until it is there. False: it was given up */
  async under(): Promise<boolean> { this.on = true; try { return await this.comes(); } finally { this.on = false; } }
  private async comes(): Promise<boolean> {
    const { o } = this, by = performance.now() + this.longest; while (!o.gone() && o.lacks()) { if (performance.now() > by) { o.gives(); return false; } await rest(16); } return !o.gone();
  }
}
