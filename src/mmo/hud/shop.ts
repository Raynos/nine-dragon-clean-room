// The window of whatever shop is open (mmo.shop): its shelf, what he can sell out of his bag, and at a smith what can be made better. Whoever owns
// the shop does the paying and the saving; this only shows it and asks.
import { GRADES } from '../../game/items';
import { picture } from '../../ui/icons';
import type { Mmo, Offer, Shop, Thing } from '../state';
import { h } from './dom';
import { Pane, type Act, type Hold, type Row } from './pane';
import { faceNamed } from './target';

const PLACES = { blade: 'blade', bow: 'bow', coat: 'coat', boots: 'boots', module: 'charm' } as const;
/** what kind of thing it is, in a word: hats and small things he carries share one slot */
export const kindOf = (t: { slot: Thing['slot']; picture: Thing['picture'] }): string => (t.picture.endsWith('-hat') ? 'hat' : PLACES[t.slot]);
const coins = (n: number): HTMLElement => { const i = h('i'); i.innerHTML = picture('coins'); return h('span', 'mmo-price', i, n.toLocaleString('en')); };
const art = (t: { picture: Thing['picture']; quality?: number }): HTMLElement => { const i = h('i', `mmo-thing q${t.quality ?? 0}`); i.innerHTML = picture(t.picture); return i; };
const than = (t: { better?: -1 | 0 | 1; than?: string }): HTMLElement[] => (t.than ? [h('p', t.better === 1 ? 'up' : t.better === -1 ? 'down' : 'dim', t.than)] : []);

export class ShopPane extends Pane {
  private said = ''; private of: Shop | null = null; private readonly face = h('span', 'mmo-keeper');
  constructor(private readonly mmo: Mmo, still: Hold) { super('Shop', still, () => []); this.root.classList.add('shop'); this.root.querySelector('header')!.prepend(this.face); }
  protected override opens(): void { const face = faceNamed(this.mmo.shop?.keeper ?? ''); this.face.hidden = !face; this.face.style.backgroundImage = face ? `url("${face}")` : ''; this.said = ''; this.of = this.mmo.shop; }
  protected override shuts(): void { const { of } = this; this.of = this.mmo.shop = null; of?.left?.(); }
  private get kinds(): ('Buy' | 'Sell' | 'Improve')[] { const s = this.mmo.shop; return ['Buy', ...(s?.sell || s?.scrap ? ['Sell' as const] : []), ...(s?.improve ? ['Improve' as const] : [])]; }
  protected names(): readonly string[] { return this.kinds; }
  private get mine(): readonly Thing[] { const { worn, bag } = this.mmo; return [...Object.values(worn).filter((t): t is Thing => !!t), ...bag]; }
  protected rows(): readonly Row[] {
    const { shop, mmo } = { shop: this.mmo.shop, mmo: this.mmo }; if (!shop) return []; const kind = this.kinds[this.tab], line = (t: { name: string; does: string }, ...more: Node[]): Node => h('div', '', h('b', '', t.name), h('small', '', t.does), ...more);
    if (kind === 'Buy') {
      const practice = shop.practice ? [{ id: 'practice', el: [art({ picture: 'crossbow' }), line({ name: shop.practice.word, does: 'Practice with the smith' })] }] : [];
      return [...practice, ...shop.stock.map((o) => ({ id: o.id, cls: `q${o.quality ?? 0}${o.wear ? '' : o.not || o.left === 0 ? ' off' : o.price > mmo.coins ? ' dear' : ''}`, el: [art(o), line(o), ...(o.better ? [h('b', o.better > 0 ? 'up' : 'down')] : []), coins(o.price)] }))];
    }
    if (kind === 'Sell') return [...(shop.scrap && mmo.parts > 0 ? [{ id: 'scrap', el: [art({ picture: 'parts' }), line({ name: 'Scrap', does: `${mmo.parts.toLocaleString('en')} in your bag` }), coins(shop.scrap.each)] }] : []), ...(shop.sell ? mmo.bag : []).map((t) => ({ id: String(t.id), cls: `q${t.quality}`, el: [art(t), line(t), coins(shop.worth?.(t.id) ?? 0)] }))];
    const worn = new Set(Object.values(mmo.worn).map((t) => t?.id)); let head = '';
    return this.mine.map((t) => { const now = worn.has(t.id) ? 'You wear' : 'In your bag', first = now !== head; head = now; const cost = shop.improve!.cost(t.id); return { id: String(t.id), cls: `q${t.quality}${cost ? '' : ' off'}`, ...(first ? { head: now } : {}), el: [art(t), line(t), ...(cost ? [coins(cost.coins)] : [])] }; });
  }
  protected empty(): string { const { said } = this; this.said = ''; return (said ? `${said}. ` : '') + (this.kinds[this.tab] === 'Sell' ? 'You have nothing to sell.' : 'Nothing here today.'); }
  /** done or not, and the board is written anew before it is read */
  private tries(does: () => boolean, done: string): void { const did = does(); this.mmo.fresh?.(); this.said = did ? done : 'That did not work.'; /* (a shop may shut its own window: he eats what he has bought) */ if (!this.mmo.shop) this.turn(false); }

  protected about(id: string): { el: readonly (Node | string)[]; acts: readonly Act[] } {
    const { mmo } = this, shop = mmo.shop!, kind = this.kinds[this.tab], title = (t: { name: string; quality?: number; slot?: Thing['slot']; level?: number; picture: Thing['picture'] }): Node => h('div', 'mmo-title', art(t), h('div', '', h('strong', `q${t.quality ?? 0}`, t.name), ...(t.slot ? [h('small', '', `${GRADES[t.quality ?? 0].name} ${kindOf({ slot: t.slot, picture: t.picture })}, level ${t.level ?? 1}`)] : [])));
    const word = this.said ? [h('p', 'said', this.said)] : []; this.said = '';
    if (kind === 'Buy') {
      const { practice } = shop;
      if (id === 'practice' && practice) return {
        el: [title({ name: practice.word, picture: 'crossbow' }), h('p', 'does', 'Step away from the counter and practise with the smith.')],
        acts: [{ word: practice.word, does: () => { this.turn(false); practice.start(); } }],
      };
      const o = shop.stock.find((x) => x.id === id) as Offer, now = o.slot ? mmo.worn[o.slot] : undefined, not = o.not ?? (o.left === 0 ? 'Sold out' : o.price > mmo.coins ? `${(o.price - mmo.coins).toLocaleString('en')} coins short` : null);
      return { el: [title(o), h('p', 'does', o.does), ...(o.about ? [h('p', 'dim', o.about)] : []), ...than(o), ...(o.slot ? [h('p', 'dim', now ? `You wear: ${now.name}, ${now.does}` : `You wear nothing there.`)] : []), ...(o.left ? [h('p', 'dim', `${o.left} left`)] : []), ...word], acts: [...(o.wear ? [{ word: 'Wear it', does: () => this.tries(() => o.wear!(), `Wearing: ${o.name}`) }] : []), ...(o.wear && not ? [] : [{ word: `${o.wear ? 'Buy another' : 'Buy'} for ${o.price.toLocaleString('en')}`, not, does: () => this.tries(() => shop.buy(id), `Bought: ${o.name}`) }])] };
    }
    if (id === 'scrap' && shop.scrap) {
      const { each } = shop.scrap, all = mmo.parts, sells = (n: number): void => this.tries(() => shop.scrap!.sell(n), `Sold: ${n.toLocaleString('en')} scrap`);
      return { el: [title({ name: 'Scrap', picture: 'parts' }), h('p', 'does', `${each} coins each`), h('p', 'dim', 'A smith makes things better with it.'), ...word], acts: [{ word: `Sell one for ${each}`, does: () => sells(1) }, ...(all > 1 ? [{ word: `Sell all ${all.toLocaleString('en')} for ${(all * each).toLocaleString('en')}`, does: () => sells(all) }] : [])] };
    }
    const t = this.mine.find((x) => String(x.id) === id)!;
    if (kind === 'Sell') { const pays = shop.worth?.(t.id) ?? 0; return { el: [title(t), h('p', 'does', t.does), h('p', 'dim', t.about), ...than(t), ...word], acts: [{ word: `Sell for ${pays.toLocaleString('en')}`, does: () => this.tries(() => shop.sell!(t.id), `Sold: ${t.name}`) }] }; }
    const cost = shop.improve!.cost(t.id), not = !cost ? 'As good as it gets' : cost.coins > mmo.coins ? `${(cost.coins - mmo.coins).toLocaleString('en')} coins short` : cost.parts > mmo.parts ? `${cost.parts - mmo.parts} scrap short` : null;
    return { el: [title(t), h('p', 'does', t.does), ...(cost ? [h('p', 'up', `After it: ${cost.does}`), h('p', 'dim', `${cost.coins.toLocaleString('en')} coins and ${cost.parts} scrap`)] : []), ...word], acts: [{ word: 'Improve', not, does: () => this.tries(() => shop.improve!.do(t.id), `Better now: ${t.name}`) }] };
  }
  override fill(): void {
    const { shop } = this.mmo; if (!shop) return; this.head.textContent = shop.name; this.under.textContent = shop.word ?? ''; super.fill(); const scrap = h('i'); scrap.innerHTML = picture('parts');
    this.foot.replaceChildren(coins(this.mmo.coins), h('span', 'mmo-price', scrap, `${this.mmo.parts} scrap`), h('span', 'room', `Bag: ${this.mmo.bag.length} of ${this.mmo.room}`));
  }
}
