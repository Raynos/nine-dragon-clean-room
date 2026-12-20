// Inspect with a tap, a number or the arrow keys. A separate action on the
// ticket commits a trade, so a second tap can't buy the item under the first.
import { keyName } from '../core/keys';
import { picture } from '../ui/icons';
import { settings } from '../ui/settings';
import { comparison, effect } from './bag';
import type { Game } from './game';
import { GRADES, PART, ROOM } from './items';
import { WARES } from './shop';
import { cannotTrade, offers, SIDES, type Offer, type Side } from './trading';
import './counter.css';

const price = (r:Offer,n=1) => `${r.coins*n} coin${r.coins*n===1?'':'s'}${r.parts?` + ${r.parts} parts`:''}`;
const grade = (r:Offer) => r.item ? GRADES[r.item.grade].colour : '#edbc68';
const empty: Record<Side,string> = {
  buy:'Sold out. Check back after a few minutes.',
  sell:'Nothing to sell. Keep exploring the streets.',
  return:'Items sold during this visit come back at the same price. Buy them back before you leave.',
};

export class Counter {
  private side:Side='buy';
  private was:Game['shop']=null;
  private key='';
  private rows:Offer[]=[];
  private selected=0;
  private count=1;
  private receipt='';
  private touch=false;
  private readonly head:HTMLElement;
  private readonly list:HTMLElement;
  private readonly tabs:HTMLElement;
  private readonly ticket:HTMLElement;
  private readonly go:HTMLButtonElement;

  constructor(private readonly root:HTMLElement, private readonly g:Game) {
    root.innerHTML=`<header></header>
      <nav aria-label="Counter"><button data-side="buy">Buy</button><button data-side="sell">Sell</button><button data-side="return">Buy back</button></nav>
      <div class="wares" aria-label="Goods"></div><div class="ticket" aria-live="polite"></div><button class="go">Done</button>`;
    this.head=root.querySelector('header')!;
    this.list=root.querySelector('.wares')!;
    this.ticket=root.querySelector('.ticket')!;
    this.tabs=root.querySelector('nav')!;
    this.go=root.querySelector('.go')!;
    this.go.addEventListener('click',()=>this.leave());
    this.tabs.addEventListener('click',e=>{
      const side=(e.target as HTMLElement).closest<HTMLElement>('[data-side]')?.dataset.side;
      if(side) this.turn(side as Side);
    });
    this.list.addEventListener('click',e=>{
      const button=(e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if(button) this.select(Number(button.dataset.i));
    });
    this.ticket.addEventListener('click',e=>{
      const button=(e.target as HTMLElement).closest('button');
      if (!button || button.disabled) return;
      const a=button.dataset.act;
      if (a==='trade') this.execute();
      if (a==='wear') {
        const id=Number(button.dataset.id);
        if(this.g.shop && this.g.wear(id)) this.done('Equipped',this.receipt);
      }
      if(a==='return') this.turn('return');
      if(a==='minus' || a==='plus' || a==='all') {
        const limit=this.rows[this.selected]?.limit??1;
        this.count=a==='all' ? (this.count===limit?1:limit) : Math.max(1, Math.min(limit,this.count+(a==='plus'?1:-1)));
        this.show();
        if (!this.touch) this.ticket.querySelector<HTMLElement>(`[data-act="${a}"]`)?.focus({preventScroll:true});
      }
    });
  }

  private leave() { if (this.g.shop) this.g.leave(); }
  private turn(side:Side) {
    this.side=side;
    this.selected=0;
    this.count=1;
    this.receipt='';
    this.key='';
    this.draw(this.touch);
    this.list.scrollTop=0;
  }

  private select(i:number,focus=false) {
    if (!this.rows[i]) return;
    this.receipt='';
    this.count=1;
    this.selected=i;
    this.show();
    const b=this.list.children[i] as HTMLElement;
    if(focus) b.focus({preventScroll:true});
    b.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  private done(heading:string,name:string,extra='') {
    this.receipt=name;
    this.selected=-1;
    this.key='';
    this.count=1;
    this.draw(this.touch);
    this.ticket.innerHTML=`<div class="slip"><span>✓ &nbsp; ${heading}</span><b>${name}</b></div>${extra}`;
    this.ticket.scrollTop=0;
  }

  private execute() {
    const r=this.rows[this.selected],g=this.g,n=this.count;
    if(!r || g.shop!==this.was || cannotTrade(r,n,g)) return;
    const before=g.progress.save.coins;
    if(!r.apply(n)) { this.key=''; this.draw(this.touch); return; }
    const change=g.progress.save.coins-before;
    const what=r.action==='Sell'?'Sold':r.action==='Refit'?'Refitted':r.action==='Buy back'?'Returned':'Bought';
    const next=r.action==='Sell' ? '<button data-act="return">Buy back</button>' :
      r.receives ? `<button data-act="wear" data-id="${g.save.gear.bag[0].id}">Wear it</button>` : '';
    this.done(`${what} · ${change>=0?'+':'−'}${Math.abs(change)} coins`,(n>1?`${n} × `:'')+r.name,next);
  }

  private show() {
    const r=this.rows[this.selected],g=this.g,p=g.progress.save,n=this.count;
    for(const [i,btn] of Array.from(this.list.children).entries())
      btn.setAttribute('aria-pressed',String(i===this.selected));
    if (this.receipt) return;
    this.ticket.scrollTop=0;
    if(!r) { this.ticket.innerHTML=`<p>${empty[this.side]}</p>`; return; }
    const why=cannotTrade(r,n,g),limit=r.limit??1;
    const wear=r.item ? comparison(r.item,g.save.gear,p,g.fight.fighter.weapon.id) : '';
    let fromTo='';
    if(r.pic==='bun') fromTo=`In pocket &nbsp; ${p.buns} → ${p.buns+n}`;
    else if(r.pic==='parts') fromTo=`Parts &nbsp; ${g.save.gear.parts} → ${g.save.gear.parts+(r.action==='Sell'?-n:r.coins/PART)}`;
    else if(r.pic==='edge'||r.pic==='lining') {
      const w=WARES[r.pic];
      fromTo=w.now(p)+' → '+w.then(p);
    }
    const note=this.side==='return' || this.side==='sell' ? '<p class="fine">Buyback ends when you leave.</p>' : '';
    const qty=limit>1?`<div class="quantity"><button data-act="minus" aria-label="One fewer" ${n<=1?'disabled':''}>−</button>
      <strong>${n}</strong><button data-act="plus" aria-label="One more" ${n===limit?'disabled':''}>+</button>
      <button data-act="all">${n===limit?'One':'All'}</button></div>`:'';
    this.ticket.innerHTML=`<div class="trade-piece" style="--grade:${grade(r)}">${picture(r.pic)}<div><span>${r.detail}</span><b>${r.name}</b></div></div>
      ${wear}${fromTo && !r.unavailable?`<div class="before-after">${fromTo}</div>`:''}
      <p class="explain">${r.description}</p>${note}${qty}
      <button class="purchase" data-act="trade"${why?' disabled':''}>${why ?? (r.action+' · '+price(r,n))}</button>`;
  }

  /** Redraw the list only when the player actually changes stock or sides.
   * A greeting finishing must not move the selected item or clear a receipt. */
  draw(touch:boolean):boolean {
    const {shop}=this.g;
    if(shop!==this.was){
      this.was=shop;this.side='buy';this.key='';this.receipt='';this.count=1;this.selected=0;this.list.scrollTop=0;
      document.body.classList.toggle('away',!!shop);this.root.classList.toggle('on',!!shop);
    }
    if(!shop) return false;
    const p=this.g.progress.save,{gear}=this.g.save;
    const line=this.g.saying?.who===shop.who ? this.g.saying?.text : '';
    const now=[this.side,touch,p.coins,gear.parts,gear.bag.length,shop.stock?.length,shop.sales.length,line].join('|');
    if (now===this.key) return true;
    this.touch=touch;
    this.key=now;
    this.rows=offers(this.g,this.side);
    const active=this.list.contains(document.activeElement);
    this.head.innerHTML=`<div class="shop-name">${shop.name}</div><div class="wallet">${picture('coins')} ${p.coins} <span>coins</span> ${picture('parts')} ${gear.parts} <span>parts</span> <b>Bag &nbsp;${gear.bag.length}/${ROOM}</b></div>`;
    if(line) {
      const saying=document.createElement('small');
      saying.textContent=line; saying.className='greeting'; this.head.append(saying);
    }
    for(const b of this.tabs.children) b.setAttribute('aria-pressed',String((b as HTMLElement).dataset.side===this.side));
    this.tabs.lastElementChild!.textContent='Buy back'+(shop.sales.length?` (${shop.sales.length})`:'');
    this.list.innerHTML=this.rows.map((r,i)=>`<button data-i="${i}" style="--grade:${grade(r)}" title="${r.name}">
      ${picture(r.pic)}<span>${!touch && i<9?`<kbd>${i+1}</kbd>`:''}${r.name}</span>
      <small>${r.item?effect(r.item,p.level):r.detail}</small>
      <b class="cost">${r.unavailable ? '—' : price(r)}${(r.limit??1)>1?' each':''}</b></button>`).join('');
    if(active && this.selected>=0) (this.list.children[this.selected] as HTMLElement|undefined)?.focus({preventScroll:true});
    this.go.textContent=touch?'Done':`Done (${keyName(settings.keys.interact)})`;
    this.show();
    return true;
  }

  press(e:KeyboardEvent):boolean {
    if(!this.g.shop || this.was!==this.g.shop) return false;
    if(e.code==='Escape') { this.leave(); return true; }
    if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
      this.turn(SIDES[(SIDES.indexOf(this.side)+(e.code==='ArrowLeft'?2:1))%3]);
      return true;
    }
    const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if(n) { this.select(Number(n[1])-1,true);return true; }
    if(e.code==='ArrowUp'||e.code==='ArrowDown') {
      const length=this.rows.length;
      if(length) this.select(this.selected<0?0:(this.selected+(e.code==='ArrowUp'?-1:1)+length)%length,true);
      return true;
    }
    if((e.code==='Enter'||e.code==='NumpadEnter') && this.list.contains(document.activeElement)){
      this.execute();return true;
    }
    return false;
  }
}
