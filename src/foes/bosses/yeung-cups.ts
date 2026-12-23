// The two cups of Yeung's fight, at the edge of the picture: the hero's own, large, whose tea leans against the way he goes and climbs to the lip with all he does, and beside
// it Yeung's, small, which every cut of his that is turned aside rocks. Nothing of it can be pressed.
import type { CupState } from './yeung';

const CSS = `.cups { position: fixed; z-index: 10; left: calc(env(safe-area-inset-left, 0px) + 26px); bottom: calc(env(safe-area-inset-bottom, 0px) + 210px); display: flex; align-items: flex-end; gap: 12px; pointer-events: none; user-select: none; -webkit-user-select: none; transition: opacity .3s; font: 650 13px/1.2 system-ui, sans-serif; color: #f4ead2; text-shadow: 0 1px 3px #000, 0 0 2px #000; }
.cups figure { margin: 0; display: grid; justify-items: center; gap: 3px; } .cups svg { display: block; overflow: visible; filter: drop-shadow(0 3px 7px #000a); } .cups .mine svg { width: 112px; } .cups .his svg { width: 62px; } .cups .his { opacity: .92; }
.cups .rim { transition: stroke .12s; } .cups .near .rim { stroke: #ffb13d; } .cups .spilt .rim { stroke: #ff5a45; } .cups .drops { opacity: 0; } .cups .spilt .drops { animation: cups-fall .7s ease-out; } .cups .down { opacity: .35; }
@keyframes cups-fall { 0% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(46px); } }
@media (pointer: coarse), (max-width: 700px), (max-height: 500px) { .cups { left: calc(env(safe-area-inset-left, 0px) + 12px); bottom: calc(env(safe-area-inset-bottom, 0px) + 272px); gap: 8px; font-size: 12px; } .cups .mine svg { width: 78px; } .cups .his svg { width: 46px; } }
@media (max-height: 500px) { .cups { left: 50%; translate: -50% 0; bottom: calc(env(safe-area-inset-bottom, 0px) + 10px); } .cups .mine svg { width: 66px; } .cups .his svg { width: 40px; } }`;
/** seen from a little above: the rim is an ellipse, and the tea in it a smaller one that tips and climbs. `id`: two of them are in one page */
const cup = (id: string): string => `<svg viewBox="0 0 120 104" aria-hidden="true"><defs><clipPath id="cups-${id}"><ellipse cx="60" cy="30" rx="49" ry="19"/></clipPath><linearGradient id="cups-g-${id}" x1="0" x2="1"><stop offset="0" stop-color="#cfcabb"/><stop offset=".4" stop-color="#fbf8ee"/><stop offset="1" stop-color="#aaa595"/></linearGradient></defs>
<path d="M9 31 C12 66 30 88 42 92 L42 99 L78 99 L78 92 C90 88 108 66 111 31 Z" fill="url(#cups-g-${id})"/><path d="M14 50 C32 62 88 62 106 50" fill="none" stroke="#2f4f86" stroke-width="3"/>
<ellipse cx="60" cy="30" rx="50" ry="20" fill="#8d8878"/><g clip-path="url(#cups-${id})"><g class="tea"><ellipse cx="60" cy="40" rx="62" ry="23" fill="#8a4a14"/><ellipse cx="60" cy="40" rx="50" ry="17" fill="#b56a22"/><ellipse cx="44" cy="35" rx="16" ry="4" fill="#ffe2a8" opacity=".55"/></g></g>
<ellipse class="rim" cx="60" cy="30" rx="50" ry="20" fill="none" stroke="#f8f4e6" stroke-width="4"/><g class="drops" fill="#b56a22"><circle cx="16" cy="44" r="5"/><circle cx="104" cy="50" r="6"/><circle cx="92" cy="62" r="3.5"/><circle cx="28" cy="60" r="4"/></g></svg>`;
const SAYS: Readonly<Record<CupState, string>> = { full: 'Keep it full', dry: 'Spilt', down: 'On the table' };
export interface CupNow { state: CupState; /** 0 to 1, over the lip */ rock: number; /** which way he goes, as he sees it: -1 to his left, 1 to his right (m/s over his run) */ goes: number }
export class Cups {
  private readonly el = typeof document === 'undefined' ? null : document.createElement('div'); private tea: SVGGElement | null = null; private his: SVGGElement | null = null; private mine: HTMLElement | null = null; private word: HTMLElement | null = null; private t = 0; private lean = 0; private was: CupState = 'full';
  constructor() {
    if (!this.el) return; this.el.className = 'cups'; this.el.innerHTML = `<style>${CSS}</style><figure class="mine">${cup('mine')}<figcaption>${SAYS.full}</figcaption></figure><figure class="his">${cup('his')}<figcaption>His</figcaption></figure>`; document.body.append(this.el);
    this.mine = this.el.querySelector('.mine'); this.word = this.el.querySelector('.mine figcaption'); this.tea = this.el.querySelector('.mine .tea'); this.his = this.el.querySelector('.his .tea');
  }
  draw(dt: number, now: CupNow, /** Yeung's: 0 to 1, and which way it leans */ his: number, leans: number, /** his cup stands on the table */ gone: boolean): void {
    if (!this.el || !this.tea || !this.his || !this.mine || !this.word) return; this.t += dt; this.lean += (-now.goes - this.lean) * Math.min(1, dt * 7); const slop = Math.sin(this.t * 9) * now.rock, k = now.rock;
    this.tea.setAttribute('transform', now.state === 'dry' ? 'translate(0 34)' : `translate(0 ${(6 - k * 13).toFixed(1)}) rotate(${(this.lean * 7 + slop * 8).toFixed(1)} 60 34)`); this.his.setAttribute('transform', `translate(0 ${(6 - his * 13).toFixed(1)}) rotate(${(leans * 14 + Math.sin(this.t * 10) * his * 7).toFixed(1)} 60 34)`);
    this.mine.classList.toggle('near', now.state === 'full' && k > 0.6); this.his.closest('figure')!.classList.toggle('near', his > 0.6); this.his.closest('figure')!.classList.toggle('down', gone);
    if (now.state !== this.was) { this.was = now.state; this.word.textContent = SAYS[now.state]; this.mine.classList.toggle('spilt', now.state === 'dry'); this.mine.classList.toggle('down', now.state === 'down'); }
  }
  /** only while it is about something */
  shows(yes: boolean): void { if (this.el) this.el.style.opacity = yes ? '1' : '0'; }
  end(): void { this.el?.remove(); }
}
