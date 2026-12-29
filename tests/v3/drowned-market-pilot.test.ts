import { Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { banks, ports } from '../../src/zone/neighbourhood/drowned-market/boat';
import { aboard } from '../../src/zone/neighbourhood/drowned-market/crossing';
import { FERRY } from '../../src/zone/neighbourhood/drowned-market/ferry';
import { boatView } from '../../src/zone/neighbourhood/drowned-market/hull';
import { pilot } from '../../src/zone/neighbourhood/drowned-market/pilot';
import { SANDAL } from '../../src/zone/neighbourhood/drowned-market/sandal';
import { posts, stops } from '../../src/zone/neighbourhood/drowned-market/stops';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import type { Offer, Zone } from '../../src/zone/open';
import { streetLife } from '../../src/zone/street-life';
import { Bot,rig } from '../bot';
import { SaveShelf } from './saves/shelf';

async function launch(step:string,at:Vec=banks[0],old=true){
  const place=await rig([{x:120,y:63.5,z:140,hx:34,hy:.5,hz:34}]);
  const visit=new SaveShelf(old?'after-mission-6':undefined).visit(),life=streetLife(visit);
  if(step)life.start(step==='cross'||step.startsWith('knock')?SANDAL:FERRY,{step,occurrence:1});
  const b=new Bot(place,{...at}), rides=new Rides(place.phys,[]);
  const sounds:string[]=[],notes:string[]=[],paid:string[]=[];
  let action:Offer|undefined;
  const o={
    game:{hero:b.hero,scene:new Scene(),rides,fight:{phys:place.phys},sound(s:string){sounds.push(s);}},
    visit,calm:true,film:false,input:{device:'keys'},
    near(p:Vec,r:number){const h=b.hero.pos;return Math.hypot(p.x-h.x,p.y-h.y,p.z-h.z)<r;},
    offers(list:Offer[]){action=list[0];},
    mmo:{note(n:{text:string}){notes.push(n.text);}},soon(){},
    haul:{gives(_:unknown,name:string){paid.push(name);}},
  };
  const part=pilot(o as unknown as Zone,life);
  const tick=(n:number,x=0,z=0)=>{
    for(let i=0;i<n;i++){
      b.stick(x,z);b.hero.tick(b.pad,b.look);rides.tick(b.hero);place.phys.step();b.pad.now+=M.tick;
      visit.city.clock.tick(M.tick);part.tick?.(M.tick);
    }
  };
  const walk=(p:Vec)=>{
    for(let i=0;i<270;i++){
      const dx=p.x-b.hero.pos.x,dz=p.z-b.hero.pos.z,d=Math.hypot(dx,dz);
      if(d<.15){tick(24);return;}
      const speed=Math.min(.48/d,.9);
      tick(1,dx*speed,dz*speed);
    }
    throw Error('Stopped at '+JSON.stringify({at:b.hero.pos,p}));
  };
  tick(38);
  function press(word:string){
    expect(action?.word,JSON.stringify(b.hero.pos)).toContain(word);
    const previous=action!;
    previous.press();previous.press();tick(2);
  }
  function trip(to:number,brace=false){
    let calls=0;
    for(let i=0;i<1960;i++){
      if(aboard(visit)?.bank===to)return calls;
      tick(1);
      if(brace && action?.word.includes('Brace')){
        const at=action;tick(64);
        expect(action===at).toBe(true);
        expect(o.near(at.at,at.reach!)).toBe(true);
        press('Brace');calls++;
      }
    }
    throw Error('Never docked '+JSON.stringify({to,s:aboard(visit)?.ride.s,at:b.hero.pos}));
  }
  return {visit,life,o,b,tick,walk,press,trip,paid,sounds,notes,get offer(){return action;},
    close(){
      part.end?.();part.end?.();
      expect(aboard(visit)).toBeUndefined();expect(rides.rides).toHaveLength(0);
      expect(action).toBeUndefined();
    }};
}

test('the campaign owns the stair on a first visit',async()=>{
  const a=await launch('',stops.shoe,false);
  expect(a.offer).toBeUndefined();expect(aboard(a.visit)).toBeUndefined();a.close();
});

test('a used upright cannot be farmed and an old button cannot speak from another pier',async()=>{
  const a=await launch('knock0',posts[0]);
  const stale=a.offer!;
  a.press('reed');a.tick(32);
  expect(a.sounds.slice(-3)).toEqual(['table_tap','step_wood','step_wood']);
  a.walk(posts[1]);stale.press();
  expect(a.life.read(SANDAL)?.step).toBe('knock1');
  a.press('iron');a.walk(posts[2]);a.press('tile');
  expect(a.life.read(SANDAL)?.step).toBe('cross');a.close();
});

test('moor on the far shore and walk back onto the same deck',async()=>{
  const a=await launch('cross');
  a.walk(ports[0]);a.press('Pole round');a.trip(1);
  expect(a.life.read(SANDAL)?.step).toBe('tie');
  a.walk(banks[1]);a.press('Tie off');a.walk(ports[1]);a.press('Return to');
  a.trip(0);a.walk(banks[0]);expect(a.life.read(SANDAL)?.step).toBe('lift');a.close();
});

test('the moving hold tracks the rail, with one payment at the far end',async()=>{
  const a=await launch('cast');
  a.walk(ports[0]);a.press('Cast off');expect(a.trip(1,true)).toBe(2);
  expect(a.paid).toEqual([]);a.walk(banks[1]);a.press('Unload at');
  expect(a.life.read(FERRY)?.choice).toBe('west');
  expect(a.paid).toHaveLength(1);a.close();
});

test('the visible keel, cargo and wake stay with the deck round both bends and retire with it',async()=>{
  const a=await launch('cast');
  const street=new Scenery(a.o as unknown as Zone,a.life),scene=a.o.game.scene;
  boatView(street);await street.ready();
  const item=(name:string)=>scene.getObjectByName('drum/'+name)!;
  const hull=item('skiff'),wake=item('wake'),cargo=item('load-mender');
  expect(hull.visible).toBe(true);
  expect(wake.visible).toBe(false);
  expect(cargo.visible).toBe(true);
  expect(item('load-porter').visible||item('load-seller').visible).toBe(false);
  a.walk(ports[0]);a.press('Cast off');
  const q=aboard(a.visit)!;
  let samples=0;
  for(let i=0;i<1960 && q.bank!==1;i+=10){
    a.tick(10);street.draw();
    if(q.ride.v<=.12)continue;
    const p=q.ride.cars[0].pose;
    expect(Math.hypot(hull.position.x-p.x,hull.position.y-p.y,hull.position.z-p.z)).toBeLessThan(.001);
    expect(wake.visible).toBe(true);
    expect(Math.cos(wake.rotation.y-p.yaw)).toBeCloseTo(1,5);
    expect(cargo.position.distanceTo(hull.position)).toBeCloseTo(Math.hypot(.31,.366,1.27),4);
    samples++;
  }
  expect(samples).toBeGreaterThan(90);
  expect(q.bank).toBe(1);
  a.close();street.draw();
  expect([hull,wake,cargo].some(g=>g.visible)).toBe(false);
  street.end();expect(scene.children).toHaveLength(0);
});

test('a bump returns a passenger with their hands full, a lost passenger earns no trip',async()=>{
  const a=await launch('cast');
  a.walk(ports[0]);a.press('Cast off');a.trip(1);
  expect(a.life.read(FERRY)?.step).toBe('help');
  expect(a.paid).toEqual([]);a.press('Try again');a.trip(0);a.walk(banks[0]);a.press('Unload at');
  expect(a.life.read(FERRY)?.choice).toBe('east');expect(a.paid).toHaveLength(1);a.close();
  const b=await launch('cast');
  b.walk(ports[0]);b.press('Cast off');b.tick(300);b.o.film=true;b.tick(20);b.o.film=false;b.trip(1);
  expect(b.life.read(FERRY)?.step).toBe('cast');expect(b.paid).toEqual([]);b.close();
});
