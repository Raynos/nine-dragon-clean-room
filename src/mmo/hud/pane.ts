// A window over the game, which stands still under it: a list on the left, what is chosen on the right, tabs on top if there are several lists.
// Up and down choose, left and right turn the tabs, Enter does the first thing, X the second, Escape or its own key shuts it; a mouse or a finger
// does all of it too. The shop and the quest log are two of these.
import { h } from './dom';

export interface Row { id: string; /** what stands in the list */ el: readonly (Node | string)[]; cls?: string; /** a word over it: a new group begins here */ head?: string }
export interface Act { word: string; /** why it can't be done now: then it is pale and says so */ not?: string | null; does(): void }
export type Hold = ((on: boolean) => void) | null;

export abstract class Pane {
  readonly root: HTMLElement; on = false; protected at: string | null = null; protected tab = 0;
  protected readonly head = h('strong'); protected readonly under = h('span'); private readonly tabs = h('nav'); private readonly list = h('div', 'mmo-list'); private readonly card = h('div', 'mmo-card'); protected readonly foot = h('footer');
  private rowsNow: readonly Row[] = []; private actsNow: readonly Act[] = []; private static open: Pane | null = null; private readonly ends = new AbortController();

  /** `still`: holds the game and frees the mouse. Null: then it never opens. `closes`: its own keys */
  constructor(label: string, private readonly still: Hold, private readonly closes: () => readonly string[]) {
    const shut = h('button', 'mmo-x', 'Close'); shut.type = 'button'; shut.addEventListener('click', () => this.turn(false));
    this.root = h('section', 'mmo-pane', h('header', '', h('div', '', this.head, this.under), this.tabs, shut), this.list, this.card, this.foot); this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', label);
    const o = { capture: true, signal: this.ends.signal }; addEventListener('keydown', (e) => this.key(e), o); addEventListener('keyup', (e) => { if (this.on) e.stopPropagation(); }, o);
  }
  /** the lists there are, by name */ protected abstract names(): readonly string[];
  protected abstract rows(): readonly Row[];
  /** all of what is chosen, and what can be done with it */ protected abstract about(id: string): { el: readonly (Node | string)[]; acts: readonly Act[] };
  /** what stands there if the list has nothing in it */ protected abstract empty(): string;
  protected opens(): void { /* before it is filled */ } protected shuts(): void { /* after the game goes on */ }

  turn(on = !this.on): void {
    if (on === this.on || (on && (!this.still || Pane.open))) return; this.on = on; Pane.open = on ? this : null; this.root.classList.toggle('on', on); this.still?.(on);
    if (on) { this.tab = 0; this.at = null; this.opens(); this.fill(); } else this.shuts();
  }
  /** for good: shut if it is open, and it hears no key any more */ stop(): void { this.turn(false); this.ends.abort(); }
  private key(e: KeyboardEvent): void {
    if (!this.on) return; e.stopPropagation(); if (e.metaKey || e.ctrlKey) return; e.preventDefault(); if (e.repeat && !e.code.startsWith('Arrow')) return;
    if (e.code === 'Escape' || this.closes().includes(e.code)) { this.turn(false); return; }
    const step = ({ ArrowDown: 1, ArrowUp: -1, KeyS: 1, KeyW: -1 } as Record<string, number>)[e.code], side = ({ ArrowRight: 1, ArrowLeft: -1, KeyD: 1, KeyA: -1, Tab: 1 } as Record<string, number>)[e.code];
    if (step) { const i = this.rowsNow.findIndex((r) => r.id === this.at), to = this.rowsNow[Math.max(0, Math.min(this.rowsNow.length - 1, i + step))]; if (to) this.choose(to.id); }
    else if (side) this.turnTo((this.tab + side + this.names().length) % this.names().length);
    else if (e.code === 'Enter' || e.code === 'Space') this.act(0); else if (e.code === 'KeyX') this.act(1);
  }
  private turnTo(tab: number): void { if (tab === this.tab) return; this.tab = tab; this.at = null; this.fill(); }
  private choose(id: string): void { this.at = id; this.fill(); }
  private act(i: number): void { const a = this.actsNow[i]; if (a && !a.not) { a.does(); if (this.on) this.fill(); } }

  fill(): void {
    const names = this.names(); this.tabs.hidden = names.length < 2; this.tabs.replaceChildren(...names.map((n, i) => { const b = h('button', i === this.tab ? 'on' : '', n); b.type = 'button'; b.addEventListener('click', () => this.turnTo(i)); return b; }));
    const was = this.rowsNow.findIndex((r) => r.id === this.at), rows = (this.rowsNow = this.rows()); if (!rows.some((r) => r.id === this.at)) this.at = rows[Math.max(0, Math.min(rows.length - 1, was))]?.id ?? null;
    const top = this.list.scrollTop; this.list.replaceChildren(...rows.flatMap((r) => { const b = h('button', `mmo-row ${r.cls ?? ''}${r.id === this.at ? ' on' : ''}`, ...r.el); b.type = 'button'; b.addEventListener('click', () => this.choose(r.id)); return r.head ? [h('h4', '', r.head), b] : [b]; })); this.list.scrollTop = top; this.list.querySelector('.mmo-row.on')?.scrollIntoView({ block: 'nearest' });
    if (this.at === null) { this.actsNow = []; this.card.replaceChildren(h('p', 'dim', this.empty())); return; } const { el, acts } = this.about(this.at); this.actsNow = acts;
    this.card.replaceChildren(...el, ...(acts.length ? [h('div', 'acts', ...acts.map((a, i) => { const b = h('button', i ? '' : 'main', h('span', '', a.not ?? a.word), ...(a.not ? [] : [h('kbd', '', i ? 'X' : 'Enter')])); b.type = 'button'; b.disabled = !!a.not; b.addEventListener('click', () => this.act(i)); return b; }))] : []));
  }
}
