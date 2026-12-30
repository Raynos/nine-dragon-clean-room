import { expect, it } from 'vitest';
import { Ring } from '../../src/zone/roosts/call';
import { Loft } from '../../src/zone/roosts/flight';
import { roosts } from '../../src/zone/roosts/sites';

const stair=roosts[0]!, at={...stair.at,x:stair.at.x-1.5};
it.each([30,60,120])('sounds on three actual upstrokes, then breathes and stamps only on metal at %i Hz', hz=>{
  const heard:{id:string;t:number;x:number}[]=[];
  let t=0, swell=0;
  const flock=new Loft(stair), b=flock.birds[0]!, air={at,speed:0,alarm:0};
  const ring=new Ring({play:(id,opt)=>heard.push({id,t,x:opt!.pos!.x})});
  const count=(id:string)=>heard.filter(c=>c.id===id);
  function step(hand?:typeof at) {
    const dt=1/hz;
    t+=dt;
    flock.tick(dt,air,hand);
    ring.tick(dt,b,air);
    swell=Math.max(swell,b.throat);
  }
  expect(b.invite()).toBe(true);
  while(t<2.7) step(at);
  const beats=count('pigeon-clap');
  expect(beats).toHaveLength(3);
  expect(beats[0]!.x).toBeGreaterThan(beats[2]!.x);
  expect(count('pigeon-feet')).toHaveLength(0);
  expect(swell).toBeGreaterThan(.7);
  expect(count('pigeon-coo')).toHaveLength(1);
  expect(count('pigeon-coo')[0]!.t).toBeGreaterThan(1.21);
  expect(b.throat).toBe(0);
  while(t<5) step();
  expect(count('pigeon-clap')).toHaveLength(6);
  expect(count('pigeon-feet')).toHaveLength(1);
  expect(count('pigeon-feet')[0]!.x).toBe(stair.at.x);
  expect(count('pigeon-coo')).toHaveLength(1);
});

it('never supplies a stationary voice or a foot stamp six floors up',()=>{
  const heard:string[]=[];
  const b=new Loft(stair).birds[0]!, ring=new Ring({play:id=>{heard.push(id);}});
  const air={at:{...at,y:at.y+21},speed:0,alarm:0};
  b.start(0);
  for(let i=0;i<600;i++) {
    b.tick(1/60,air);
    ring.tick(1/60,b,air);
  }
  expect(heard).toEqual([]);
  expect(b.throat).toBe(0);
});
