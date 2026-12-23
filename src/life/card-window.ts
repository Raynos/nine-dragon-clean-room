// What he can do at a table where they play three cards each: the stake, the deal, meeting a raise or folding, and getting up. It looks like the window of the
// other tables (dice-table.css) and pays nothing itself.
import './dice-table.css';
import { called } from './card-look';
import { strength, type CardTable } from './cards';
import { coins, why } from './dice-table';
import { LEAST, type House } from './house';

const STAKES = [1, 2, 5, 10, 20, 50, 100, 200];
/** where a round is: he sets his stake, the cards fly, the other has raised or stays, the cards are turned */
export type Now = 'stake' | 'deals' | 'raised' | 'stays' | 'turns';
interface Does { deals(stake: number): void; ends(how: 'fold' | 'stay'): void; leaves(): void; turns(): void }

export class CardWindow {
  private readonly root = Object.assign(document.createElement('div'), { className: 'dice cards', hidden: true }); private readonly says = Object.assign(document.createElement('p'), { className: 'says' }); private readonly line = document.createElement('p'); private readonly stakes = document.createElement('b');
  private readonly less: HTMLButtonElement; private readonly more: HTMLButtonElement; private readonly first: HTMLButtonElement; private readonly fold: HTMLButtonElement; private readonly up: HTMLButtonElement; private stake = 10; private at = 0; private now: Now = 'stake';
  constructor(private readonly table: CardTable, private readonly house: House, private readonly coins: () => number, private readonly did: Does) {
    const button = (key: string, on: () => void): HTMLButtonElement => { const b = document.createElement('button'); b.type = 'button'; b.dataset.key = key; b.onclick = on; return b; }, row = (c: string, ...all: HTMLElement[]): HTMLElement => { const d = Object.assign(document.createElement('div'), { className: c }); d.append(...all); return d; };
    this.less = button('←', () => this.steps(-1)); this.more = button('→', () => this.steps(1));
    this.first = button('1', () => { if (this.now === 'stake') did.deals(this.stake); else if (this.now === 'raised' || this.now === 'stays') did.ends('stay'); });
    this.fold = button('2', () => { if (this.now === 'raised') did.ends('fold'); }); this.up = button('E', () => { if (this.now === 'stake') did.leaves(); });
    this.says.setAttribute('role', 'status'); this.root.append(this.says, row('stake', this.less, this.stakes, this.more), row('picks', this.first, this.fold), row('foot', this.line, this.up)); document.body.append(this.root);
  }
  private get can(): number { return this.house.no(2, 2) ? 0 : this.house.most(2, 2); }
  private steps(by: number): void {
    const all = STAKES.filter((s) => s <= this.can), i = Math.max(0, all.filter((s) => s <= this.stake).length - 1); if (!all.length || this.now !== 'stake') return;
    this.stake = all[Math.max(0, Math.min(all.length - 1, i + by))]!; this.did.turns(); this.shows();
  }
  tell(text: string, how = ''): void { this.says.textContent = text; this.says.className = `says ${how}`; }
  goes(now: Now): void { this.now = now; this.at = 0; this.shows(); }
  opens(now: Now): void { const no = this.house.no(2, 2); if (now === 'stake') this.tell(no ? why(no, 2) : 'Three cards each. The better hand wins.'); this.root.hidden = false; document.body.classList.add('at-dice'); this.goes(now); }
  shuts(): void { this.root.hidden = true; document.body.classList.remove('at-dice'); }
  stop(): void { this.shuts(); this.root.remove(); }
  private label(b: HTMLButtonElement, name: string, small = ''): void {
    const all: (Node | string)[] = [Object.assign(document.createElement('kbd'), { textContent: b.dataset.key! }), name]; if (small) all.push(Object.assign(document.createElement('small'), { textContent: small }));
    b.replaceChildren(...all); b.setAttribute('aria-label', small ? `${name}, ${small}` : name);
  }
  shows(): void {
    const { now, table } = this, no = this.house.no(2, 2), free = now === 'stake', most = this.can, d = table.dealt; if (free && most >= LEAST) this.stake = Math.min(this.stake, STAKES.filter((s) => s <= most).at(-1) ?? LEAST);
    const stake = free ? this.stake : table.stake || this.stake, off = !free || most < LEAST; this.stakes.textContent = `Stake ${stake}`;
    this.label(this.less, 'Less'); this.label(this.more, 'More'); this.label(this.up, 'Get up'); this.less.disabled = off || this.stake <= STAKES[0]!; this.more.disabled = off || !STAKES.some((s) => s > this.stake && s <= most);
    if (free) this.label(this.first, 'Deal', `if he raises, it can cost ${2 * this.stake}`); else if (now === 'raised') this.label(this.first, 'Meet it', `${stake} more`); else this.label(this.first, 'Turn the cards');
    this.label(this.fold, 'Fold', `lose ${stake}`); this.first.disabled = free ? off : now !== 'raised' && now !== 'stays'; this.fold.hidden = now !== 'raised'; this.up.disabled = !free;
    this.line.textContent = d && (now === 'raised' || now === 'stays') ? `You hold ${called(d.mine, strength(d.mine))}.` : `You have ${coins(this.coins())}.${no ? (free && this.says.textContent !== why(no, 2) ? ` ${why(no, 2)}` : '') : ` Tonight you can lose ${this.house.left} more at most.`}`;
  }
  /** a key, by its place on the board. True: it was for the table */
  key(code: string): boolean {
    const b = ({ Digit1: this.first, Enter: this.first, Digit2: this.fold, ArrowLeft: this.less, KeyA: this.less, ArrowRight: this.more, KeyD: this.more, KeyE: this.up } as Record<string, HTMLButtonElement | undefined>)[code]; if (!b) return false; if (!b.hidden) b.click(); return true;
  }
  pad(by: number): void {
    const buttons = [this.first, this.fold, this.less, this.more, this.up], all = buttons.filter((b) => !b.hidden && !b.disabled); if (!all.length) return; if (!by) { all[this.at % all.length]!.click(); return; }
    this.at = (this.at + by + all.length) % all.length; for (const b of buttons) b.classList.toggle('on', b === all[this.at]);
  }
}
