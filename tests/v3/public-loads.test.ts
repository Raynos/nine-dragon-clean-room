import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Game } from '../../pages/one/types';
import type { Zone } from '../../src/zone/open';
import { lampsOf } from '../../src/zone/people';
import { relay } from '../../src/zone/public/load-route';
import { PublicScene } from '../../src/zone/public/scene';
import { distance, Work } from '../../src/zone/public/work';
import { Cast } from '../../src/zone/stories/cast';
import { SaveShelf } from './saves/shelf';

async function run(porters:boolean) {
  const route=relay(porters), at=route.at(1,1.4), scene=new THREE.Scene(), visit=new SaveShelf().visit();
  const game={scene,hero:{pos:at},extras:new Set(),camera:new THREE.PerspectiveCamera(),light:{},sound(){},
    fight:{phys:{cast:()=>null}}} as unknown as Game;
  const show=new PublicScene({visit,game} as Zone,'blackout',porters);
  await show.prepare();
  const cast=[...game.extras].find((e):e is Cast=>e instanceof Cast)!;
  const crew=[cast.get('blackout0'),cast.get('blackout1')];
  const work=new Work('blackout',porters); work.begin(0,71);
  const find=(n:string)=>scene.getObjectByName('street/blackout/'+n)!;
  const bar=find('bale-pole'), bale=find('bale'), ropes=find('bale-lines'), lamp=find('held-lamp');
  const next=(shift:'active'|'lost'|'left'|'film'|'clear',dt=1/30)=>{
    if(shift==='active') show.update(dt,work);
    else show.rest(dt,shift==='left'?'left':'lost',false,shift!=='clear',shift==='film');
    for (const e of game.extras) e.tick?.(dt);
    for (const e of game.extras) e.draw?.(dt);
    scene.updateMatrixWorld();
  };
  function stop(){
    show.stop();
    expect(game.extras.size).toBe(0);
    expect(lampsOf(scene).size).toBe(0);
    expect(scene.children).toHaveLength(0);
  }
  return {game,route,show,crew,work,bar,bale,ropes,lamp,next,stop,scene};
}

for(const porters of [true,false]) {
  const area=porters?'Porters’ Row':'West Market';
  test(area+' receives a lit solo load, then a shared return on the original two workers',async()=>{
    const a=await run(porters);
    try{
      a.show.activate(a.work);
      for(let i=0;i<72;i++)a.next('active');
      expect(a.lamp.visible).toBe(true);
      expect(a.crew.map(x=>x.bears)).toEqual(['reaches','load']);
      expect(a.bar.scale.x).toBeLessThan(.5);
      const grips=new THREE.Vector3(),to=new THREE.Vector3();
      const last=a.bale.position.clone();
      a.show.finish('lost',a.work);a.next('lost');
      expect(last.distanceTo(a.bale.position)).toBeLessThan(.18);
      let shared=0, stopped=0, empty=0, distanceWithLoad=0, rise=0;
      let nearBoth=false;
      const was=a.bale.position.clone();
      for(let i=0;i<590;i++){
        a.next('lost');
        const [first,second]=a.crew;
        expect(distance(first!.pos,second!.pos)).toBeCloseTo(1.1,3);
        if(!a.bale.visible && first!.walking) empty++;
        if(a.bale.visible && a.bale.position.y<a.route.at(0,0).y+.29) stopped++;
        if(first!.bears==='load' && second!.bears==='load' && first!.walking){
          shared++; nearBoth ||= first!.body.group.visible && second!.body.group.visible;
          expect(a.bar.visible && a.bale.visible && a.ropes.visible).toBe(true);
          expect(a.bar.scale.x).toBe(1);
          expect(a.lamp.visible).toBe(false);
          expect(a.bale.position.y-a.route.at(0,0).y).toBeGreaterThan(.55);
          expect(a.bale.position.y).toBeCloseTo(a.bar.position.y-.19,4);
          for(const worker of a.crew){
            if(!worker.body.group.visible) continue;
            const {gripL,gripR}=worker.body.sockets;
            gripL.getWorldPosition(grips);gripR.getWorldPosition(to);
            a.bar.worldToLocal(grips.add(to).multiplyScalar(.5));
            expect(Math.abs(grips.y)+Math.abs(grips.z)).toBeLessThan(.001);
            expect(Math.abs(grips.x)).toBeLessThan(.75);
          }
          distanceWithLoad+=Math.hypot(was.x-a.bale.position.x,was.z-a.bale.position.z);
          rise=Math.max(rise,Math.abs(was.y-a.bale.position.y));
        }
        was.copy(a.bale.position);
      }
      expect(shared).toBeGreaterThan(80);expect(nearBoth).toBe(true);
      expect(stopped).toBeGreaterThan(10);expect(empty).toBeGreaterThan(48);
      expect(distanceWithLoad).toBeGreaterThan(a.route.length*.95);expect(rise).toBeLessThan(.1);
      a.next('film');
      expect([a.bar,a.bale,a.ropes,a.lamp].some(g=>g.visible)).toBe(false);
      expect(a.crew.map(c=>c.bears)).toEqual([null,null]);
      a.next('lost');expect(a.bar.visible).toBe(true);
      a.next('clear');
      expect(a.crew.map(c=>c.bears)).toEqual([null,null]);
      expect(a.bar.visible||a.bale.visible||a.lamp.visible).toBe(false);
    } finally {a.stop();}
  });
  test(area+' gives an unanswered shift the lamp line, without the paired penalty',async()=>{
    const a=await run(porters);
    try{
      for(let i=0;i<62;i++) a.next('left');
      expect(a.lamp.visible).toBe(true);
      expect(a.bale.visible).toBe(true);
      expect(a.crew.map(x=>x.bears)).toEqual(['reaches','load']);
      expect(a.bar.scale.x).toBeLessThan(.5);
      const before=a.bar.position.clone();
      for(const person of a.crew) person.body.group.visible=false;
      for(const extra of a.game.extras) {
        if(!(extra instanceof Cast))extra.draw?.(1/60);
      }
      expect(before.distanceTo(a.bar.position)).toBeLessThan(.29);
      expect(a.bale.position.y-a.route.at(0,0).y).toBeGreaterThan(.55);
      a.next('clear');
      expect(a.bar.visible||a.bale.visible||a.lamp.visible).toBe(false);
    } finally {a.stop();}
  });
}
