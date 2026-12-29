import { expect, test } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { zone } from '../../src/districts/market-bank/zone';
import { Mmo } from '../../src/mmo/state';
import { Grounds } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import type { Zone } from '../../src/zone/open';
import jobs from '../../src/zone/parts/jobs';
import { Doing, pointsOf, stepsOf } from '../../src/zone/works';
import { ring } from '../combat/ring';
import { SaveShelf } from './saves/shelf';

const id='market-bank.eel', job=zone.jobs.find(j=>j.id===id)!;
const w=job.work!;
if(w.kind!=='find' || !w.prepare)throw Error('The bank lost its original contract');
const net=w.prepare;

async function load(shelf: SaveShelf){
  const visit=shelf.visit(), mmo=new Mmo(), r=await ring({level:5});
  const haul=new Haul(visit,visit.quests.book.get('m4')!);
  const g=new Grounds(zone,r.fight,visit,haul,mmo);
  const raw=visit.file.hero.get(jobs);
  const hero={grounded:true,how:null,pos:{...net.at},facing:0};
  const move={x:0,y:0};
  let press=false, play:Playing|undefined, reply:((how:'done'|'lost')=>void)|undefined;
  const o={
    visit,mmo,haul,game:{hero,sound(){}},calm:true,film:false,fight:{fighting:false},
    input:{move,isHeld:()=>false,consume:()=>press,letGo(){}},
    near:()=>true,
    plays(p:Playing,then:typeof reply){if(play)return false;play=p;reply=then;return true;},
  } as unknown as Zone;
  const active=()=>{
    const s=g.begun!;
    return new Doing(id,job.name,job.text,s.work,s.have,s.turn,o,n=>g.steps(job,n));
  };
  function turn(){
    press=false;
    expect(play!.tick(.26)).toBe('on');
    move.x=1;play!.tick(.11);play!.tick(.44);
    move.x=0;play!.tick(.22);
    expect(play!.prompt?.text).toContain(net.tool.do);
  }
  function accept(){
    press=true;
    expect(play!.tick(.11)).toBe('done');
    play!.stop();reply!('done');play=undefined;
    press=false;
  }
  function cancel(){play!.stop();reply!('lost');play=undefined;}
  return {visit,raw,g,hero,active,turn,accept,cancel,get playing(){return play;}};
}

test('the eel net is one step of the original three-claimant job, including a lost and resumed turn',async()=>{
  expect(stepsOf(w)).toBe(2);
  expect(pointsOf(w)).toHaveLength(4);
  const s=new SaveShelf('after-mission-6');
  const a=await load(s);
  const before=a.visit.earner.person.coins, done=a.raw.done;
  expect(a.g.askers).toContain(job);
  expect(a.raw.on[zone.id]).toBeUndefined();
  expect(a.g.take(id)).toBe(true);
  const first=a.active();
  expect(first.offers.map(p=>p.word)).toEqual([net.word]);
  first.offers[0]!.press(); a.turn();
  expect(a.visit.keep()).toBe('kept');
  a.cancel(); first.end(); a.g.end();
  const b=await load(s);
  expect(b.raw.on[zone.id]).toEqual({id,have:0,needsPrep:true});
  const away=b.active();
  away.offers[0]!.press(); b.turn(); away.end(); b.accept();
  expect(b.g.begun?.have).toBe(0);
  const second=b.active(), old=second.offers[0]!;
  old.press(); b.turn(); b.accept(); old.press();
  expect(b.playing).toBeUndefined();
  expect(b.raw.on[zone.id]).toEqual({id,have:1});
  expect(b.raw.done).toBe(done);
  expect(b.visit.earner.person.coins).toBe(before);
  expect(b.visit.keep()).toBe('kept');
  second.end(); b.g.end();
  const c=await load(s), third=c.active();
  const right=done%3;
  expect(third.offers.map(p=>p.word)).toEqual(Array(3).fill('Show the eel'));
  const stale=third.offers[right]!, wrong=third.offers[(right+1)%3]!;
  Object.assign(c.hero.pos,wrong.at); wrong.press();
  expect(third.offers).toHaveLength(2);
  Object.assign(c.hero.pos,stale.at); stale.press();
  expect(c.visit.earner.person.coins).toBe(before);
  const actual=third.offers.find(q=>q.at===stale.at)!;
  actual.press();
  const paid=c.visit.earner.person.coins;
  expect(paid).toBeGreaterThan(before);
  expect(c.raw.done).toBe(done+1);
  expect(c.raw.on[zone.id]).toBeUndefined();
  actual.press();
  expect(c.visit.keep()).toBe('kept');
  third.end(); c.g.end();
  const d=await load(s);
  expect(d.visit.earner.person.coins).toBe(paid);
  expect(d.raw.done).toBe(done+1);
  expect(d.g.take(id)).toBe(false);
  d.g.end();
});

test('accepted old jobs keep their eel, and only the literal preparation flag requires a new one',async()=>{
  const shelf=new SaveShelf('after-mission-6');
  const visit=shelf.visit();
  visit.file.hero.get(jobs).on[zone.id]={id,have:0};
  expect(visit.keep()).toBe('kept');
  const {active,raw,g,hero}=await load(shelf), offer=active();
  expect(offer.offers).toHaveLength(3);
  const correct=offer.offers[raw.done%3]!;
  Object.assign(hero.pos,correct.at); correct.press();
  expect(raw.on[zone.id]).toBeUndefined();
  expect(raw.paid[id]).toBeGreaterThan(0);
  offer.end(); g.end();
  for(const needsPrep of [1,'true','false',false,null,{},[]]){
    const a=jobs.read({on:{bank:{id,have:0,needsPrep}}});
    expect(a.on.bank).toEqual({id,have:0});
  }
});
