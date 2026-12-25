// When the voices are still. They have a sound line of their own, beside the engine's (page.ts). The menu of the pause and a page he has left stop both. A window
// over the game (a counter, the map, his bag) stops the engine's; the voices' it stops only if a line of the story is up, which stands still with the game
// and goes on where it stopped. So whoever serves at a counter can be heard while her window is open.
interface Line { suspend(): unknown; resume(): unknown }
/** What a browser takes for his own doing. A phone doesn't count the finger that comes down, only the one that goes up and the tap it makes. (iOS also takes the sound away for a call or the lock, so each one counts, and not only
 *  the first) */
export const HIS = ['touchend', 'pointerup', 'click', 'mousedown', 'keydown'] as const;
type Doc = Pick<Document, 'addEventListener' | 'visibilityState'>;
/** What the page tells an iPhone about its sound (Safari has it, other browsers don't). `auto`: the switch at its side for silent silences the page. `playback`: it is heard all the same, as a film is, and whatever else he
 *  listens to stops */
export interface Session { type: string }
const sessionHere = (): Session | null => (globalThis as { navigator?: { audioSession?: Session } }).navigator?.audioSession ?? null;

export class Quiet {
  private menu = false; private held = false; private still = false; private on = false;
  /** `voices`: none if the page is silent. `story`: a line of the story is up now */
  constructor(private readonly sounds: Line, private readonly voices: Line | null, private readonly story: () => boolean, private readonly doc: Doc, page: Pick<Window, 'addEventListener'>, private readonly session: Session | null = sessionHere()) {
    // (a browser lets a sound line begin only from a touch or a key of his)
    // (caught on their way down: the settings and the signs over the picture keep some of them to themselves)
    for (const e of HIS) page.addEventListener(e, () => { if (this.speaks) this.wakes(); }, { capture: true, passive: true });
    // (the engine has gone on by itself as he came back: not under a pause)
    doc.addEventListener('visibilitychange', () => { if (this.still && doc.visibilityState !== 'hidden') sounds.suspend(); this.sets(); this.tells(); });
    page.addEventListener('pagehide', () => { void voices?.suspend(); this.tells(false); }); page.addEventListener('pageshow', () => { this.sets(); this.tells(); });
  }
  /** he has pressed Play: from now on the page is a thing that plays. (On the title what he listens to beside it goes on, and so it may again whenever he looks at something else) */
  plays(): void { this.on = true; this.tells(); }
  private tells(seen = this.doc.visibilityState !== 'hidden'): void { if (!this.session || !this.on) return; try { this.session.type = seen ? 'playback' : 'auto'; } catch { /* then as the phone has it */ } }
  private get speaks(): boolean { return !this.menu && !this.held && this.doc.visibilityState !== 'hidden'; }
  /** (a browser that says no, because it takes this for nobody's doing, is asked again at his next touch) */
  private wakes(): void { void Promise.resolve(this.voices?.resume()).catch(() => undefined); }
  private sets(): void { if (this.speaks) this.wakes(); else void this.voices?.suspend(); }
  /** everything stands still, or goes on. `window`: for a window over the game, and not for the menu */
  readonly set = (on: boolean, window = false): void => { this.still = on; this.menu = on && !window; this.held = on && window && this.story(); if (on) this.sounds.suspend(); else this.sounds.resume(); this.sets(); };
}
