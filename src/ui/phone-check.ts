// What a phone can tell about how the game runs on it, for the page "Phone check" in the settings: pictures a second, what draws, memory as far as it can be counted, and how far the
// last visit got. A phone closes a page that takes too much without a word, so the page writes down where it is while it goes along, and wipes nothing: whoever left by himself has said goodbye,
// and a visit without a goodbye was cut off. All of it stays on his phone.
import { browser } from '../zone/saves';

const KEPT = 'nine-dragon last visit', /** ms between two notes while he plays */ OFTEN = 5000;

export interface Note { /** how far: a step of the loading (page.ts), or `plays` */ step: string; /** s since the page was opened */ secs: number; /** s of them he played */ played: number; /** MB on the graphics chip, by three's own count */ chip: number; /** `on`: he sees it, `away`: he has put it away or left */ is: 'on' | 'away' }
type Keeps = Pick<Storage, 'getItem' | 'setItem'>;

/** the loading's steps, in words he can read out */
const CALLED: readonly (readonly [RegExp, string])[] = [
  [/^plays$/, 'playing'], [/^waits$/, 'the first page'], [/^begins$/, 'fetching the game'], [/^screen$/, 'starting the graphics'], [/^people/, 'dressing the people'], [/^place|^made$|^opened$|^free$/, 'building the streets'], [/^warm$|^heads$/, 'the first pictures'], [/^shaders$/, 'making the shaders'], [/^light$/, 'lighting the lamps'], [/^beat/, 'going on with the mission'],
];
export const called = (step: string): string => CALLED.find(([by]) => by.test(step))?.[1] ?? step;
const time = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Writes down where this visit is, and knows how the one before it ended */
export class Visits {
  /** the visit before this one, or null at the first */ last: Note | null = null; private keeps: Keeps | null = null; readonly now: Note = { step: 'waits', secs: 0, played: 0, chip: 0, is: 'on' };
  constructor(keeps: Keeps | null, private readonly clock: () => number, /** MB */ private readonly chip: () => number = () => 0) { this.takes(keeps); }
  /** the store is there: what stood in it is the visit before, and from now on every note goes there at once, also the one as the page is taken away */
  takes(keeps: Keeps | null): void { if (!keeps) return; this.keeps = keeps; this.last = this.reads(); this.writes(); }
  private reads(): Note | null { try { const n = JSON.parse(this.keeps?.getItem(KEPT) ?? 'null') as Note | null; return n && typeof n.step === 'string' ? n : null; } catch { return null; } }
  private writes(): void { this.now.secs = this.clock(); this.now.chip = Math.round(this.chip()); try { this.keeps?.setItem(KEPT, JSON.stringify(this.now)); } catch { /* a phone that keeps nothing */ } }
  /** it has come to this step */ at(step: string): void { this.now.step = step; this.writes(); }
  /** some seconds later. `plays`: the cover is gone and he is in the city */ goesOn(secs: number, plays: boolean): void { if (plays) { this.now.step = 'plays'; this.now.played += secs; } this.writes(); }
  /** he sees the page, or no longer */ seen(is: boolean): void { this.now.is = is ? 'on' : 'away'; this.writes(); }
}
/** what is said of the visit before */
export function lastSays(n: Note | null): { text: string; bad: boolean } {
  if (!n) return { text: 'There was none before this one.', bad: false };
  const far = `${n.played ? `${time(n.played)} of play, ` : ''}${time(n.secs)} after opening`, chip = n.chip ? `, ${n.chip} MB of graphics counted` : '';
  return n.is === 'away' ? { text: `Left as it should be: ${far}${chip}.`, bad: false } : { text: `Cut off while ${called(n.step)}: ${far}${chip}. The phone may have closed the page.`, bad: true };
}

/** pictures over the last minute of play: a menu or a loading place counts for nothing */
export class Minute {
  private each: { ms: number; n: number; longest: number }[] = []; private was = 0;
  shown(at: number, on: boolean): void {
    const gap = at - this.was; this.was = on ? at : 0; if (!on || gap === at) return; let s = this.each.at(-1); if (!s || s.ms >= 1000) this.each.push((s = { ms: 0, n: 0, longest: 0 })); s.ms += gap; s.n++; s.longest = Math.max(s.longest, gap); if (this.each.length > 60) this.each.shift();
  }
  read(): { fps: number; slowest: number; longest: number; secs: number } | null {
    const all = this.each.filter((s) => s.ms >= 1000), ms = all.reduce((n, s) => n + s.ms, 0); if (!ms) return null;
    return { fps: (all.reduce((n, s) => n + s.n, 0) * 1000) / ms, slowest: Math.min(...all.map((s) => (s.n * 1000) / s.ms)), longest: Math.max(...all.map((s) => s.longest)), secs: ms / 1000 };
  }
}

interface Draws { readonly backend?: { isWebGPUBackend?: boolean }; readonly domElement: { width: number; height: number }; readonly info: { memory: object } }
/** what the page (pages/one/page.ts) has for it. None on a computer, and then there is no such page in the settings */
export const PHONE: { visits: Visits | null; minute: Minute; draws: Draws | null } = { visits: null, minute: new Minute(), draws: null };
const chipMB = (): number => ((PHONE.draws?.info.memory as { total?: number } | undefined)?.total ?? 0) / 1e6;

/** once, as the page opens on a phone. `store`: the way all saves go (zone/saves.ts), which first puts back what the browser has lost: a note written before that could stand in a save's way. Until then, 1.5 s at the most, the notes wait in the page */
export function minds(doc: Document, win: Window, store: Promise<Keeps | null> = browser()): Visits {
  const v = (PHONE.visits = new Visits(null, () => performance.now() / 1000, chipMB)), seen = (): void => { v.seen(doc.visibilityState !== 'hidden'); };
  doc.addEventListener('visibilitychange', seen); win.addEventListener('pageshow', seen); win.addEventListener('pagehide', () => { v.seen(false); });
  void store.then((s) => { v.takes(s); });
  setInterval(() => { if (doc.visibilityState !== 'hidden') v.goesOn(OFTEN / 1000, doc.documentElement.dataset.shown === 'yes' && !doc.body.classList.contains('loading') && !doc.body.classList.contains('titled')); }, OFTEN); return v;
}

/** the lines of the page, also as he copies them */
export function lines(win: Pick<Window, 'innerWidth' | 'innerHeight' | 'devicePixelRatio'> & { navigator: { userAgent: string } }): { now: string[]; last: ReturnType<typeof lastSays> } {
  const { draws, minute, visits } = PHONE, m = minute.read(), page = (globalThis as { performance?: { memory?: { usedJSHeapSize: number } } }).performance?.memory, chip = Math.round(chipMB());
  return {
    now: [
      m ? `Pictures: ${Math.round(m.fps)} a second over the last ${Math.round(m.secs)} s of play. The slowest second had ${Math.round(m.slowest)}, the longest picture took ${Math.round(m.longest)} ms.` : 'Pictures: play for a while first, then come back here.',
      draws ? `Drawn by ${draws.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'}, ${draws.domElement.width} x ${draws.domElement.height}.` : 'Nothing is drawn yet.',
      `Screen: ${win.innerWidth} x ${win.innerHeight} at ${Number(win.devicePixelRatio.toFixed(2))}.`,
      chip ? `Graphics memory: ${chip} MB, as far as the game can count it.` : 'Graphics memory: none yet.',
      page ? `Page memory: ${Math.round(page.usedJSHeapSize / 1e6)} MB.` : 'Page memory: this browser does not say.',
      `Open for ${time(visits?.now.secs ?? 0)}, played ${time(visits?.now.played ?? 0)}.`,
      win.navigator.userAgent,
    ], last: lastSays(visits?.last ?? null),
  };
}
