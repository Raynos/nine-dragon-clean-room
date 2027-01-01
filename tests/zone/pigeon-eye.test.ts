import { expect, it } from 'vitest';
import { Homing } from '../../src/zone/roosts/flight';
import { LoftView } from '../../src/zone/roosts/view';
import { roosts } from '../../src/zone/roosts/sites';

it('retracts the iris under each moving lid while the rest of the head stays still',()=>{
  const rail=roosts[0]!, b=new Homing(rail,0);
  b.yaw=0;
  const view=new LoftView([b],b.at);
  const g=view.mesh.geometry, p=g.getAttribute('position'), kind=g.getAttribute('aQuill');
  const rest=p.array.slice();
  const height=()=>{
    let hi=-Infinity,lo=Infinity;
    for(let i=0;i<p.count;i++) if(kind.getW(i)<0) {
      // Along the natural slant of the closed lid.
      const y=p.getY(i)+.07*p.getZ(i);
      hi=Math.max(hi,y);
      lo=Math.min(lo,y);
    }
    return hi-lo;
  };
  const open=height();
  expect(open).toBeGreaterThan(.006);
  b.blink=.5;
  view.draw(true);
  expect(height()).toBeCloseTo(open*.5,3);
  b.blink=1;
  view.draw(true);
  expect(height()).toBeLessThan(.0003);
  for(let i=0;i<p.count;i++) if(Math.abs(p.getZ(i)-.088)>.012) {
    expect(p.getY(i)).toBe(rest[i*3+1]);
  }
  b.blink=0;
  view.draw(true);
  expect(p.array).toEqual(rest);
  view.end();
});

it('allows staggered blinks while perched and keeps both eyes on the flight path',()=>{
  const site=roosts[0]!, birds=[new Homing(site,0),new Homing(site,1)];
  const air={at:{x:-40,y:248,z:112},speed:0,alarm:0};
  let visits=0, independent=false;
  for(let k=0;k<720;k++){
    const open=birds[0]!.blink<.99;
    for(const b of birds) b.tick(1/60,air);
    if(open&&birds[0]!.blink>=.99) visits++;
    if(birds[0]!.blink>.94 && birds[1]!.blink===0) independent=true;
  }
  expect(visits).toBeGreaterThanOrEqual(2);
  expect(independent).toBe(true);
  const b=birds[0]!;
  b.blink=1;
  b.start(0);
  for(let k=0;k<109;k++){
    b.tick(1/60,air);
    expect(b.blink).toBe(0);
  }
});

it('keeps the pupils seated in the skull while taking a seed and looking around',()=>{
  const b=new Homing(roosts[0]!,0);
  b.yaw=0;
  const view=new LoftView([b],b.at);
  const g=view.mesh.geometry, p=g.getAttribute('position'), kind=g.getAttribute('aQuill');
  let tip=0;
  for(let i=1;i<p.count;i++) if(p.getZ(i)>p.getZ(tip)) tip=i;
  const dist=(i:number)=>Math.hypot(p.getX(i)-p.getX(tip),p.getY(i)-p.getY(tip),p.getZ(i)-p.getZ(tip));
  const rest=Array.from({length:p.count},(_,i)=>dist(i));
  expect(rest.some((_,i)=>kind.getW(i)<0)).toBe(true);
  for(const [gaze,peck] of [[-.71,.05],[.63,.31],[0,.98]] as const){
    b.gaze=gaze;
    b.peck=peck;
    view.draw(true);
    for(let i=0;i<p.count;i++) if(kind.getW(i)<0) expect(dist(i)).toBeCloseTo(rest[i]!,6);
  }
  view.end();
});
