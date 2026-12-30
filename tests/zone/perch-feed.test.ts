import { Group, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { dice } from '../../src/look/stand/street';
import { Meal } from '../../src/zone/roosts/feed';
import { feeds } from '../../src/zone/rooms/more-to-do';
import { STILL } from '../../src/zone/rooms/hands';

function loft(seed:number,marked=true) {
  const round=feeds.begins(dice(seed)), root=new Group();
  const pieces=new Map(Object.keys(feeds.parts).map(k=>[k,new Group()]));
  const part=(name:string)=>pieces.get(name)!;
  root.add(...pieces.values());
  round.shows(part,0);
  const chick=new Meal(part,marked);
  const p=chick.view.mesh.geometry.getAttribute('position');
  let tip=0,far=0;
  for(let i=0;i<p.count;i++) if(p.getY(i)>.15 && p.getZ(i)>far) {
    tip=i;
    far=p.getZ(i);
  }
  return {round,chick,root,part,bill:()=>new Vector3().fromBufferAttribute(p,tip)};
}

it.each([1,2,4])('puts the bill into the seed on all five contact sounds, layout %i',seed=>{
  const {round,chick,root,part,bill}=loft(seed);
  expect(root.getObjectByName('Nineteen')).toBe(chick.view.mesh);
  expect(part('bird').visible).toBe(false);
  const feet=chick.bird.walk!;
  let hits=0,steps=0, t=0;
  let left=chick.bird.at.x,right=left;
  for(; !round.done && t<25; t+=1/60) {
    const sound=round.tick(1/60,round.wise());
    round.shows(part,t);
    chick.draw(1/60);
    if (sound==='coin'||sound==='table_tap') {
      const point=bill(), seed=part('scoop').position;
      expect(Math.hypot(point.x-seed.x,point.z-seed.z)).toBeLessThan(.032);
      expect(point.y-seed.y).toBeGreaterThan(.005);
      expect(point.y-seed.y).toBeLessThan(.020);
      hits++;
    }
    const a=chick.bird.at.x+feet.negative.x*chick.bird.size;
    const b=chick.bird.at.x+feet.positive.x*chick.bird.size;
    expect(Math.min(Math.abs(a-left),Math.abs(b-right))).toBeLessThan(.000001);
    if(feet.negative.y>0 || feet.positive.y>0) steps++;
    left=a; right=b;
  }
  expect(hits).toBe(5);
  expect(steps).toBeGreaterThan(20);
  round.shows(part,t+.5); chick.draw(.5);
  expect(bill().y).toBeGreaterThan(.15);
  chick.end();
  expect(root.getObjectByName('Nineteen')).toBeUndefined();
  expect(part('bird').visible && part('head').visible).toBe(true);
});

it('gives unmarked loft birds the same response to a fast spoon',()=>{
  const {round,chick,part}=loft(3,false);
  expect(chick.bird.ring).toBe(false);
  let spread=0;
  for(let i=0;i<240;i++) {
    round.tick(1/60,{...STILL,x:Math.floor(i/74)%2 ? 1 : -1});
    round.shows(part,i/60);
    chick.draw(1/60);
    spread=Math.max(spread,chick.bird.spread);
  }
  expect(spread).toBeGreaterThan(.35);
  expect(round.done).toBe(false);
  chick.end();
});
