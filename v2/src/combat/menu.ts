// The arena's menu, for a thumb: Restart and Foes always in the top right corner, out of the way of both thumbs;
// Foes opens a sheet to pick a level and whom to fight. The fight stands still while the sheet is up.
import { WAVE_SETS } from './waves';

const CSS = `
#pick { position: fixed; inset: 0; z-index: 5; pointer-events: none; font: 600 16px/1.2 system-ui, sans-serif; color: #f4efe4; }
#pick button { min-height: 46px; min-width: 46px; padding: 0 14px; font: inherit; color: inherit; background: #0b0d10c8; border: 1px solid #f4efe466; border-radius: 6px; pointer-events: auto; touch-action: manipulation; }
#pick button.on { background: #f4efe4; color: #16191d; }
#pick .corner { position: absolute; top: calc(var(--safe-top) + 10px); right: calc(var(--safe-right) + 10px); display: flex; gap: 8px; }
#pick .sheet { position: absolute; inset: 0; display: none; box-sizing: border-box; padding: calc(var(--safe-top) + 12px) calc(var(--safe-right) + 16px) calc(var(--safe-bottom) + 16px) calc(var(--safe-left) + 16px); background: #0b0d10e0; pointer-events: auto; touch-action: pan-y; overflow-y: auto; }
#pick .sheet.open { display: flex; flex-direction: column; justify-content: flex-end; gap: 8px; }
#pick .row { display: grid; gap: 8px; } #pick .levels { grid-template-columns: repeat(6, 1fr); } #pick .levels button { padding: 0; }
#pick .foes { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); }
#pick .name { margin-top: 8px; font-weight: 500; }
@media (orientation: landscape) { #pick .sheet { width: 560px; max-width: 100%; left: auto; } }`;

export interface Pick { level: number; set: string }
export interface MenuDo { restart(): void; pick(p: Pick): void; yards(level: number): void }

export class ArenaMenu {
  private sheet: HTMLElement;
  private levels: HTMLElement;
  private foes: HTMLElement;
  open = false;

  constructor(private now: Pick, private on: MenuDo) {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.append(style);
    const root = document.createElement('div');
    root.id = 'pick';
    root.innerHTML = '<div class="corner"></div><div class="sheet"><div class="name">Your level and theirs</div><div class="row levels"></div><div class="name">Whom to fight</div><div class="row foes"></div></div>';
    document.body.append(root);
    const $ = (s: string) => root.querySelector<HTMLElement>(s)!;
    this.sheet = $('.sheet'); this.levels = $('.levels'); this.foes = $('.foes');
    $('.corner').append(this.button('Restart', () => on.restart()), this.button('Foes', () => this.show(true)));
    for (let l = 1; l <= 6; l++) this.levels.append(this.button(`${l}`, () => { this.now.level = l; this.mark(); }));
    for (const s of WAVE_SETS) this.foes.append(this.button(s.name, () => { this.now.set = s.id; this.mark(); }));
    const go = document.createElement('div');
    go.className = 'row foes';
    go.append(this.button('Fight', () => { this.show(false); on.pick({ ...this.now }); }), this.button('Walk the yards', () => on.yards(this.now.level)), this.button('Back', () => this.show(false)));
    this.sheet.append(go);
    this.mark();
  }
  private button(text: string, act: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.textContent = text;
    // (a button left focused would take the next Space, which is a jump)
    b.addEventListener('click', () => { b.blur(); act(); });
    return b;
  }
  private mark(): void {
    [...this.levels.children].forEach((b, i) => b.classList.toggle('on', i + 1 === this.now.level));
    [...this.foes.children].forEach((b, i) => b.classList.toggle('on', WAVE_SETS[i].id === this.now.set));
  }
  show(open: boolean): void { this.open = open; this.sheet.classList.toggle('open', open); }
}
