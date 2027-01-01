import { expect, it } from 'vitest';
import { Mesh, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { ring } from '../combat/ring';
import type { Extra } from '../../pages/one/types';
import type { Zone } from '../../src/zone/open';
import { eats } from '../../src/zone/open/food';
import { HeroBody } from '../../src/yard/bodies';
import { fingerRest, HAND } from '../../src/hero/skeleton';
import type { Hero } from '../../src/hero/hero';

/** Trace the deformed fingertip, independently of the hand socket. */
function tip(him:Hero, f:number): Vector3 {
  const { rig }=him, hand=rig.id.handR, scale=rig.m.hand/.189;
  const finger=fingerRest(f,-1,scale,rig.restPos[hand],rig.restQ[hand]);
  const reach=HAND.len[f].reduce((a,b)=>a+b,0)-.75*HAND.rad[f];
  const end=rig.finger('R',f,2);
  return finger.pos.addScaledVector(finger.d,reach*scale).sub(rig.restPos[end])
    .applyQuaternion(rig.restQ[end].clone().invert()).applyMatrix4(him.bones[end].matrixWorld);
}

it.each([[20,.411],[30,.795],[60,.624]])('picks up the tart by its rim and keeps the other fingers clear at %i Hz',async (hz,gap)=>{
  const r=await ring();
  try {
    const him=new HeroBody(r.fight,hz===20?'heroPhone':'hero').body;
    const { hero,fight }=r, scene=new Scene(), extras=new Set<Extra>();
    const cues:string[]=[];
    const game={scene,extras,hero,him,fight,camera:new PerspectiveCamera(),light:{},sound:(id:string)=>cues.push(id)};
    const zone={game,fight} as unknown as Zone;
    const { pos }=hero, dt=1/hz;
    const by={x:pos.x-.25,y:pos.y,z:pos.z+1.53};
    const shelf={at:{x:pos.x-.17,y:pos.y+.981,z:pos.z+gap},facing:0};
    const meal=eats(zone,'egg-tart',{id:'tea',at:pos,by,shelf,stand:null,reach:1.7});
    const dish=scene.getObjectByName('held dish')!;
    const mesh=dish.children[0] as Mesh;
    scene.add(him.group);
    let supported=0,maxDistance=0,clearance=1,last=new Vector3(),speed=0;
    for(let i=1;meal.tick(dt)!=='done';i++){
      him.update(dt,meal.body!(dt));
      him.group.updateMatrixWorld(true);
      for(const e of extras)e.draw?.(dt);
      if(i*dt<.8){
        expect(dish.visible).toBe(true);
        mesh.geometry.computeBoundingBox();
        const box=mesh.geometry.boundingBox!.clone();
        mesh.updateWorldMatrix(true,false);
        box.applyMatrix4(mesh.matrixWorld);
        expect(box.min.y).toBeCloseTo(shelf.at.y,5);
        expect(box.max.z).toBeLessThan(shelf.at.z+.07);
        supported++;
      }
      if(i>1&&dish.visible)speed=Math.max(speed,last.distanceTo(dish.position)/dt);
      last.copy(dish.position);
      if(!dish.visible)continue;
      for(let f=0;f<5;f++){
        const pad=tip(him,f);
        if(pad.z>=shelf.at.z-.013)clearance=Math.min(clearance,pad.y-shelf.at.y);
        if(i*dt>=.82 && f<2){
          const point=dish.worldToLocal(pad);
          // Edge remains reachable after two bites. Measure in dish space.
          const edge=new Vector3(-.024,.033,.027);
          maxDistance=Math.max(maxDistance,point.distanceTo(edge));
        }
      }
    }
    expect(supported).toBeGreaterThan(12);
    expect(clearance).toBeGreaterThan(.002);
    expect(maxDistance).toBeLessThan(.014);
    expect(speed).toBeLessThan(3.3);
    expect(cues).toEqual(['bite','bite','bite']);
    meal.stop();
  }finally{r.fight.phys.world.free()}
});
