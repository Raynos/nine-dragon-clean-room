import { Group } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Offer, Zone } from '../../src/zone/open';
import { rails } from '../../src/zone/open/roosts';
import { roosts } from '../../src/zone/roosts/sites';
import { LoftView } from '../../src/zone/roosts/view';
import { Welcome } from '../../src/zone/roosts/welcome';
import rooms from '../../src/zone/parts/rooms';
import { fed, knows } from '../../src/zone/roosts/ring';
import { SaveShelf } from '../v3/saves/shelf';

function stop(book=new SaveShelf(), index=0) {
  const visit=book.visit(), site=roosts[index]!, {at, yaw}=site;
  const pos={x:at.x-1.2*Math.sin(yaw), y:at.y-1.19, z:at.z-1.2*Math.cos(yaw)};
  const hero={pos,vel:{x:0,y:0,z:0},st:'move',grounded:true,facing:yaw,busy:false,pose:null};
  const gripL=new Group(), scene=new Group();
  gripL.position.set((at.x+pos.x)/2,at.y+.014,(at.z+pos.z)/2);
  let offer:Offer|undefined, writes=0, blocked=false;
  const notes:string[]=[], sounds:string[]=[];
  const him={anim:{closing:-1},sockets:{gripL},idleHand:undefined as {weight:number}|undefined};
  const calls = {
    visit, calm:true, busy:false,
    game:{hero,scene,him,sound:(id:string)=>{ sounds.push(id); }},
    fight:{phys:{cast:()=>blocked?{t:.2}:null},fighter:{act:null}},
    mmo:{note:(e:{text:string})=>{notes.push(e.text);}},
    soon(){ writes++; expect(visit.keep()).toBe('kept'); },
    near(p:typeof pos,r:number){ return Math.hypot(p.x-pos.x,p.y-pos.y,p.z-pos.z)<r; },
    offers(words:Offer[]){ offer=words[0]; },
  };
  const o=calls as unknown as Zone, day=new Welcome(o,site);
  return {o,site,hero,him,scene,calls,notes,sounds,day,book,
    get writes(){ return writes; },get offer(){ return offer; },
    wall(on:boolean){ blocked=on; },
    tick(frames:number){ for(let i=0;i<frames;i++) day.tick(1/60); },
  };
}

it('waits for both feet to settle on the offered glove before remembering Nineteen across districts',()=>{
  const a=stop();
  a.tick(32); expect(a.offer).toBeUndefined();
  a.tick(3); expect(a.offer?.word).toBe('Offer your hand');
  a.offer?.press();
  a.tick(75);
  expect(a.writes).toBe(0);
  expect(a.sounds).toEqual(['cage-wings']);
  a.tick(31);
  expect(a.writes).toBe(1);
  expect(a.notes[0]).toContain('SANG');
  expect(a.offer?.word).toBe('Let it fly');
  expect(a.him.idleHand?.weight).toBeCloseTo(1);
  const bird=a.day.flock.birds[0]!;
  a.him.sockets.gripL.position.y+=.023;
  a.day.follow();
  expect(bird.at.y).toBeCloseTo(a.him.sockets.gripL.position.y-.012);
  a.offer?.press();
  a.tick(113);
  expect(a.him.idleHand).toBeUndefined();
  expect(bird.at).toMatchObject(a.site.at);
  expect(a.offer?.word).toBe('Call Nineteen');
  expect(a.sounds).toEqual(['cage-wings','cage-wings']);
  a.day.end();

  const b=stop(a.book.copy(),3);
  b.tick(14);
  expect(b.offer?.word).toBe('Call Nineteen');
  b.offer?.press();
  b.tick(180);
  expect(b.notes).toEqual([]);
  expect(b.writes).toBe(0);
  expect(b.day.flock.birds[0]?.aboard).toBe(true);
  b.day.end();
  expect(b.him.idleHand).toBeUndefined();
});

it.each(roosts.map((s,i)=>[s.name,i] as const))('leaves the hands free for other work at %s',(_,index)=>{
  const a=stop(undefined,index);
  a.hero.facing+=Math.PI;
  a.tick(48); expect(a.offer).toBeUndefined();
  a.hero.facing=a.site.yaw; a.wall(true);
  a.tick(48); expect(a.offer).toBeUndefined();
  a.wall(false); a.him.anim.closing=.1;
  a.tick(48); expect(a.offer).toBeUndefined();
  a.him.anim.closing=-1;
  a.tick(48);
  const stale=a.offer;
  expect(stale).toBeDefined();
  a.calls.calm=false;
  stale?.press(); a.tick(61);
  expect(a.him.idleHand).toBeUndefined();
  a.calls.calm=true;
  a.tick(42); a.offer?.press(); a.tick(41);
  expect(a.him.idleHand).toBeDefined();
  a.hero.vel.x=5.2;
  a.tick(95);
  expect(a.him.idleHand).toBeUndefined();
  expect(a.writes).toBe(0);
  expect(a.sounds).toContain('wings');
});

it('eases the shoulder camera towards the palm, keeps free look and honours reduced motion',()=>{
  const a=stop();
  const cam={handsOff:8}, camera={aspect:.5,position:{...a.hero.pos,z:a.hero.pos.z+3}};
  Object.assign(a.o.game,{cam,camera});
  Object.assign(a.him.sockets,{gripR:a.him.sockets.gripL});
  a.tick(40);
  expect(a.day.shot).toBeUndefined();
  a.offer?.press();
  a.tick(21);
  const moving=a.day.shot!.boom;
  a.tick(95);
  expect(a.day.shot!.boom).toBeLessThan(moving);
  expect(a.day.shot!.gaze).toBeLessThan(-.3);
  cam.handsOff=0;
  a.tick(2);
  cam.handsOff=1;
  a.tick(60);
  expect(a.day.shot!.gaze).toBeNull();
  a.offer?.press();a.tick(59);
  expect(a.day.shot).toBeUndefined();

  vi.stubGlobal('matchMedia',()=>({matches:true}));
  try {
    const reduced=stop();
    reduced.tick(40);
    reduced.offer?.press();
    reduced.tick(120);
    expect(reduced.day.shot!.boom).toBe(1);
    expect(reduced.day.shot!.gaze).toBeNull();
    expect(reduced.day.flock.birds[0]?.aboard).toBe(true);
  } finally { vi.unstubAllGlobals(); }
});

it('keeps the offer open while the grounded walk controller presses into the deck',()=>{
  const a=stop();
  a.hero.pos.x=a.site.at.x-.63;
  a.hero.vel.y=-2;
  a.hero.vel.x=4;
  a.tick(1);
  a.hero.vel.x=0;
  a.tick(6*60);
  expect(a.sounds).toEqual(['wings']);
  expect(a.offer?.word).toBe('Offer your hand');
  a.offer?.press();
  a.tick(200);
  expect(a.day.flock.birds[0]!.aboard).toBe(true);
});

it('discards late arrivals and retires an old loft on the move',async()=>{
  const a=stop();
  let starts=0;
  const load=async()=>()=>{
    const view=new LoftView(a.day.flock.birds,a.site.at);
    a.scene.add(view.mesh); starts++;
    return {day:a.day,view};
  };
  const early=rails(a.o,load);
  early.end();
  await Promise.resolve();
  expect(starts).toBe(0);
  const live=rails(a.o,load);
  await Promise.resolve();
  expect(a.scene.children).toHaveLength(1);
  for(let i=0;i<20;i++){live.tick(.01);live.draw(.01);}
  const mesh=a.scene.getObjectByName('Racing pigeons');
  expect(mesh).toBeDefined();
  a.hero.pos.y-=150;
  live.tick(.32);
  expect(mesh?.parent).toBeNull();
  live.end();
});

it('remembers the seed at Engine Row but still flinches at an unsheathed blade',()=>{
  const a=stop();
  expect(knows(a.o.visit)).toBe(false);
  a.tick(45); a.offer!.press(); a.tick(132);
  expect(knows(a.o.visit)).toBe(true);
  expect(fed(a.o.visit)).toBe(false);
  const met=stop(a.book.copy(),2);
  met.hero.vel.x=4.3;
  met.tick(29);
  expect(met.day.flock.birds[0]!.state).toBe('out');

  a.o.visit.file.hero.get(rooms).took.push('engine-row/against-the-wind.do');
  expect(a.o.visit.keep()).toBe('kept');
  const friend=stop(a.book.copy(),2);
  expect(fed(friend.o.visit)).toBe(true);
  friend.hero.vel.x=4.3;
  friend.tick(29);
  const birds=friend.day.flock.birds;
  expect(birds[0]!.state).toBe('rest');
  expect(birds.slice(1).some(b=>b.state==='out')).toBe(true);
  friend.hero.vel.x=0;
  Object.assign(friend.calls.fight.fighter,{act:{weapon:'jian'}});
  friend.tick(18);
  expect(birds[0]!.state).toBe('out');
});
