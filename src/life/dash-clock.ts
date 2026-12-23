// The clock of a race with medals, at the top of the picture: his time, the gate, how far he is ahead of his best, and what the medals ask.
import './dash.css';
import { MEDALS, type Dash } from './dash';

/** what the clock shows of a game: a race, or lamps lit against the clock */
export type Timed = Pick<Dash, 't' | 'going' | 'next' | 'behind'> & { readonly data: { readonly medals: Dash['data']['medals']; readonly gates: { readonly length: number } } };

export const secs = (t: number): string => t.toFixed(1);
export class DashClock {
  private readonly root = Object.assign(document.createElement('div'), { className: 'dash', hidden: true }); private readonly time = document.createElement('b'); private readonly line = document.createElement('p'); private readonly split = document.createElement('p'); private readonly list = document.createElement('ul');
  constructor() { this.root.setAttribute('role', 'timer'); this.root.append(this.time, this.line, this.split, this.list); document.body.append(this.root); }
  begins(d: Timed): void { this.list.replaceChildren(...[...MEDALS].reverse().map((m) => Object.assign(document.createElement('li'), { className: m, textContent: secs(d.data.medals[m]) }))); this.root.hidden = false; document.body.classList.add('racing'); }
  /** `missed`: said for a moment. `says`: what stands there before he has moved off. `has`: what he still carries, 'Fish 6 of 8' */
  draw(d: Timed, missed: string | null, says: string, has = '', /** what he goes for */ word = 'Hoop'): void {
    const set = (e: HTMLElement, t: string): void => { if (e.textContent !== t) e.textContent = t; }, b = d.behind;
    set(this.time, secs(d.t)); set(this.line, d.going ? `${word} ${Math.min(d.next + 1, d.data.gates.length)} of ${d.data.gates.length}${has && `. ${has}`}` : says);
    set(this.split, b === null || Math.abs(b) < 0.05 ? '' : `${b < 0 ? '−' : '+'}${secs(Math.abs(b))} s against your best`); this.split.className = b !== null && b < 0 ? 'ahead' : 'behind';
    if (missed) { set(this.split, missed); this.split.className = 'behind'; }
    for (const li of this.list.children) li.classList.toggle('gone', d.t > d.data.medals[li.classList[0] as 'gold']);
  }
  hide(): void { this.root.hidden = true; document.body.classList.remove('racing'); }
  stop(): void { this.hide(); this.root.remove(); }
}
