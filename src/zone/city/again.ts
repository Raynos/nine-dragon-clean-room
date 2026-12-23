// A script of a district that did not come: the server was busy for a moment, or the line broke. It is asked for again after 2, 5 and 15 seconds, and once more
// when he comes back near it. Asking again at the same address does it, and what the script shares with the rest of the game still runs only once:
// tools/again.mjs asks that of each engine. Only Safari keeps it when another file failed that this script is made of: the build's links ask for that one
// a second time by themselves, and after that it takes a new page. Another address for the script doesn't help there either.
// A look that came and then failed fails again: nobody asks for that one.
import { FAR, NEAR } from './district';

/** s after the last try */
const AFTER = [2, 5, 15];
/** what Chrome, Firefox, Safari and the build's own loader say when a script or its style does not come */
const GONE = /dynamically imported module|importing a module|unable to preload/i;
export const didNotCome = (e: unknown): boolean => GONE.test(e instanceof Error ? e.message : String(e));

export class Again {
  private readonly all = new Map<string, { tries: number; at: number; /** he has been far from it since the last of the three */ away: boolean }>();
  /** another try has failed, at `now` (s). After the one for his coming back there is no more */
  missed(id: string, now: number): void { const tries = this.all.get(id)?.tries ?? 0; if (tries > AFTER.length) this.all.delete(id); else this.all.set(id, { tries: tries + 1, at: now + (AFTER[tries] ?? Infinity), away: false }); }
  /** it has come, or it is no use */
  over(id: string): void { this.all.delete(id); }
  waits(id: string): boolean { return this.all.has(id); }
  /** is it time to ask for it, with him `far` from it (m)? */
  now(id: string, now: number, far: number): boolean { const w = this.all.get(id); if (!w) return false; if (far > FAR && w.at === Infinity) w.away = true; return far < NEAR && (now >= w.at || w.away); }
}
