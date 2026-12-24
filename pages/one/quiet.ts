// When the voices are still. They have a sound line of their own, beside the engine's (page.ts). The menu of the pause and a page he has left stop both. A window
// over the game (a counter, the map, his bag) stops the engine's; the voices' it stops only if a line of the story is up, which stands still with the game
// and goes on where it stopped. So whoever serves at a counter can be heard while her window is open.
interface Line { suspend(): unknown; resume(): unknown }
type Doc = Pick<Document, 'addEventListener' | 'visibilityState'>;

export class Quiet {
  private menu = false; private held = false; private still = false;
  /** `voices`: none if the page is silent. `story`: a line of the story is up now */
  constructor(private readonly sounds: Line, private readonly voices: Line | null, private readonly story: () => boolean, private readonly doc: Doc, page: Pick<Window, 'addEventListener'>) {
    // (a browser lets a sound line begin only from a touch or a key of his)
    for (const e of ['pointerdown', 'keydown']) page.addEventListener(e, () => { if (this.speaks) void voices?.resume(); });
    // (the engine has gone on by itself as he came back: not under a pause)
    doc.addEventListener('visibilitychange', () => { if (this.still && doc.visibilityState !== 'hidden') sounds.suspend(); this.sets(); });
    page.addEventListener('pagehide', () => { void voices?.suspend(); }); page.addEventListener('pageshow', () => { this.sets(); });
  }
  private get speaks(): boolean { return !this.menu && !this.held && this.doc.visibilityState !== 'hidden'; }
  private sets(): void { if (this.speaks) void this.voices?.resume(); else void this.voices?.suspend(); }
  /** everything stands still, or goes on. `window`: for a window over the game, and not for the menu */
  readonly set = (on: boolean, window = false): void => { this.still = on; this.menu = on && !window; this.held = on && window && this.story(); if (on) this.sounds.suspend(); else this.sounds.resume(); this.sets(); };
}
