import { expect, it } from 'vitest';
import { walk } from './walk';
import { postings, transmission } from '../../src/chapter/relay';

it('keeps the carrier private until the bounty and switches at the correct on-air beat',()=>{
  const flags=new Set<string>();
  const log={flag:(key:string)=>flags.has(key)};
  expect(transmission(log,null)).toBe('line');
  flags.add('bounty');
  expect(transmission(log,null)).toBe('reward');
  for(const [flag,id,result] of [['pursue-ma','ling.picture','seal'],['open-gates','tenant.hearing','relay']] as const){
    flags.add(flag);
    const film={data:{id:'the-last-car'},t:6,score:{lines:[{id,t:6.1}]}};
    expect(transmission(log,film)).toBe('reward');
    film.t=6.1;
    expect(transmission(log,film)).toBe(result);
    flags.add('order-broadcast');
    expect(transmission(log,null)).toBe(result);
    flags.delete('order-broadcast');flags.delete(flag);
  }
});

it('names the tailor only on the public route and only in the Square',()=>{
  const choices=new Set(['chalk','bounty']);
  const log={flag:(key:string)=>choices.has(key)};
  expect(postings(log,'square').map(s=>s.lines)).toEqual([['guard.reward']]);
  choices.delete('chalk');choices.add('broadcast');
  expect(postings(log,'square')[0].lines).toEqual(['radio.square','mei.air']);
  expect(postings(log,'station').map(s=>s.lines)).toEqual([['guard.reward']]);
  choices.add('order-broadcast');
  expect(postings(log,'station')[0].lines).toEqual(['tenant.order','tenant.count']);
  choices.add('pursue-ma');
  expect(postings(log,'station')[0].lines).toEqual(['ma.order','ma.count']);
});

it('plays the requested bulletin ahead of queued chatter without losing either line',async()=>{
  const {game:g,tick}=await walk('Radio queue');
  g.held=true;
  g.bark('shan.window');
  g.recording(['radio.square','mei.air']);
  expect(g.saying?.id).toBe('radio.square');
  g.held=false;
  const heard:string[]=[];
  for(let i=0;i<1900;i++){
    if(g.saying && g.saying.id!==heard.at(-1))heard.push(g.saying.id);
    if(heard.length>=3)break;
    tick();
  }
  expect(heard).toEqual(['radio.square','mei.air','shan.window']);
});
