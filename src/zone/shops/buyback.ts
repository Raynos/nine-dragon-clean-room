// Gear dealers share one book. A later stock change has no bearing on what
// was sold, and returning a piece never restocks a one-off offer.
import { better, canDiscard, pictureOf, price, ROOM, slotOf, titleOf } from '../../game/items';
import { does } from '../../menu/pages/gear';
import type { Offer, Shop } from '../../mmo/state';
import type { PictureId } from '../../ui/icons';
import buyback, { type Lot, type Receipt } from '../parts/buyback';
import type { Trader } from './smith';

export function withBuyback(shop: Shop, { visit, haul, soon }: Trader): Shop {
  const { gear, earner, city: { clock } } = visit, book = visit.file.hero.get(buyback);
  const current = (): Receipt[] => {
    const day = clock.day();
    book.sold = book.sold.filter((s) => day < s.day + 2);
    return book.sold;
  };
  // The dealer can request a save as soon as he pays. Include the receipt
  // before that callback and cancel it if he refuses the sale.
  const sell = (lot: Lot, coins: number, pay: () => boolean): boolean => {
    if (!Number.isSafeInteger(earner.person.coins + coins) || !Number.isSafeInteger(book.next + 1)) return false;
    const row = { ...lot, id: book.next++, day: clock.day(), coins };
    current().unshift(row);
    if (pay()) return true;
    book.sold.shift(); book.next--;
    return false;
  };
  const { sell: piece, scrap } = shop;
  if (piece) shop.sell = (id) => {
    const position = gear.bag.findIndex((i) => i.id === id), item = gear.bag[position];
    if (!item || !canDiscard(item) || current().some((s) => 'item' in s && s.item.id === id)) return false;
    const coins = price(item);
    if (shop.worth?.(id) !== coins) return false;
    return sell({ item: { ...item }, position }, coins, () => piece.call(shop, id));
  };
  if (scrap) {
    const { sell: parts, each } = scrap;
    scrap.sell = (n) => Number.isSafeInteger(n) && n > 0 && n <= gear.parts && sell({ parts: n }, n * each, () => parts.call(scrap, n));
  }

  const blocked = (s: Receipt): string | null => {
    if ('parts' in s) return Number.isSafeInteger(gear.parts + s.parts) ? null : 'Too much scrap';
    if (gear.bag.length >= ROOM) return 'Your bag is full';
    return [...gear.bag, ...gear.claimBox, ...Object.values(gear.worn)].some((i) => i?.id === s.item.id) ? 'Already yours' : null;
  };
  const offer = (s: Receipt): Offer => {
    const about = s.day < clock.day() ? 'Held until midnight tonight.' : 'Held through tomorrow.';
    const entry = { id: String(s.id), price: s.coins, about, not: blocked(s) };
    if ('parts' in s) return { ...entry, name: `${s.parts.toLocaleString('en')} scrap`, picture: 'parts', does: 'The whole stack you sold' };
    const i = s.item, d = better(i, gear, haul.level);
    return { ...entry, name: titleOf(i), picture: pictureOf(i) as PictureId, does: does(i, haul.level), slot: slotOf(i), quality: i.grade, level: i.level,
      better: Math.sign(d) as -1 | 0 | 1, than: d ? does(i, haul.level, d) : 'The same' };
  };
  shop.buyback = {
    get stock() { return current().map(offer); },
    buy(id) {
      const sales = current(), i = sales.findIndex((s) => String(s.id) === id), s = sales[i];
      if (!s || blocked(s) || !earner.spend(s.coins)) return false;
      sales.splice(i, 1);
      if ('parts' in s) gear.parts += s.parts;
      else {
        // This is a return, never a drop for automatic salvage.
        gear.bag.splice(s.position, 0, s.item);
        gear.next = Math.max(gear.next, s.item.id + 1);
      }
      haul.refits(); soon();
      return true;
    },
  };
  return shop;
}
