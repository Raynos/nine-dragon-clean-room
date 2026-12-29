import { Scene, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { lukIn } from '../../src/foes/bosses/luk';
import { LukView, REST } from '../../src/foes/bosses/luk-view';
import { BASKET } from '../../src/zone/neighbourhood/west-market/basket';
import { trading } from '../../src/zone/neighbourhood/west-market/yard';
import type { Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { yard } from '../foes/yard';
import { SaveShelf } from './saves/shelf';

test('one Luk prices a load, sits, sets the pole down, and has both cans back when challenged',async()=>{
  const r=await yard({level:2,seed:7}), visit=new SaveShelf().visit(), scene=new Scene();
  const mark={at:{x:0,y:50,z:-6},facing:.41};
  const {foe,luk}=lukIn(r.fight,2,{...mark.at},mark.facing,{tries:0,on(){}});
  const feet={...foe.pos};
  foe.hold(1e9);
  const view=new LukView(foe,luk),notes:string[]=[];
  const o={visit,game:{scene},calm:true,film:false,near:()=>true,mmo:{note(n:{text:string}){notes.push(n.text);}}};
  const stall=trading(o as unknown as Zone, mark);
  scene.add(view.group);
  const rack=scene.getObjectByName('market/luk-scale')!;
  const pole=view.group.getObjectByName('pole')!;
  const grip=new Vector3(),head=new Vector3();
  const pose=()=>view.body.body.sockets.head.getWorldPosition(head).y;
  const draw=(n:number)=>{
    for(let i=0;i<n;i++){
      view.draw(1/60,r.hero.pos);
      for(const side of ['can-left','can-right']){
        const c=view.group.getObjectByName(side)!;
        expect(c.position.y).toBeGreaterThanOrEqual(50.46);
      }
    }
  };
  try{
    stall.update(view,true);draw(60);
    expect(rack.visible).toBe(true);
    expect(view.work).toBe('check');
    visit.city.clock.tick(13.5);
    stall.update(view,true);stall.update(view,true);draw(60);
    expect(notes).toHaveLength(1);
    expect(view.work).toBe('price');
    // He stoops to check the yoke. Measure the sit from his full height.
    const initial=pose();
    visit.city.clock.tick(6);
    stall.update(view,true);draw(60);
    expect(view.work).toBe('sit');
    expect(pose()).toBeLessThan(initial-.31);
    expect(rack.position.y).toBeCloseTo(feet.y);
    expect(pole.position.y).toBeCloseTo(rack.position.y+REST.up);
    expect(pole.position.x).toBeCloseTo(rack.position.x+Math.sin(mark.facing)*REST.out);
    expect(pole.position.z).toBeCloseTo(rack.position.z+Math.cos(mark.facing)*REST.out);
    expect(foe.pos).toMatchObject(feet);
    expect(foe.waits).toBe(true);
    // A duel may begin between two updates. The view checks the original
    // opponent independently of the idle schedule.
    foe.hold(0);foe.wake();draw(1);
    view.body.body.sockets.gripR.getWorldPosition(grip);
    expect(grip.distanceTo(pole.position)).toBeLessThan(.5);
    stall.update(view,false);draw(60);
    expect(rack.visible).toBe(false);
    expect(view.work).toBeNull();
    expect(foe.open).toBe(true);
    expect(scene.children.filter(g=>g.name==='luk')).toEqual([view.group]);
  }finally{stall.stop();scene.remove(view.group);}
  expect(scene.children).toEqual([]);
});

for(const choice of ['low','public'])test('Luk quotes the '+choice+' price once per call',()=>{
  const scene=new Scene(),visit=new SaveShelf().visit(),life=streetLife(visit),notes:string[]=[];
  life.start(BASKET,{step:'end',occurrence:1});life.finish(BASKET,1,{result:'won',choice});
  const o={visit,game:{scene},calm:true,film:false,near:()=>true,mmo:{note(n:{text:string}){notes.push(n.text);}}};
  const stall=trading(o as unknown as Zone,{at:{x:0,y:0,z:0},facing:0});
  const view={work:null,body:{foe:{pos:{x:0,y:0,z:0},facing:0}}} as LukView;
  try{
    visit.city.clock.tick(14);
    o.film=true;stall.update(view,true);
    o.film=false;stall.update(view,false);
    expect(notes).toEqual([]);
    for(let i=0;i<30;i++)stall.update(view,true);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toContain(choice==='low'?'Fook':'brass');
  }finally{stall.stop();}
});
