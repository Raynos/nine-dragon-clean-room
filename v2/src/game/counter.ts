// The counter: what is sold there with its picture and its price, what they give for what you found, and at the smith's
// the work on what you wear. One list with two sides, the same for a thumb, a mouse and the keys (1 to 9 pick a row, the
// arrows go through it, left and right change sides). hud.ts shows it; its looks are ui/skin.css.
import { keyName } from '../core/keys';
import { arrows } from '../ui/menu';
import { picture, type PictureId } from '../ui/icons';
import { settings } from '../ui/settings';
import { against, effect, sorted } from './bag';
import type { Game } from './game';
import { asks, canDiscard, GRADES, PART, perkOf, pictureOf, price, rework, ROOM, titleOf, type Item } from './items';
import { WARES } from './shop';

interface Row { pic: PictureId; name: string; what: string; does: string; cost: string; may: boolean; grade?: string; act(): void }

export class Counter {
  private side: 'buy' | 'sell' = 'buy';
  private was: Game['shop'] = null;
  private drawn = '';
  private rows: Row[] = [];
  private readonly head: HTMLElement;
  private readonly list: HTMLElement;
  private readonly tabs: HTMLElement;
  private readonly go: HTMLElement;

  constructor(private readonly root: HTMLElement, private readonly g: Game) {
    root.innerHTML = '<header><b></b><span></span></header><nav><button data-side="buy">Buy</button><button data-side="sell">Sell</button></nav><div class="wares"></div><button class="go"></button>';
    this.head = root.querySelector('header')!; this.list = root.querySelector('.wares')!; this.tabs = root.querySelector('nav')!; this.go = root.querySelector('.go')!;
    this.go.addEventListener('click', () => g.leave());
    this.tabs.addEventListener('click', (e) => { const s = (e.target as HTMLElement).dataset.side; if (s) this.turn(s as 'buy' | 'sell'); });
    this.list.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-i]'); if (b) this.rows[Number(b.dataset.i)]?.act(); });
  }
  private turn(side: 'buy' | 'sell'): void { this.side = side; this.list.scrollTop = 0; }

  private goods(): Row[] {
    const { g } = this, p = g.progress.save, { gear } = g.save, shop = g.shop!;
    const made = (i: Item, cost: string, may: boolean, act: () => void): Row => ({ pic: pictureOf(i), name: titleOf(i), what: `Level ${i.level} ${perkOf(i)}`, does: `${effect(i, p.level)} ${against(i, gear, p.level)}`, cost, may, grade: GRADES[i.grade].colour, act });
    if (this.side === 'sell') return [
      ...(gear.parts ? [{ pic: 'parts' as const, name: `${gear.parts} parts`, what: 'Scrap off the gangs. The smith works with it.', does: '', cost: `${gear.parts * PART} coins`, may: true, act: () => void g.sell('parts') }] : []),
      // (what is worth least to them first: nobody sells the better coat by a slip of the thumb)
      ...sorted(gear, p.level).reverse().map((i) => made(i, canDiscard(i) ? `${price(i)} coins` : 'Unique', canDiscard(i), () => void g.sell(i.id))),
    ];
    const room = gear.bag.length < ROOM;
    return [
      ...shop.wares.map((id): Row => {
        const w = WARES[id], c = w.price(p);
        return { pic: id, name: w.name, what: w.what, does: c === null ? `${w.now(p)}. No more of it` : `${w.now(p)}, then ${w.then(p)}`, cost: c === null ? '' : `${c} coins`, may: c !== null && c <= p.coins, act: () => void g.buy(id) };
      }),
      ...shop.work.flatMap((s) => {
        const i = gear.worn[s], a = i && rework(i, p.level);
        return i && a ? [{ ...made({ ...i, level: p.level, id: 0 }, `${a.coins} coins, ${a.parts} parts`, a.coins <= p.coins && a.parts <= gear.parts, () => void g.rework(s)), name: `Work on your ${titleOf(i).toLowerCase()}`, what: `From level ${i.level} to ${p.level}` }] : [];
      }),
      ...(shop.stock ?? []).map((i) => made(i, `${asks(i)} coins`, room && asks(i) <= p.coins, () => void g.take(i.id))),
    ];
  }

  /** once a frame. True while it is open */
  draw(touch: boolean): boolean {
    const { shop } = this.g;
    if (shop !== this.was) {
      this.was = shop; this.side = 'buy'; this.drawn = ''; this.list.scrollTop = 0;
      document.body.classList.toggle('away', !!shop); this.root.classList.toggle('on', !!shop);
    }
    if (!shop) return false;
    const line=this.g.saying?.who===shop.who ? this.g.saying?.text : '';
    this.rows = this.goods();
    const p = this.g.progress.save, { parts } = this.g.save.gear, now = JSON.stringify([this.side, touch, p.coins, parts, line, this.rows]);
    if (now === this.drawn) return true;
    this.drawn = now;
    const at = this.list.contains(document.activeElement) ? [...this.list.children].indexOf(document.activeElement!) : -1;
    this.head.innerHTML = `<b>${shop.name}</b><span>${picture('coins')}${p.coins} coins${parts ? `${picture('parts')}${parts}` : ''}</span>`;
    if(line) {
      const saying=document.createElement('small');
      saying.textContent=line;
      saying.className='greeting';
      this.head.append(saying);
    }
    for (const b of this.tabs.children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.side === this.side));
    this.list.classList.toggle('few', this.rows.length < 4);
    this.list.innerHTML = this.rows.map((r, i) => `<button data-i="${i}"${r.may ? '' : ' disabled'}${r.grade ? ` style="--grade:${r.grade}"` : ''}>${picture(r.pic)}<span>${!touch && i < 9 ? `<kbd>${i + 1}</kbd>` : ''}${r.name}</span><small>${r.what}</small><em>${r.does}</em><span class="cost">${r.cost}</span></button>`).join('') || (this.side === 'buy' ? '<p>Sold out. Check back after a few minutes.</p>' : '<p>You have nothing to sell yet.</p>');
    if (at >= 0) (this.list.children[Math.min(at, this.list.children.length - 1)] as HTMLElement | undefined)?.focus();
    this.go.textContent = touch ? 'Done' : `Done (${keyName(settings.keys.interact)})`;
    return true;
  }

  /** a key while it is open: true when it was for the counter */
  press(e: KeyboardEvent): boolean {
    if (!this.was) return false;
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { this.turn(e.code === 'ArrowLeft' ? 'buy' : 'sell'); return true; }
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (n) { const r = this.rows[Number(n[1]) - 1]; if (r?.may) r.act(); return true; }
    arrows(this.list, e);
    return e.code === 'ArrowUp' || e.code === 'ArrowDown';
  }
}
