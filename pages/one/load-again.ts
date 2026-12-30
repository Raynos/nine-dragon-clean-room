// A part of a mission did not load (GitHub was busy, or the line broke in a lift or a train). He has the city meanwhile, and one button that saves and opens the page
// again: there the mission goes on where it was. The page does not ask for the files again by itself: each mission keeps what it has asked for, and Safari keeps a
// script's failure as long as the page is open (src/zone/city/again.ts). A new page has neither.
import { keyName } from '../../src/core/keys';

export interface Told { /** the mission still waits for it */ waits(): boolean; /** nothing lies over the city, and he only walks about */ free(): boolean; /** does the site answer? Without it he would leave the game for the browser's own page */ answers(): Promise<boolean>; opens(): void }
/** ms: so long the whole sentence stands, then the button alone */ export const READS = 10000;
/** The key on the button: L, or the first of the others that he has given no work of his own (none of them has any by itself. In a talk L opens the log, and there the button isn't) */ export const keyOf = (his: Readonly<Record<string, string>>): string | null => ['KeyL', 'KeyO', 'KeyN', 'Digit0', 'Digit9'].find((k) => !Object.values(his).includes(k)) ?? null;
export class LoadAgain {
  /** what is to be seen of it now */ looks: 'none' | 'whole' | 'button' = 'none'; over = false; private had = 0; private asks = false; private silent = false;
  constructor(readonly name: string, private readonly o: Told) {}
  get says(): string { return this.silent ? 'The site does not answer. Check your connection, then load again.' : `The next part of ${this.name} did not load. The city is open meanwhile.`; }
  tick(ms: number): void {
    if (this.over || !this.o.waits()) { this.over = true; this.looks = 'none'; return; }
    if (!this.o.free()) { this.looks = 'none'; return; } this.looks = this.had < READS ? 'whole' : 'button'; this.had += ms;
  }
  /** once, and only where he sees it. True: the page opens again */
  async press(): Promise<boolean> {
    if (this.over || this.asks || this.looks === 'none') return false; this.asks = true; const there = await this.o.answers().catch(() => false); this.asks = false; if (this.over) return false;
    if (!there) { this.silent = true; this.had = 0; return false; } this.over = true; this.looks = 'none'; this.o.opens(); return true;
  }
}

/** on this page. Gives what takes it away. `key`: null: he has no keyboard */
export function loadsAgain(is: LoadAgain, key: string | null): () => void {
  const el = document.createElement('div'), p = Object.assign(document.createElement('p'), { textContent: is.says }), b = document.createElement('button'), every = 200; el.id = 'again'; el.setAttribute('role', 'status'); el.hidden = true; b.type = 'button'; b.tabIndex = -1; b.append('Load again'); if (key) b.append(Object.assign(document.createElement('kbd'), { textContent: keyName(key) })); el.append(p, b); document.body.append(el);
  const ends = (): void => { clearInterval(clock); removeEventListener('keydown', typed); el.remove(); }, press = (): void => { void is.press().then((opens) => { if (opens) ends(); }); }, typed = (e: KeyboardEvent): void => { if (e.code === key && !e.repeat && /* (not behind the map or the bag) */ el.getClientRects().length) press(); };
  const clock = setInterval(() => { is.tick(every); if (is.over) { ends(); return; } el.hidden = is.looks === 'none'; if (p.textContent !== is.says) p.textContent = is.says; el.classList.toggle('small', is.looks === 'button'); }, every);
  /* (no blow, and no look round) */ for (const e of ['pointerdown', 'mousedown', 'touchstart']) b.addEventListener(e, (x) => { x.stopPropagation(); }); b.addEventListener('click', press); addEventListener('keydown', typed); return ends;
}
