import { expect, test } from 'vitest';
import { FERRY, ferry, loadOf } from '../../src/zone/neighbourhood/drowned-market/ferry';
import { SANDAL, sandal, taps } from '../../src/zone/neighbourhood/drowned-market/sandal';
import { stops } from '../../src/zone/neighbourhood/drowned-market/stops';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function run(w:Work){
  const shelf=new SaveShelf('after-mission-6');
  let visit=shelf.visit(), life=streetLife(visit);
  const time=()=>visit.city.clock.now;
  const read=()=>life.read(w.id);
  const now=()=>turn(life,w,time());
  function keep(){
    const copy=read();
    expect(visit.keep()).toBe('kept');
    visit=shelf.visit();life=streetLife(visit);
    expect(read()).toEqual(copy);
  }
  function press(title:string,index=0){
    const t=now()!;
    expect(t.step).toBe(title);
    expect(t.at in stops).toBe(true);
    const receipt=take(life,w,t,index,time());
    expect(receipt?.changed).toBe(true);
    expect(take(life,w,t,index,time())).toBeNull();
    keep();
  }
  function pay(){
    let n=0;
    const give=()=>n++;
    expect(settle(life,w,give)).toBe(true);keep();
    expect(settle(life,w,give)).toBe(false);expect(n).toBe(1);
  }
  return {press,pay,now,read,keep,skip:(t:number)=>visit.city.clock.tick(t),
    repeat:(i:number)=>take(life,w,now()!,i,time())};
}

for(const [i,j,k] of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]])
  test('the wet marks survive a reload after each knock '+[i,j,k].map(t=>taps[t]).join(' '),()=>{
    const a=run(sandal);
    expect(a.now()?.id).toBe(SANDAL);
    expect(a.read()).toBeUndefined();
    a.press('shoe');a.press('knock0',i);
    expect(a.repeat(i)?.changed).toBe(false);
    expect(a.read()?.load).toBe(taps[i]);
    a.press('knock'+(1<<i),j);a.skip(9180);a.keep();
    a.press('knock'+((1<<i)|(1<<j)),k);
    expect(a.read()?.load).toBe(taps[k]);
    a.press('cross');a.press('tie');a.press('lift');
    const side=i===0?'sign':'pipe';
    a.press('shop',side==='sign'?1:0);a.press(side);
    expect(a.read()).toMatchObject({result:'won',choice:side,pending:'first'});
    a.pay();expect(a.now()).toBeNull();
  });

test('a bump, another shore and three loads still leave exactly one fare each',()=>{
  const a=run(ferry);
  for(let n=1;n<5;n++){
    const goods=loadOf(n);
    expect(a.now()).toMatchObject({id:FERRY,occurrence:n,word:goods.name});
    a.press('fare');
    expect(a.read()).toMatchObject({who:goods.who,load:goods.what});
    a.skip(2930);a.keep();
    a.press('cast',n===1?0:1);
    if(n>1){
      expect(a.read()?.load).toBe('held');
      expect(a.read()?.pending).toBeUndefined();
      a.press('help',n%2);
    }
    a.press(n%2?'unload':'home');
    expect(a.read()?.choice).toBe(n%2?'west':'east');
    expect(a.read()?.pending).toBe(n===1?'job':'repeat');
    a.pay();a.skip(179.9);expect(a.now()).toBeNull();
    a.skip(.2);
  }
});
