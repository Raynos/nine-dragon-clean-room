import type { PictureId } from '../ui/icons';
import { NAMES, sorted } from './bag';
import type { Game } from './game';
import { fitting } from './loadout';
import { asks, BASES, canDiscard, PART, pictureOf, price, rework, ROOM, slotOf, titleOf, type Item } from './items';
import { POCKET, WARES } from './shop';

export const SIDES = ['buy','sell','return'] as const;
export type Side = (typeof SIDES)[number];
export interface Offer {
  pic: PictureId;
  name: string;
  description: string;
  detail: string;
  coins: number;
  parts?: number;
  item?: Item;
  receives?: boolean;
  limit?: number;
  unavailable?: string;
  action: 'Buy'|'Sell'|'Refit'|'Buy back';
  apply(quantity: number): boolean;
}

function piece(i: Item) {
  return {
    item:i, pic:pictureOf(i), name:titleOf(i), description:BASES[i.base].what,
    detail:`${NAMES[slotOf(i)]} · Level ${i.level}`,
  };
}

/** A displayed price is good for this visit. The actions delegate to Game,
 * which validates the item, price and space again before moving any money. */
export function offers(g: Game, side: Side): Offer[] {
  const {shop}=g;
  if (!shop) return [];
  const p=g.progress.save, {gear}=g.save;
  if (side==='return') return shop.sales.map(sale=>({
    ...(sale.item ? piece(sale.item) : {pic:'parts' as const, name:sale.name,
      description:'Get back the same bundle of parts.',detail:'Workshop material'}),
    coins:sale.coins, action:'Buy back', receives:!!sale.item, apply:()=>g.buyBack(sale),
  }));
  if (side==='sell') {
    const loose: Offer[] = sorted(gear,p.level).reverse().map(i=>({
      ...piece(i), coins:price(i), action:'Sell', apply:()=>g.sell(i.id),
      unavailable:canDiscard(i) ? undefined : 'Unique reward · Cannot sell',
    }));
    if (gear.parts) loose.unshift({
      pic:'parts',name:'Spare parts', detail:`${gear.parts} in your bag`,
      description:'The workshop uses these to bring worn gear up to your level.',
      coins:PART, limit:gear.parts, action:'Sell', apply:n=>g.sell('parts',n),
    });
    return loose;
  }
  const list=shop.wares.map((id):Offer=>{
    const w=WARES[id],cost=w.price(p);
    return {
      pic:id,name:w.name,detail:w.now(p),description:w.what,
      action:'Buy',coins:cost??0,unavailable:cost===null ? (id==='bun'?'Pockets full':'Fully upgraded') : undefined,
      limit:id==='bun'?POCKET-p.buns:undefined,
      apply:n=>{
        if (id!=='bun') return n===1 && g.buy(id);
        // Buns have one price up to a fixed pocket limit.
        if (cost===null || !Number.isSafeInteger(n) || n<1 || n>POCKET-p.buns || n*cost>p.coins) return false;
        for (let k=0;k<n;k++) if (!g.buy(id)) return false;
        return true;
      },
    };
  });
  for (const slot of shop.work) {
    const worn=gear.worn[slot],cost=worn && rework(worn,p.level);
    if (!worn || !cost) continue;
    // A virtual candidate avoids mistaking this preview for the worn item.
    list.push({...piece({...worn,id:0,level:p.level}), ...cost,action:'Refit',
      detail:`Refit · Level ${worn.level} to ${p.level}`, apply:()=>g.rework(slot)});
  }
  // Keep useful finds in front on a return trip. Stock and the price of
  // a listing stay the same, including gear to refit at a workshop.
  const gain=(i:Item)=>fitting(i,gear,p,g.fight.fighter.weapon.id).delta>0;
  const stock=[...(shop.stock??[])].sort((a,b)=>Number(gain(b))-Number(gain(a)));
  for (const i of stock) list.push({...piece(i),coins:asks(i),action:'Buy',receives:true,apply:()=>g.take(i.id)});
  return list;
}

export function cannotTrade(row: Offer, n: number, g: Game): string | undefined {
  if (!g.shop || !Number.isSafeInteger(n) || n<1 || n>(row.limit??1)) return row.unavailable ?? 'Unavailable';
  if (row.unavailable) return row.unavailable;
  if (row.receives && g.save.gear.bag.length>=ROOM) return 'Bag full';
  const missing=(row.parts??0)-g.save.gear.parts;
  if (missing>0) return `Need ${missing} more part${missing===1?'':'s'}`;
  const short=row.coins*n-g.progress.save.coins;
  if (row.action!=='Sell' && short>0) return `Need ${short} more coin${short===1?'':'s'}`;
  return undefined;
}
