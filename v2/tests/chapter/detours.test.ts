import { expect,it,describe } from 'vitest';
import { Skin } from '../../src/cityscape/faces';
import { walk } from './walk';
import { CACHES } from '../../src/chapter/finds';
import { byDiscovery } from '../../src/chapter/red-tags';
import { OUTLOOKS } from '../../src/chapter/outlooks';
import { BACKROOMS, insideRoom, local } from '../../src/places/stack/backrooms';
import type { Vec } from '../../src/core/hook';
import { testSave } from '../../src/game/state';
import { read,write } from '../../src/game/save';

type Run=Awaited<ReturnType<typeof walk>>;
async function start(){
  await walk('register district');
  return walk('free day',testSave('forty-thousand')!);
}
function reload(s:Run){
  const load=read(write(s.game.kept()));
  if(!load||load==='newer')throw Error('failed to load visits');
  return walk('free day',load.save);
}
function spot(s:Run,p:Vec){
  s.hero.teleport({...p,y:p.y+.116});
  s.tick(38);
}
function use(s:Run,what:RegExp,hold=0){
  expect(s.game.prompt?.text,JSON.stringify({want:what.source,at:s.hero.pos,fight:s.game.fight.fighting,foes:s.game.fight.foes.filter(f=>f.awake).map(f=>f.den),box:s.game.box?.now?.text})).toMatch(what);
  if(hold){s.hand.press('interact'); s.tick(hold);s.hand.release('interact');}
  else s.hand.tap('interact');
  s.tick(10);
}

describe('A place to stop in every district',()=>{
  it.each(OUTLOOKS)('$place has two one-time finds and a repeatable, cancellable lookout',async(view)=>{
    const s=await start();
    const tins=CACHES.filter(c=>c.place===view.place);
    expect(tins).toHaveLength(2);
    let parts=s.game.save.gear.parts, coins=s.game.progress.save.coins;
    for(const c of tins){
      expect(s.nav.nearest(c.at,.72),c.title).toBeTruthy();
      spot(s,c.at);
      expect(s.game.prompt?.text).toBe('Open · '+c.title);
      use(s,/Open ·/);
      parts+=c.parts;
      coins+=c.coins;
      expect(s.game.save.gear.parts).toBe(parts);
      expect(s.game.progress.save.coins).toBe(coins);
      expect(s.game.prompt?.text??'').not.toMatch(/Open ·/);
    }
    expect(s.nav.nearest(view.at,.72),view.id).toBeTruthy();
    spot(s,view.at);
    use(s,/Look out/);
    const finds=s.game.chapter!.finds;
    expect(finds.lens(.47)?.heroShown).toBe(false);
    s.tick(22);
    use(s,/Lower the glasses/);
    expect(finds.lens(1.77)).toBeNull();
    use(s,/Revisit/);
    s.hand.move.y=1;s.tick(34);s.hand.move.y=0;
    expect(finds.lens(.47)).toBeNull();
    const next=await reload(s);
    expect(next.game.chapter?.finds.survey).toContain(view.place+' · 2/2 caches · '+view.name);
    expect(next.game.save.gear.parts).toBe(parts);
    expect(byDiscovery(next.game.log.save.flags)).toEqual(tins.slice().reverse());
    for(const c of tins){
      spot(next,c.at);
      expect(next.game.prompt?.text??'').not.toMatch(/Open ·/);
    }
    expect(next.game.progress.save.coins).toBe(coins);
  });

  it.each(BACKROOMS)('$title opens onto a navigable street and remembers both room and reward',async(r)=>{
    const s=await start();
    const outside=local(r,0,-1.5),inside=local(r,0,r.depth-1.5);
    const mass=new Skin();
    for(let x=-r.width+.18;x<r.width-.17;x+=.41)for(let z=.15;z<r.depth-.15;z+=.41){
      const p=local(r,x,z);
      for(const y of [.1,1.855,3.46])expect(mass.inside(p.x,p.y+y,p.z)).toBe(false);
    }
    expect(s.nav.path(outside,inside,6000)).not.toBeNull();
    expect(s.nav.path(inside,outside,6000)).not.toBeNull();
    spot(s,outside);
    const drive=(dir:number,n:number)=>{
      s.look.yaw=Math.atan2(-dir*r.dx,-dir*r.dz);
      s.hand.move.y=1; s.tick(n); s.hand.move.y=0; s.tick(12);
    };
    drive(1,42);
    expect(insideRoom(s.hero.pos)?.id, JSON.stringify(s.hero.pos)).toBe(r.id);
    expect(s.city.streetAt(s.hero.pos)).toBe(r.title);
    const p=(x:number,d:number)=>spot(s,local(r,x,d));
    const {game:g}=s, before=g.save.gear.parts;
    switch(r.id){
      case 'minute':
        p(-1.32,r.depth-1.36);use(s,/brass clock/,44);expect(g.log.flag('room-minute')).toBe(false);
        p(1.32,r.depth-1.36);use(s,/small green/,44);
        break;
      case 'print':
        p(1.28,1.74);use(s,/darkroom/);
        p(-1,r.depth-1.67);use(s,/developer/,123);break;
      case 'wish':
        p(-1.15,r.depth*.56);use(s,/for Shan/,56);
        expect(g.log.flag('for-shan')).toBe(true);expect(g.log.flag('for-ling')).toBe(false);break;
      case 'stars':
        p(0,1.33);use(s,/blackout curtain/,70);break;
      case 'mint':
        p(.92,r.depth-1.14);use(s,/drip line/,43);expect(g.log.flag('room-mint')).toBe(false);
        p(-.99,1.87);use(s,/warm water/,42);break;
    }
    expect(g.chapter?.finds.visits.solved(r)).toBe(true);
    expect(g.save.gear.parts).toBe(before+2);
    p(0,1.82);drive(-1,43);
    expect(insideRoom(s.hero.pos),JSON.stringify(s.hero.pos)).toBeFalsy();
    const next=await reload(s);
    expect(next.game.chapter?.finds.visits.souvenirs[0]).toContain(r.title);
    expect(next.game.save.gear.parts).toBe(before+2);
  });
});
