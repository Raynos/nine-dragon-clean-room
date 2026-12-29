// His bag, on the bag key: what he wears round his picture on the left, what he found on the right, and for the one that is chosen what it is, what
// it does and whether it is better than what he wears there. Put on, or taken apart for scrap. The game stands still under it (`still`).
// Keys: arrows choose, Enter puts on, X takes apart, Escape or the bag key closes. A mouse or a finger does all of it too.
import { kindOf } from './shop';
import { GRADES } from '../../game/items';
import { portrait } from '../../talk/book';
import { deed, picture, type DeedId } from '../../ui/icons';
import type { Mmo, Thing } from '../state';
import { blows } from './blows';
import { M } from '../../metrics';
import { h } from './dom';

const SLOTS: readonly (readonly [Thing['slot'], string, DeedId])[] = [['blade', 'Blade', 'blade'], ['bow', 'Bow', 'bow'], ['coat', 'Coat', 'parry'], ['boots', 'Boots', 'dodge'], ['module', 'Hat', 'chase']];
/** in a row of the bag */
const ROW = 6;

export class Bag {
  readonly root = h('section', 'mmo-bag'); on = false;
  private at: number | null = null; private readonly worn = h('div', 'mmo-doll'); private readonly grid = h('div', 'mmo-grid'); private readonly card = h('div', 'mmo-card'); private readonly count = h('span'); private readonly purse = h('footer'); private readonly ends = new AbortController();
  constructor(private readonly mmo: Mmo, private readonly o: { who: string; name: string; health: () => number; still: ((on: boolean) => void) | null; closes: () => readonly string[] }) {
    const shut = h('button', 'mmo-x', 'Close'); shut.type = 'button'; shut.addEventListener('click', () => this.turn(false));
    this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', 'Bag'); this.root.append(h('header', '', h('strong', '', o.name), this.count, shut), this.worn, h('div', 'mmo-found', this.grid, this.card), this.purse);
    const how = { capture: true, signal: this.ends.signal }; addEventListener('keydown', (e) => this.key(e), how); addEventListener('keyup', (e) => { if (this.on) e.stopPropagation(); }, how);
  }
  /** for good: shut if it is open, and it hears no key any more */ stop(): void { this.turn(false); this.ends.abort(); }
  /** nothing happens as long as nobody holds the game still for it, or there is no bag */
  turn(on = !this.on): void {
    if (on === this.on || (on && (!this.o.still || !this.mmo.room))) return; this.on = on; this.root.classList.toggle('on', on); this.o.still?.(on); if (!on) return; this.at = this.mmo.bag[0]?.id ?? Object.values(this.mmo.worn)[0]?.id ?? null; this.fill();
  }
  private key(e: KeyboardEvent): void {
    if (!this.on) return; e.stopPropagation(); if (e.metaKey || e.ctrlKey) return; e.preventDefault(); if (e.repeat && !e.code.startsWith('Arrow')) return;
    if (e.code === 'Escape' || this.o.closes().includes(e.code)) { this.turn(false); return; }
    const { bag } = this.mmo, i = bag.findIndex((t) => t.id === this.at), step = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: ROW, ArrowUp: -ROW } as Record<string, number>)[e.code];
    if (step !== undefined && bag.length) { this.at = bag[Math.max(0, Math.min(bag.length - 1, i < 0 ? 0 : i + step))].id; this.fill(); } else if (i >= 0 && (e.code === 'Enter' || e.code === 'Space')) this.does('wear'); else if (i >= 0 && e.code === 'KeyX') this.does('salvage');
  }
  private does(what: 'wear' | 'salvage'): void {
    const { mmo, at } = this, i = mmo.bag.findIndex((t) => t.id === at); if (at === null || i < 0 || !mmo[what]?.(at)) return; mmo.fresh?.(); if (what === 'salvage') this.at = null;
    // (the board is written anew by whoever owns it, a moment later)
    setTimeout(() => { if (what === 'salvage') this.at = mmo.bag[Math.min(i, mmo.bag.length - 1)]?.id ?? null; this.fill(); }, 0);
  }
  private cell(t: Thing | undefined, empty: string, cls = ''): HTMLElement {
    const el = h('button', `mmo-cell ${cls} ${t ? `q${t.quality}` : 'none'}${t && t.id === this.at ? ' on' : ''}`); el.type = 'button'; el.disabled = !t; el.innerHTML = t ? picture(t.picture) : empty; if (!t) return el;
    el.append(h('small', '', String(t.level))); if (t.better) el.append(h('b', t.better > 0 ? 'up' : 'down')); el.setAttribute('aria-label', `${t.name}, level ${t.level}`); el.addEventListener('click', () => { this.at = t.id; this.fill(); }); el.addEventListener('dblclick', () => this.does('wear')); return el;
  }
  fill(): void {
    const { mmo } = this, face = portrait(this.o.who), art = h('div', 'mmo-doll-face'); if (face) art.style.backgroundImage = `url("${face}")`;
    const slots = SLOTS.filter(([slot]) => slot !== 'bow' || mmo.worn.bow || mmo.bag.some(t => t.slot === 'bow'));
    const worn = h('div', 'mmo-worn', ...slots.map(([id, word, d]) => h('div', '', this.cell(mmo.worn[id], deed(d), 'worn'), h('span', '', word))));
    worn.style.gridTemplateColumns = 'repeat(auto-fit, minmax(44px, 1fr))';
    this.worn.replaceChildren(art, worn, h('dl', '', ...([['Level', String(mmo.level)], ['Health', String(Math.round(this.o.health()))], /* (boots give 'breath a hit', and nothing said which bar that is) */ ['Breath', String(M.staminaMax)], ['To the next level', mmo.next ? `${(mmo.next - mmo.xp).toLocaleString('en')} XP` : 'None']] as const).flatMap(([k, v]) => [h('dt', k.toLowerCase().replaceAll(' ', '-'), k), h('dd', '', v)])));
    this.grid.replaceChildren(...Array.from({ length: Math.max(mmo.room, mmo.bag.length) }, (_, i) => this.cell(mmo.bag[i], ''))); this.count.textContent = `${mmo.bag.length} of ${mmo.room}`;
    const coin = h('i'), scrap = h('i'); coin.innerHTML = picture('coins'); scrap.innerHTML = picture('parts'); const say = h('button', 'mmo-blows', `Blows in the log: ${blows.on ? 'on' : 'off'}`); say.type = 'button'; say.addEventListener('click', () => { blows.on = !blows.on; this.fill(); }); this.purse.replaceChildren(h('span', '', coin, `${mmo.coins.toLocaleString('en')} coins`), h('span', '', scrap, `${mmo.parts} scrap`), say);
    const inBag = mmo.bag.find((t) => t.id === this.at), t = inBag ?? Object.values(mmo.worn).find((x) => x?.id === this.at); if (!t) { this.card.replaceChildren(h('p', 'dim', mmo.bag.length ? 'Choose something.' : 'Your bag is empty. Beaten enemies drop things: walk over them.')); return; }
    const act = (word: string, key: string, what: 'wear' | 'salvage'): HTMLElement => { const b = h('button', what === 'wear' ? 'main' : '', h('span', '', word), h('kbd', '', key)); b.type = 'button'; b.addEventListener('click', () => this.does(what)); return b; };
    const apart = t.protected ? h('span', 'dim', 'Kept reward') : act('Take apart', 'X', 'salvage');
    this.card.replaceChildren(h('strong', `q${t.quality}`, t.name), h('small', '', `${GRADES[t.quality].name} ${kindOf(t)}, level ${t.level}`), h('p', 'does', t.does), h('p', 'dim', t.about), ...(inBag ? [h('p', t.better === 1 ? 'up' : t.better === -1 ? 'down' : 'dim', t.than ?? ''), h('div', 'acts', act('Put on', 'Enter', 'wear'), apart)] : [h('p', 'dim', 'You wear this.')]));
  }
}
