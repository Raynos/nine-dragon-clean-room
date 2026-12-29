import { expect, test } from 'vitest';
import type { Live } from '../../src/crowd/view';
import { TERRITORY } from '../../src/districts/ground';
import { N, News } from '../../src/news/news';
import { StreetTalk, type Spoken } from '../../src/news/street';
import { Clock } from '../../src/zone/clock';
import { EVERY } from '../../src/zone/city/district';
import news, { type Deed } from '../../src/zone/parts/news';
import { mendedReport, report } from '../../src/zone/public/away';
import { localReply } from '../../src/zone/public/neighbours';
import { causes, freightReport, incidents, type PublicCause } from '../../src/zone/public/sites';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const localAnswer = (place: string, report: Deed) => localReply(place,report)?.text;
function deed(id: PublicCause, what: string): Deed {
  return { id:'street-'+id, from:incidents[id].district, what, at:0 };
}
test('all 24 territories recognise a public change, a loss, a pass and a repair in their own trade', () => {
  const seen = new Set<string>();
  for (const place of [...Object.keys(TERRITORY),'rope-street','porters-row','tower-lift','gold-street']) {
    const audible = causes.filter(id => localAnswer(place,deed(id,incidents[id].result.won)));
    expect(audible,place).toHaveLength(1);
    const id = audible[0]!, { won,lost,left } = incidents[id].result;
    for (const word of [won,lost,left,mendedReport(left)]) {
      const answer = localAnswer(place,deed(id,word));
      expect(answer,place).toBeTruthy();
      expect(answer!.split(' ').length,answer).toBeLessThanOrEqual(16);
      expect(seen.has(answer!),answer).toBe(false); seen.add(answer!);
    }
    expect(localAnswer(place,deed(id,mendedReport(lost)))).toBe(localAnswer(place,deed(id,mendedReport(left))));
    expect(localAnswer(place,{...deed(id,won),from:'elsewhere'})).toBeUndefined();
    expect(localAnswer(place,deed(id,'unknown'))).toBeUndefined();
  }
  expect(seen.size).toBe(112);
  for (const {id,partOf} of EVERY) if (partOf && TERRITORY[partOf]) {
    expect(causes.some(c => localAnswer(id,deed(c,incidents[c].result.won))),id).toBe(true);
  }
});

test('a cut at the freight hall and a market cut identify their own sender', () => {
  const freight = { ...deed('blackout',freightReport.left), from:'porters-row' };
  expect(localAnswer('porters-row',freight)).toContain('handcarts');
  expect(localAnswer('porters-row',{...freight,from:'west-market'})).toBeUndefined();
  expect(localAnswer('porters-row',{...freight,what:incidents.blackout.result.left})).toBeUndefined();
  expect(localAnswer('dragon-gate',{...freight,what:mendedReport(freightReport.lost)})).toContain('work light');
});

test('a neighbouring repair cannot overtake the first report on its way out of the market', () => {
  const box = new SaveShelf(), v = box.visit(), life = streetLife(v);
  life.start('event/on-the-cart',{step:'push',occurrence:1});
  life.finish('event/on-the-cart',1,{result:'lost'}); report(v,'on-the-cart','lost');
  v.city.tick(40);
  life.mend('event/on-the-cart',1,'boards'); report(v,'on-the-cart','won'); v.keep();
  const back = box.copy().visit(), save = back.file.mine.get(news);
  const place = 'kitchen-line', next = new News(save,{'west-market':[place]},back.city.clock);
  expect(next.pick(place)).toBeNull();
  back.city.tick(N.next-40);
  expect(next.known(place)[0]?.deed.what).toBe(incidents['on-the-cart'].result.lost);
  const old = next.pick(place,0)!;
  expect(old.report).toBeUndefined();
  const picked = next.pick(place,0)!;
  expect(localAnswer(place,picked.report!)).toContain('late list');
  back.city.tick(40);
  expect(localAnswer(place,next.known(place)[0]!.deed)).toContain('borrowed bedding');
  expect(localAnswer(place,picked.report!)).toContain('late list');
  expect(next.pick(place)).toBeNull();
  expect(save.deeds).toHaveLength(2);
});

const hero = {x:0,y:0,z:0};
const resident = (id: string,x: number,y = 0): Live =>
  ({who:{id},pos:{x,y,z:0},idle:true,act:null} as unknown as Live);
function stair() {
  const clock = new Clock({t:0,seed:4}), history = news.fresh(), heard: Spoken[] = [];
  const main = resident('porter',2), above = resident('gallery',2.1,2.1), hidden = resident('behind-wall',2.2);
  const mate = resident('same-flight',5.1,1.9), list = [main,above,hidden,mate];
  const room = 'west-market', words = new News(history,{},clock);
  words.tell('street-on-the-cart',room,incidents['on-the-cart'].result.won);
  history.said['street-on-the-cart.0']=0;
  const blocked = new Set([hidden]);
  const talk = new StreetTalk(words,s=>heard.push(s),p=>!blocked.has(p),localReply);
  talk.tick(N.every/3+.1,hero,room,list);
  expect(heard).toHaveLength(1); expect(heard[0]?.who).toBe(main);
  return {room,main,above,mate,list,history,talk,heard,blocked};
}
test('a visible person up the same sloping flight replies to the speaker in view', () => {
  const a = stair();
  a.talk.tick(14,hero,a.room,a.list);
  expect(a.heard).toHaveLength(2);
  expect(a.heard[1]).toMatchObject({who:a.mate,replyTo:a.main,fact:'street-on-the-cart'});
  expect(a.heard[1]!.text).toContain('shoulder');
  a.talk.tick(.2,hero,a.room,a.list,false);
  expect(a.history.said['street-on-the-cart.1']).toBe(0);
  expect(a.history.said['witness/west-market/won']).toBe(0);
  const reloaded = new News(news.read(a.history),{},{now:1});
  const visitor = new StreetTalk(reloaded,()=>{},undefined,localReply);
  visitor.tick(9,hero,a.room,[a.main]);
  expect(visitor.now).toBeNull();
});

test('news outlives its two common lines and each destination speaks only for its own load', () => {
  const time = {now:0}, next = {'west-market':['kitchen-line','rope-street']};
  let history = news.fresh();
  const words = new News(history,next,time), id = 'street-on-the-cart', home = 'west-market';
  words.tell(id,home,incidents['on-the-cart'].result.won);
  expect(words.pick(home)?.key).toBeTruthy();
  expect(words.pick(home)?.key).toBeTruthy();
  const stop = (district: string, person = resident('cook',1)) => {
    history = news.read(history);
    const talk = new StreetTalk(new News(history,next,time),()=>{},undefined,localReply);
    talk.tick(9,hero,district,[person]);
    return talk.now?.text;
  };
  time.now = N.next-1;
  expect(stop('kitchen-line')).toBeUndefined();
  time.now++;
  const visitor = Object.assign(resident('guest',1),{greets:true,holds:['bowl'],pose:'wait'});
  const pose = JSON.stringify(visitor);
  expect(stop('kitchen-line',visitor)).toBeUndefined();
  expect(JSON.stringify(visitor)).toBe(pose);
  expect(stop('kitchen-line',resident('upstairs',.3,2.1))).toBeUndefined();
  expect(stop('kitchen-line',resident('past seven metres',6.93,2.1))).toBeUndefined();
  const cook = Object.assign(resident('cook',1),{holds:['bowl','sticks'],job:'serve'});
  const before = JSON.stringify(cook);
  expect(stop('kitchen-line',cook)).toContain('two bowls');
  expect(JSON.stringify(cook)).toBe(before);
  expect(stop('rope-street')).toContain('second turn');
  expect(stop('kitchen-line')).toBeUndefined();
  expect(stop('rope-street')).toBeUndefined();
  expect(history.said[id+'.1']).toBe(0);
  const more = new News(history,next,time);
  time.now += N.again-1;
  expect(more.answer('witness/rope-street/won')).toBe(false);
  time.now++;
  expect(more.answer('witness/rope-street/won')).toBe(true);
});
for (const change of ['moved','departed','wall','first left','redirection','fighter','greeting']) test('silence when the reply no longer fits after '+change, () => {
  const a = stair();
  if (change==='moved') a.mate.pos.x = 9;
  if (change==='departed') a.list.pop();
  if (change==='wall') a.blocked.add(a.mate);
  if (change==='first left') a.list.shift();
  if (change==='fighter') Object.assign(a.mate,{act:{}});
  if (change==='greeting') Object.assign(a.mate,{greets:true});
  a.talk.tick(14,hero,change==='redirection'?'kitchen-line':a.room,a.list);
  expect(a.heard).toHaveLength(1);
  expect(a.talk.now).toBeNull();
  expect(a.history.said['street-on-the-cart.1']).toBe(0);
  expect(a.history.said['witness/west-market/won']).toBeUndefined();
});
