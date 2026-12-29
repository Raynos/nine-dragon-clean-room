import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { all } from '../zone/follows';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { Walk, type Point } from '../../tools/v3/edges-walk';

const gate={x:147.54,y:192,z:11.16}, mask={x:132.87,y:192,z:20.93};
const route=(back:boolean,end=mask)=>{
  const a=back?end:gate, b=back?gate:end;
  const path=all.path(a,b,20000,true);
  expect(path?.length).toBeGreaterThan(0);
  return {a,path:path!};
};

test.each([true,false])('the lane passes the tin screen on the roof bridge, back %s',back=>{
  const {path}=route(back);
  expect(path.some(p=>Math.hypot(p.x-149,p.z-19.5)<1.75)).toBe(true);
  for(const q of path){
    expect(q.drop).toBeFalsy();
    expect(Math.abs(q.y-192)).toBeLessThan(.15);
  }
});

for(const after of [false,true])describe.runIf(existsSync(film))('Red Door screen, theatre down '+after,()=>{
  let scene:Scene;
  beforeAll(async()=>{scene=await(await loadCity(()=>after))({x:148,y:192,z:18},24);},90000);
  afterAll(()=>scene?.place.phys.world.free());

  for(const roams of [false,true])for(const end of [mask,{x:132.6,y:192.05,z:15}])for(const back of [false,true])
  test('follow each arrow through the cut and Mask Yard to z='+end.z+' back '+back+' roaming '+roams,()=>{
    const {a,path}=route(back,end);
    const walk=new Walk(scene,{...a,y:a.y+.05},roams);
    try {
      walk.stand();
      for(const {x,y,z} of path){
        const target:Point=[x,y,z];
        expect(walk.go(target,.175,5),target.join(',')).toBe(true);
        expect(walk.h.grounded && walk.safe).toBe(true);
      }
    }finally{walk.end();}
  });

  test('a body clears both sides but the head of the door and the iron by the shaft hold',()=>{
    const phys=scene.place.phys;
    const p=(s:number,n:number,y:number)=>({x:139.07115+.8407*s+.5414*n,y,z:25.71177-.5414*s+.8407*n});
    for(const s of [11.39,11.92,12.43])for(const n of [-.65,-.38,0,.29,.71]){
      for(const h of [.41,1.38,2.15])expect(phys.holds(.274,p(s,n,192+h))).toBe(false);
      const {x,z}=p(s,n,0);
      expect(phys.cast(x,193.72,z,0,-1,0,2)?.t).toBeCloseTo(1.71,1);
    }
    for(const s of [10.87,11.93,12.96])expect(phys.holds(.03,p(s,0,194.91))).toBe(true);
    for(const s of [8.2,9.8,11.52])expect(phys.holds(.074,p(s,-1.23,192.86))).toBe(true);
  });
});
