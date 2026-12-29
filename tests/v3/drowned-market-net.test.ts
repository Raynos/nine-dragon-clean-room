import { Group, Scene, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import { EEL, prepare, tank } from '../../src/zone/neighbourhood/drowned-market/eel';
import { net } from '../../src/zone/neighbourhood/drowned-market/net';
import { Instrument } from '../../src/zone/neighbourhood/hands';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Zone } from '../../src/zone/open';
import jobs from '../../src/zone/parts/jobs';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

test('the bank eel follows the moving edge under the screen and reappears only as the next order opens',async()=>{
  const visit=new SaveShelf('after-mission-6').visit(),life=streetLife(visit), scene=new Scene();
  const gripR=new Group(), move={x:0,y:0};
  const hero={pos:prepare.at,facing:Math.PI,how:null,grounded:true};
  const order=visit.file.hero.get(jobs);
  order.on['market-bank']={id:EEL,have:0,needsPrep:true};
  const o={
    game:{hero,scene,him:{group:new Group(),sockets:{gripR}},sound(){}},
    input:{move,consume:()=>false,isHeld:()=>false,letGo(){}},
    film:false,fight:{fighting:false},visit,near:()=>true,
  } as unknown as Zone;
  const street=new Scenery(o,life);
  net(street);await street.ready();
  const item=(id:string)=>scene.getObjectByName('drum/'+id)!;
  const fish=item('one-eel'),vane=item('eel-shade'),cord=item('net-cord');
  expect(fish.visible).toBe(true);
  expect(cord.visible).toBe(false);
  const at=fish.position.x;
  const hand=new Instrument(EEL,prepare.tool),play=hand.use(o,prepare.at);
  for(let j=0;j<82;j++){
    move.x=j>16?1:0;
    expect(play.tick(1/60)).toBe('on');
    gripR.position.set(tank.x+.17,tank.y+1.12,tank.z+.71+.06*Math.sin(j*.14));
    visit.city.clock.tick(1/60);street.draw();
    expect(cord.visible).toBe(true);
    expect(cord.localToWorld(new Vector3()).distanceTo(gripR.position)).toBeLessThan(.001);
    const a=cord.localToWorld(new Vector3(0,1,0));
    const b=vane.localToWorld(new Vector3(0,1.142,.284));
    expect(a.distanceTo(b)).toBeLessThan(.001);
    if(j===22)expect(vane.position.x).toBeGreaterThan(fish.position.x);
  }
  expect(fish.position.x-at).toBeGreaterThan(.45);
  expect(Math.abs(fish.position.x-vane.position.x)).toBeLessThan(.042);
  play.stop();street.draw();
  expect(cord.visible).toBe(false);
  expect(fish.visible).toBe(true);
  order.on['market-bank']={id:EEL,have:1};street.draw();
  expect(fish.visible).toBe(false);
  delete order.on['market-bank'];order.paid[EEL]=visit.city.clock.now+600;
  visit.city.clock.tick(599);street.draw();
  expect(fish.visible).toBe(false);
  visit.city.clock.tick(1);street.draw();
  expect(fish.visible).toBe(true);
  street.end();expect(scene.children).toHaveLength(0);
});
