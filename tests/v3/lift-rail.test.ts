import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { Walk } from '../../tools/v3/edges-walk';

// The edge at one end of each flight sits under an upper landing. Before
// the split both double jumps cleared the middle and fell more than 5 m.
const cases = [
  {x:173.845,y:261.45500579841337,z:-57.21,dx:.9062944235395343,dz:-.422646918669879,up:264.91},
  {x:168.3725,y:300.3109822051616,z:-64.625,dx:.9365080634824676,dz:-.3506460423736709,up:303.8},
];

let city:Awaited<ReturnType<typeof loadCity>>;
beforeAll(async()=>{if(existsSync(film))city=await loadCity();},90000);
for(const {x,y,z,dx,dz,up} of cases)describe.runIf(existsSync(film))('Washers’ lift at '+x,()=>{
  let scene:Scene;
  beforeAll(async()=>{scene=await city({x,y,z},20);},30000);
  afterAll(()=>scene?.place.phys.world.free());

  test.each([true,false])('the rail lets the player leap out only in free play, roaming %s',roaming=>{
    const {place}=scene, start={x:x-dx*.9,y:y+1,z:z-dz*.9};
    start.y+=.05-place.phys.cast(start.x,start.y,start.z,0,-1,0,3)!.t;
    const h=new Climber(place,start,0), pad=new CodePad(), look={yaw:Math.atan2(dx,dz)+Math.PI,pitch:0};
    h.roams=roaming;
    let outside=false;
    try {
      for(let frame=0;frame<144;frame++){
        pad.now+=M.tick;
        if(frame>10)pad.world(dx,dz,look);
        if(frame%60===16||frame%60===34)pad.press('jump');
        else if(frame%5===0)pad.release('jump');
        h.tick(pad,look);place.phys.step();
        if((h.pos.x-x)*dx+(h.pos.z-z)*dz>.35)outside=true;
        if(h.pos.y<y-5)break;
      }
      expect(outside).toBe(roaming);
      if(!roaming)expect(h.pos.y).toBeGreaterThan(y-1);
    }finally{place.phys.removeCapsule(h.cap);place.phys.step();}
  });

  test.each([-1,1])('the real landing above the short end stays open, direction %s',side=>{
    const at=(out:number)=>({x:x+dz*1.35+dx*out,y:up+.04,z:z-dx*1.35+dz*out});
    const walk=new Walk(scene,at(-.67*side),false);
    try{
      walk.stand();
      expect(walk.pos.y).toBeCloseTo(up+.03,1);
      const end=at(.67*side);
      expect(walk.go([end.x,end.y,end.z],.16,3)).toBe(true);
      expect(walk.safe).toBe(true);
    }finally{walk.end();}
  });
});
