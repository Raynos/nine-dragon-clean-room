// The board over an arena's fight, where a race has its clock: which wave it is, who is left or who comes next, and what is in the purse.
import './dash.css';
import { OWN } from '../foes/kinds';
import { WAVES, type Bout } from './arena';

/** '2 dockers and a hookman', for whoever wants to know what he lets himself in for */
export function whoComes(ids: readonly string[]): string {
  const all = [...new Set(ids)].map((id) => { const n = ids.filter((x) => x === id).length, name = OWN[id]!.name.toLowerCase(); return n > 1 ? `${n} ${name}s` : `1 ${name}`; });
  return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0] ?? '';
}
/** 'Wave 2 of 5'; after the last that is asked for, only 'Wave 6' */
export const waveOf = (q: Bout): string => (q.wave < WAVES ? `Wave ${q.wave + 1} of ${WAVES}` : `Wave ${q.wave + 1}`);
export class BoutBoard {
  private readonly root = Object.assign(document.createElement('div'), { className: 'dash', hidden: true }); private readonly wave = document.createElement('b'); private readonly line = document.createElement('p'); private readonly purse = document.createElement('p');
  constructor() { this.root.setAttribute('role', 'status'); this.root.append(this.wave, this.line, this.purse); document.body.append(this.root); }
  begins(): void { this.root.hidden = false; document.body.classList.add('racing'); }
  draw(q: Bout): void {
    const set = (e: HTMLElement, t: string): void => { if (e.textContent !== t) e.textContent = t; }; this.root.hidden = q.state !== 'breath'; if (this.root.hidden) return;
    set(this.wave, waveOf(q)); set(this.line, `${Math.ceil(q.breath)} s. Then come ${whoComes(q.next)}`); set(this.purse, `${q.purse.coins} coins in the purse`);
  }
  hide(): void { this.root.hidden = true; document.body.classList.remove('racing'); }
  stop(): void { this.hide(); this.root.remove(); }
}
