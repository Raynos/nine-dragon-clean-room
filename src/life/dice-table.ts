// What he can do at a table where they play for coins, as a window of its own at the foot of the picture: the stake, what to bet on, and getting up. By mouse,
// finger, keys and pad. It asks the house (house.ts) and pays nothing itself.
import './dice-table.css';
import { GAMES, LEAST, type Game, type House, type No } from './house';

const STAKES = [1, 2, 5, 10, 20, 50, 100, 200, 500];
const BEADS = [1, 2, 3, 4, ...STAKES.slice(2)];
/** A stake the house can cover on at least one button. All four bead guesses pay alike.
 * For dice a cheap guess may still be open after the dealer stops covering three alike. */
export function stakesAt(house: House, game: Game, wanted?: number): { no: No | null; all: number[]; most: number; stake: number } {
  const best = Math.min(...game.picks.map((pick) => game.best(pick))), no = house.no(1, best);
  if (no) return { no, all: [], most: 0, stake: 0 };
  const beads = game.id === 'beads', most = Math.min(house.most(best), STAKES.at(-1)!);
  const all = (beads ? BEADS : STAKES).filter((s) => s <= most);
  if (beads && all.at(-1) !== most) all.push(most);
  const upTo = wanted ?? (beads ? 4 : 10);
  return { no, all, most, stake: all.filter((s) => s <= upTo).at(-1) ?? LEAST };
}
type Thrown = readonly [number, number, number] | { readonly heap: number; readonly left: number };
/** a game at a table, in words. `goes`: said while the cup is on; `shows`: what lay under it */
export interface Spec { id: 'dice' | 'beads'; picks: readonly (readonly [id: string, name: string, pays: string])[]; asks: string; goes: string; shows(t: Thrown): string }
export const SPECS: Readonly<Record<Spec['id'], Spec>> = {
  dice: {
    id: 'dice', picks: [['small', 'Small', '4 to 10, pays 1 to 1'], ['big', 'Big', '11 to 17, pays 1 to 1'], ['three-alike', 'Three alike', 'pays 30 to 1']], asks: 'What will the three dice show?', goes: 'The cup goes over the dice.',
    shows(t) { const d = t as readonly [number, number, number], sum = d[0] + d[1] + d[2]; return `${d.join(', ')}: ${d[0] === d[1] && d[1] === d[2] ? 'three alike' : `${sum}, ${sum <= 10 ? 'small' : 'big'}`}`; },
  },
  beads: {
    id: 'beads', picks: [1, 2, 3, 4].map((n) => [String(n), `${['', 'One', 'Two', 'Three', 'Four'][n]} left`, 'pays 2.85 to 1']), asks: 'The beads are drawn off by fours. How many are left?', goes: 'He takes a handful of beads.',
    shows(t) { const { heap, left } = t as { heap: number; left: number }; return `${heap} beads, ${left} left`; },
  },
};
const WHY: Readonly<Record<Exclude<No, 'short'>, string>> = { 'lost enough': 'The dealer shakes his head. Enough for tonight.', 'won enough': 'You have won all this table pays in one night.', 'too much': 'That is too much for this table.', 'a hand is open': 'Another game of yours is still open.' };
export const coins = (n: number): string => `${n} ${n === 1 ? 'coin' : 'coins'}`;
/** `times`: how many times the least stake a round here can cost */
export const why = (no: No, times = 1): string => (no === 'short' ? `You need ${coins(LEAST * times)} to play here.` : WHY[no]);
export interface Round { pick: string; stake: number; thrown: Thrown; net: number }

export class DiceTable {
  private readonly root = Object.assign(document.createElement('div'), { className: 'dice', hidden: true }); private readonly says = Object.assign(document.createElement('p'), { className: 'says' }); private readonly line = document.createElement('p');
  private readonly stakes = document.createElement('b'); private readonly less = document.createElement('button'); private readonly more = document.createElement('button'); private readonly picks: HTMLButtonElement[]; private readonly up = document.createElement('button'); private readonly look = document.createElement('button');
  private stake = 10; private busy = false; private at = 2;
  private readonly game: Game;
  constructor(private readonly spec: Spec, private readonly house: House, private readonly coins: () => number, private readonly did: { bet(r: Round): void; leaves(): void; turns(): void; /** he owns something that lets him look at a die before he bets */ marked?(): boolean; /** he has looked */ looked?(): void }) {
    this.game = GAMES.get(spec.id)!; const button = (b: HTMLButtonElement, html: string, name: string, on: () => void): HTMLButtonElement => { b.type = 'button'; b.innerHTML = html; b.setAttribute('aria-label', name); b.onclick = on; return b; }, row = (c: string, ...all: HTMLElement[]): HTMLElement => { const d = Object.assign(document.createElement('div'), { className: c }); d.append(...all); return d; };
    button(this.less, '<kbd>←</kbd>Less', 'Stake less', () => this.steps(-1)); button(this.more, '<kbd>→</kbd>More', 'Stake more', () => this.steps(1)); button(this.up, '<kbd>E</kbd>Get up', 'Get up', () => did.leaves()); button(this.look, '<kbd>R</kbd>Look at one die', 'Look at one die', () => this.peeks());
    this.picks = spec.picks.map(([id, name, pays], i) => button(document.createElement('button'), `<kbd>${i + 1}</kbd>${name}<small>${pays}</small>`, `${name}, ${pays}`, () => this.bets(id))); this.says.setAttribute('role', 'status');
    this.root.append(this.says, row('stake', this.less, this.stakes, this.more), row('picks', ...this.picks), row('foot', this.line, this.look, this.up)); document.body.append(this.root);
  }
  private steps(by: number): void {
    if (this.busy) return;
    const { all, stake } = stakesAt(this.house, this.game, this.stake), next = all[all.indexOf(stake) + by];
    if (next === undefined) return;
    this.stake = next; this.did.turns(); this.shows();
  }
  private get sees(): boolean { return this.spec.id === 'dice' && !!this.did.marked?.() && this.house.looks; }
  private peeks(): void { if (this.busy || !this.sees) return; const t = this.house.look(this.game) as readonly number[] | null; if (t) this.tell(`One of the three will show ${t[0]}.`); this.did.looked?.(); this.shows(); }
  private bets(pick: string): void {
    if (this.busy) return; const r = this.house.bet(this.game, pick, this.stake); if (typeof r === 'string') { this.tell(why(r)); this.shows(); return; }
    this.busy = true; this.tell(this.spec.goes); this.did.bet({ pick, stake: this.stake, thrown: r.thrown as Round['thrown'], net: r.net }); this.shows();
  }
  /** the cup is off */
  settled(r: Round): void {
    this.busy = false; this.tell(`${this.spec.shows(r.thrown)}. ${r.net > 0 ? `You win ${r.net}.` : `You lose ${-r.net}.`}`, r.net > 0 ? 'won' : 'lost'); this.shows();
  }
  tell(text: string, how = ''): void { this.says.textContent = text; this.says.className = `says ${how}`; }
  private reason(no: No): string { return no === 'won enough' && this.spec.id === 'beads' ? 'The dealer cannot cover another bead bet tonight.' : why(no); }
  opens(): void {
    this.busy = false;
    const { no, stake } = stakesAt(this.house, this.game, this.spec.id === 'beads' ? undefined : this.stake);
    if (!no) this.stake = stake;
    this.tell(no ? this.reason(no) : this.spec.asks); this.root.hidden = false; document.body.classList.add('at-dice'); this.shows();
  }
  shuts(): void { this.root.hidden = true; document.body.classList.remove('at-dice'); }
  stop(): void { this.shuts(); this.root.remove(); }
  shows(): void {
    // (while the cup is shaken the purse must not say how it ends)
    const { most, no, stake, all } = stakesAt(this.house, this.game, this.stake);
    if (!this.busy) {
      if (!no) this.stake = stake;
      const says = no && this.reason(no), limit = this.spec.id === 'beads' ? `Max stake ${most}. ` : '';
      this.line.textContent = `You have ${coins(this.coins())}. ${says ? (this.says.textContent === says ? '' : says) : `${limit}You can lose ${this.house.left} more tonight.`}`;
      this.stakes.textContent = no ? 'No bet' : `Stake ${this.stake}`;
    }
    const off = this.busy || !!no; this.less.disabled = off || this.stake <= LEAST; this.more.disabled = off || this.stake === all.at(-1);
    this.picks.forEach((b, i) => {
      const [id, name, pays] = this.spec.picks[i]!, top = this.house.most(this.game.best(id)), over = !off && this.stake > top, says = !over ? pays : top >= LEAST ? `stake ${top} at most` : 'more than he can pay tonight'; b.disabled = off || over;
      // (a grey button says why)
      if (!this.busy) { b.querySelector('small')!.textContent = says; b.setAttribute('aria-label', `${name}, ${says}`); }
    }); this.up.disabled = this.busy; this.look.hidden = !this.sees; this.look.disabled = this.busy;
  }
  /** a key, by its place on the board. True: it was for the table */
  key(code: string): boolean {
    const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code); if (i >= 0 && this.picks[i]) { this.picks[i]!.click(); return true; }
    if (code === 'ArrowLeft' || code === 'KeyA') { this.less.click(); return true; } if (code === 'ArrowRight' || code === 'KeyD') { this.more.click(); return true; } if (code === 'KeyE') { this.up.click(); return true; } if (code === 'KeyR' && !this.look.hidden) { this.look.click(); return true; } return false;
  }
  /** a pad: to the next button (so many), or press it */
  pad(by: number): void { const all = [this.less, this.more, ...this.picks, ...(this.look.hidden ? [] : [this.look]), this.up]; if (!by) { all[this.at]!.click(); return; } this.at = (this.at + by + all.length) % all.length; all.forEach((b, i) => b.classList.toggle('on', i === this.at)); }
}
